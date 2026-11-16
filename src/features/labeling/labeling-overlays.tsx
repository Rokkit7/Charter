import { ImageViewer } from '@/components/image-viewer';
import { PitfallSheet } from '@/components/pitfall-sheet';
import type { LabelingScreenModel } from './use-labeling-screen';
export function LabelingOverlays({ model }: { model: LabelingScreenModel }) {
    return (
        <>
            {model.activeSheet && (
                <PitfallSheet taxonomy={model.activeSheet.taxonomy} onClose={model.closeSheet} />
            )}
            {model.fullscreen && model.current && (
                <ImageViewer image={model.current} onClose={model.closeFullscreen} />
            )}
        </>
    );
}
