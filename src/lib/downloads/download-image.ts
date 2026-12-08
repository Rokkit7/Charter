import * as Sharing from 'expo-sharing';
import type { DisplayImage } from '@/application/display-image';
import { downloadCopy } from '@/content/downloads';
import { cacheOriginalImage } from '@/infrastructure/images/image-file';

export async function downloadImage(image: DisplayImage) {
    if (!(await Sharing.isAvailableAsync())) throw new Error(downloadCopy.unavailable);
    const { file, type } = await cacheOriginalImage(image);
    await Sharing.shareAsync(file.uri, {
        mimeType: type.mime,
        UTI: type.uti,
        dialogTitle: downloadCopy.saveImage,
    });
}
