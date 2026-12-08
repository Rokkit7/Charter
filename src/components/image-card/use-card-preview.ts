import type { DisplayImage } from '@/application/display-image';

export function useCardPreview(
    source: DisplayImage['source'],
    _attempt: number,
    _priority: 'low' | 'high',
    _onError: () => void,
) {
    return source;
}
