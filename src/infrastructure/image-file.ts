import { Asset } from 'expo-asset';
import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import type { DisplayImage } from '@/application/display-image';
import { downloadCopy } from '@/content/downloads';
import { imageFileType } from '@/domain/files';
import { resolveImageSource } from './image-source';

async function originalBytes(image: DisplayImage) {
    const { uri, headers } = resolveImageSource(image);
    if (headers) {
        const response = await fetch(uri, { headers });
        if (!response.ok) throw new Error(downloadCopy.failed);
        return { bytes: await response.bytes(), contentType: response.headers.get('content-type') };
    }
    const asset =
        typeof image.source === 'number' ? Asset.fromModule(image.source) : Asset.fromURI(uri);
    await asset.downloadAsync();
    if (!asset.localUri) throw new Error(downloadCopy.missingOriginal);
    return { bytes: await new File(asset.localUri).bytes() };
}

export async function cacheOriginalImage(image: DisplayImage) {
    const file = new File(Paths.cache, image.title);
    const { bytes, contentType } = await originalBytes(image);
    await file.write(bytes);
    return { file, type: imageFileType(image.title, contentType) };
}
