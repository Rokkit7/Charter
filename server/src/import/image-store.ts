import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Writes an original under its final name only once the whole file is on disk. */
export async function storeOriginal(storage: string, name: string, bytes: Buffer) {
    const temporary = join(storage, randomUUID() + '.tmp');
    try {
        await writeFile(temporary, bytes, { flag: 'wx' });
        await rename(temporary, join(storage, name));
    } finally {
        await rm(temporary, { force: true });
    }
}
