import * as Sharing from 'expo-sharing';
import type { DisplayImage } from '@/application/display-image';
import { downloadCopy } from '@/content/downloads';
import { imageFileType } from '@/domain/files';
import { cacheOriginalImage } from '@/infrastructure/image-file';

export async function downloadImage(image: DisplayImage) {
    if (!(await Sharing.isAvailableAsync())) throw new Error(downloadCopy.unavailable);
    const file = await cacheOriginalImage(image);
    const { mime, uti } = imageFileType(image.title);
    await Sharing.shareAsync(file.uri, {
        mimeType: mime,
        UTI: uti,
        dialogTitle: downloadCopy.saveImage,
    });
}
