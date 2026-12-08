import { serverCopy, cliCopy } from '../content/en.ts';
import { sql } from '../persistence/sql.ts';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { requireValue } from '../errors.ts';

const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const imageExtension = /\.(png|jpe?g|webp|gif|avif)$/i;

function contains(root: string, path: string) {
    const local = relative(root, path);
    return local !== '..' && !local.startsWith('..' + sep) && !isAbsolute(local);
}

function mime(bytes: Buffer) {
    if (
        bytes.length >= 24 &&
        bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
        bytes.readUInt32BE(16) > 0 &&
        bytes.readUInt32BE(20) > 0
    )
        return 'image/png';
    if (
        bytes.length >= 4 &&
        bytes[0] === 255 &&
        bytes[1] === 216 &&
        bytes.at(-2) === 255 &&
        bytes.at(-1) === 217
    )
        return 'image/jpeg';
    if (
        bytes.length >= 16 &&
        bytes.toString('ascii', 0, 4) === 'RIFF' &&
        bytes.toString('ascii', 8, 12) === 'WEBP'
    )
        return 'image/webp';
    if (
        bytes.length >= 14 &&
        ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6)) &&
        bytes.readUInt16LE(6) > 0 &&
        bytes.readUInt16LE(8) > 0
    )
        return 'image/gif';
    if (bytes.length >= 24 && bytes.toString('ascii', 4, 12) === 'ftypavif') return 'image/avif';
    return null;
}

type ImportEntry = { sourceId: string; fileName: string };

async function localImages(root: string): Promise<ImportEntry[]> {
    const paths: string[] = [];
    async function walk(directory: string) {
        for (const entry of await readdir(directory, { withFileTypes: true })) {
            const path = join(directory, entry.name);
            if (entry.isDirectory()) await walk(path);
            else if (entry.isFile() && imageExtension.test(entry.name)) paths.push(path);
        }
    }
    await walk(root);
    return paths.sort().map((path) => {
        const fileName = `images/${relative(root, path).split(sep).join('/')}`;
        return { sourceId: fileName, fileName };
    });
}

async function storeOriginal(storage: string, name: string, bytes: Buffer) {
    const temporary = join(storage, randomUUID() + '.tmp');
    try {
        await writeFile(temporary, bytes, { flag: 'wx' });
        await rename(temporary, join(storage, name));
    } finally {
        await rm(temporary, { force: true });
    }
}

async function imageFile(root: string, path: string) {
    requireValue(contains(root, path), serverCopy.imagePathEscapesTheSourceDirectory);
    try {
        const verified = await realpath(path);
        requireValue(contains(root, verified), serverCopy.imagePathEscapesTheSourceDirectory);
        return (await stat(verified)).isFile() ? verified : null;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
        return null;
    }
}

export async function importDataset(
    db: DatabaseSync,
    storage: string,
    input: {
        directory: string;
        source: string;
        revision: string;
        name: string;
        entries?: ImportEntry[];
    },
) {
    requireValue(
        input.source && input.revision && input.name,
        serverCopy.sourceRevisionAndNameAreRequired,
    );
    const root = await realpath(input.directory);
    requireValue(!contains(root, resolve(storage)), serverCopy.imageStorageMustBeOutsideThe);
    const entries = input.entries ?? (await localImages(root));
    requireValue(entries.length, serverCopy.noSupportedImages);
    await mkdir(storage, { recursive: true });
    storage = await realpath(storage);
    requireValue(!contains(root, storage), serverCopy.imageStorageMustBeOutsideThe);
    const datasetId = digest(`${input.source}\n${input.revision}`);
    const records: {
        id: string;
        name: string;
        storageName: string;
        checksum: string;
        type: string;
        index: number;
    }[] = [];
    const errors: string[] = [];
    for (const [index, { sourceId, fileName: name }] of entries.entries()) {
        const path = resolve(root, input.entries ? name : name.slice('images/'.length));
        const verified = await imageFile(root, path);
        if (!verified) {
            errors.push(cliCopy.missingImage(name));
            continue;
        }
        const bytes = await readFile(verified);
        const type = mime(bytes);
        if (!type) {
            errors.push(cliCopy.invalidImage(name));
            continue;
        }
        const checksum = digest(bytes);
        const id = digest(`${datasetId}\n${sourceId}`);
        const storageName = `${checksum}${extname(path).toLowerCase()}`;
        await storeOriginal(storage, storageName, bytes);
        records.push({ id, name, storageName, checksum, type, index });
    }
    if (input.entries && errors.length) throw new Error(cliCopy.incompleteChartPfImport(errors));
    requireValue(records.length, serverCopy.noValidImagesWereFound);
    db.exec(sql.beginTransaction);
    try {
        // Check immutable revisions under the same write lock as registration.
        const known = new Map(
            (
                db.prepare(sql.existingDatasetImages).all(datasetId) as {
                    id: string;
                    file_name: string;
                    checksum: string;
                }[]
            ).map((row) => [row.id, row]),
        );
        requireValue(
            !known.size || known.size === records.length,
            serverCopy.thisRevisionChangedItsImageCount,
        );
        if (known.size) {
            for (const record of records) {
                const existing = known.get(record.id);
                requireValue(existing, serverCopy.thisRevisionIsMissingPreviouslyImported);
                requireValue(
                    existing.checksum === record.checksum && existing.file_name === record.name,
                    cliCopy.revisionChanged(record.name),
                );
            }
        }
        db.prepare(sql.deactivateDatasets).run();
        db.prepare(sql.activateDataset).run(datasetId, input.name, input.source, input.revision);
        const insert = db.prepare(sql.registerImage);
        for (const row of records)
            insert.run(
                row.id,
                datasetId,
                row.name,
                row.storageName,
                row.checksum,
                row.type,
                row.index,
            );
        db.exec(sql.commitTransaction);
    } catch (error) {
        db.exec(sql.rollbackTransaction);
        throw error;
    }
    return { datasetId, imported: records.length, errors };
}
