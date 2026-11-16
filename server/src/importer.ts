import { serverCopy, cliCopy } from './content/en.ts';
import { sql } from './persistence/sql.ts';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, realpath } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { requireValue } from './errors.ts';

const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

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
    return null;
}

export async function importDataset(
    db: DatabaseSync,
    storage: string,
    input: {
        directory: string;
        source: string;
        revision: string;
        name: string;
    },
) {
    requireValue(
        input.source && input.revision && input.name,
        serverCopy.sourceRevisionAndNameAreRequired,
    );
    const root = await realpath(input.directory);
    requireValue(
        resolve(storage) !== root && !resolve(storage).startsWith(root + sep),
        serverCopy.imageStorageMustBeOutsideThe,
    );
    const paths: string[] = [];

    async function walk(directory: string) {
        for (const entry of await readdir(directory, { withFileTypes: true })) {
            if (entry.isSymbolicLink()) continue;
            const full = join(directory, entry.name);
            if (entry.isDirectory()) await walk(full);
            else if (entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name)) paths.push(full);
        }
    }

    await walk(root);
    paths.sort();
    requireValue(paths.length, serverCopy.noPNGJPEGOrWebPImages);
    await mkdir(storage, { recursive: true });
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
    for (const [index, path] of paths.entries()) {
        const verified = await realpath(path);
        requireValue(
            verified.startsWith(root + sep),
            serverCopy.imagePathEscapesTheSourceDirectory,
        );
        const name = `images/${relative(root, path).split(sep).join('/')}`;
        const bytes = await readFile(path);
        const type = mime(bytes);
        if (!type) {
            errors.push(cliCopy.invalidImage(name));
            continue;
        }
        const checksum = digest(bytes);
        const id = digest(`${datasetId}\n${name}`);
        const existing = db.prepare(sql.existingImageChecksum).get(id) as
            | {
                  checksum: string;
              }
            | undefined;
        requireValue(!existing || existing.checksum === checksum, cliCopy.revisionChanged(name));
        const storageName = `${checksum}${extname(path).toLowerCase()}`;
        await copyFile(path, resolve(storage, storageName));
        records.push({ id, name, storageName, checksum, type, index });
    }
    requireValue(records.length, serverCopy.noValidImagesWereFound);
    // Immutable revisions must not silently lose images on a repeated import.
    const known = db.prepare(sql.existingDatasetImages).all(datasetId) as {
        id: string;
    }[];
    requireValue(
        !known.length || known.length === records.length,
        serverCopy.thisRevisionChangedItsImageCount,
    );
    requireValue(
        known.every((row) => records.some((record) => record.id === row.id)),
        serverCopy.thisRevisionIsMissingPreviouslyImported,
    );
    db.exec(sql.beginTransaction);
    try {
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
