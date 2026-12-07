import type { Ref } from 'react';
import type { DisplayImage } from '@/application/display-image';
export type CardAction = 'chart' | 'no_chart' | 'quality';
export type ImageCardHandle = { perform: (action: CardAction) => Promise<void> };
export type ImageCardProps = {
    ref?: Ref<ImageCardHandle>;
    image: DisplayImage;
    active: boolean;
    disabled: boolean;
    onDecision: (action: CardAction) => Promise<boolean>;
    onPitfalls: () => void;
    onSkip: () => void;
    onLoadFailure: (imageId: string) => void;
    onReady: (source: DisplayImage['source'] | null) => void;
    onAnimating: (busy: boolean) => void;
    onFullscreen: () => void;
    onQuality: () => void;
};
