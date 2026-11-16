import { Asset } from 'expo-asset';
import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import type { DisplayImage } from '@/application/display-image';
import { downloadCopy } from '@/content/downloads';
import { resolveImageSource } from './image-source';

async function originalBytes(image: DisplayImage) {
    const { uri, headers } = resolveImageSource(image);
    if (headers) {
        const response = await fetch(uri, { headers });
        if (!response.ok) throw new Error(downloadCopy.failed);
        return response.bytes();
    }
    const asset =
        typeof image.source === 'number' ? Asset.fromModule(image.source) : Asset.fromURI(uri);
    await asset.downloadAsync();
    if (!asset.localUri) throw new Error(downloadCopy.missingOriginal);
    return new File(asset.localUri).bytes();
}

export async function cacheOriginalImage(image: DisplayImage) {
    const file = new File(Paths.cache, image.title);
    await file.write(await originalBytes(image));
    return file;
}
