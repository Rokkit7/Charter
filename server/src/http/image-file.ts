import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import type { ServerResponse } from 'node:http';
import { join } from 'node:path';
import { serverCopy } from '../content/en.ts';
import { ServiceError } from '../errors.ts';
import type { StoredImage } from '../workspace/workspace.ts';

const STORAGE_NAME_PATTERN = /^[a-f0-9]{64}\.(png|jpe?g|webp|gif|avif)$/;

/** Streams an original image from private storage after validating its stored name. */
export async function sendImageFile(
    response: ServerResponse,
    storage: string,
    image: StoredImage | undefined,
) {
    if (!image || !STORAGE_NAME_PATTERN.test(image.storage_name))
        throw new ServiceError(404, 'not_found', serverCopy.imageWasNotFound);
    const filename = join(storage, image.storage_name);
    const info = await stat(filename).catch(() => null);
    if (!info?.isFile())
        throw new ServiceError(404, 'missing_image', serverCopy.theOriginalImageIsUnavailable);
    response.setHeader('Content-Type', image.mime);
    response.setHeader('Content-Length', info.size);
    const stream = createReadStream(filename);
    stream.on('error', () => response.destroy());
    stream.pipe(response);
}
