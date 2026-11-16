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
        'Source, revision, and name are required.',
    );
    const root = await realpath(input.directory);
    requireValue(
        resolve(storage) !== root && !resolve(storage).startsWith(root + sep),
        'Image storage must be outside the imported source directory.',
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
    requireValue(paths.length, 'No PNG, JPEG, or WebP images were found.');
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
        requireValue(verified.startsWith(root + sep), 'Image path escapes the source directory.');
        const name = `images/${relative(root, path).split(sep).join('/')}`;
        const bytes = await readFile(path);
        const type = mime(bytes);
        if (!type) {
            errors.push(`${name}: invalid or unsupported image`);
            continue;
        }
        const checksum = digest(bytes);
        const id = digest(`${datasetId}\n${name}`);
        const existing = db.prepare('SELECT checksum FROM images WHERE id=?').get(id) as
            | {
                  checksum: string;
              }
            | undefined;
        requireValue(
            !existing || existing.checksum === checksum,
            `Source revision changed at ${name}. Import a new revision instead.`,
        );
        const storageName = `${checksum}${extname(path).toLowerCase()}`;
        await copyFile(path, resolve(storage, storageName));
        records.push({ id, name, storageName, checksum, type, index });
    }
    requireValue(records.length, 'No valid images were found.');
    // Immutable revisions must not silently lose images on a repeated import.
    const known = db.prepare('SELECT id FROM images WHERE dataset_id=?').all(datasetId) as {
        id: string;
    }[];
    requireValue(
        !known.length || known.length === records.length,
        'This revision changed its image count. Use a new revision.',
    );
    requireValue(
        known.every((row) => records.some((record) => record.id === row.id)),
        'This revision is missing previously imported images. Restore them or use a new revision.',
    );
    db.exec('BEGIN IMMEDIATE');
    try {
        db.prepare('UPDATE datasets SET active=0').run();
        db.prepare(
            'INSERT INTO datasets VALUES(?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET active=1',
        ).run(datasetId, input.name, input.source, input.revision);
        const insert = db.prepare(
            'INSERT INTO images VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',
        );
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
        db.exec('COMMIT');
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
    return { datasetId, imported: records.length, errors };
}
