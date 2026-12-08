import { readdir, realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { serverCopy } from '../content/en.ts';
import { requireValue } from '../errors.ts';

export type ImportEntry = { sourceId: string; fileName: string };

/** Entries from a plain folder are named `images/<relative path>`. */
export const IMAGES_PREFIX = 'images/';

const IMAGE_EXTENSION = /\.(png|jpe?g|webp|gif|avif)$/i;

/** True when `path` is `root` or lies inside it. */
export function contains(root: string, path: string) {
    const local = relative(root, path);
    return local !== '..' && !local.startsWith('..' + sep) && !isAbsolute(local);
}

/** Lists every supported image file below `root`, in a stable order. */
export async function listLocalImages(root: string): Promise<ImportEntry[]> {
    const paths = (await collectImagePaths(root)).sort();
    return paths.map((path) => {
        const fileName = IMAGES_PREFIX + relative(root, path).split(sep).join('/');
        return { sourceId: fileName, fileName };
    });
}

/**
 * Resolves symlinks and checks the file stays inside `root`.
 * Returns null for a missing file or a directory.
 */
export async function resolveImageFile(root: string, path: string) {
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

async function collectImagePaths(directory: string): Promise<string[]> {
    const paths: string[] = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) paths.push(...(await collectImagePaths(path)));
        else if (entry.isFile() && IMAGE_EXTENSION.test(entry.name)) paths.push(path);
    }
    return paths;
}
