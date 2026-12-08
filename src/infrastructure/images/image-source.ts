import { Asset } from 'expo-asset';
import type { DisplayImage } from '@/application/display-image';
import { downloadCopy } from '@/content/downloads';

export function resolveImageSource(image: DisplayImage) {
    if (typeof image.source === 'number')
        return { uri: Asset.fromModule(image.source).uri, headers: undefined };
    if (!image.source.uri) throw new Error(downloadCopy.missingUrl);
    return image.source;
}
