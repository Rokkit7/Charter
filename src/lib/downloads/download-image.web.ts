import type { DisplayImage } from '@/application/display-image';
import { downloadCopy } from '@/content/downloads';
import { resolveImageSource } from '@/infrastructure/images/image-source';
import { downloadBlob } from './browser-download';

export async function downloadImage(image: DisplayImage) {
    const { uri, headers } = resolveImageSource(image);
    const response = await fetch(uri, { credentials: 'include', headers });
    if (!response.ok) throw new Error(downloadCopy.failed);
    downloadBlob(await response.blob(), image.title);
}
