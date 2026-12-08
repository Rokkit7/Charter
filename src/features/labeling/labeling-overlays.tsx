import { ImageViewer } from '@/components/image-viewer/image-viewer';
import { PitfallSheet } from '@/components/pitfalls/pitfall-sheet';
import type { LabelingScreenModel } from './use-labeling-screen';
export function LabelingOverlays({ model }: { model: LabelingScreenModel }) {
    return (
        <>
            {model.activeSheet && model.preview != null && (
                <PitfallSheet
                    taxonomy={model.activeSheet.taxonomy}
                    preview={model.preview}
                    onClose={model.closeSheet}
                />
            )}
            {model.fullscreen && model.current && (
                <ImageViewer
                    image={model.current}
                    preview={model.preview}
                    onClose={model.closeFullscreen}
                />
            )}
        </>
    );
}
