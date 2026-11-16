import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenTransition } from '@/components/screen-transition';
import { SaveFeedback } from '@/components/controls';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labeling-screen.styles';
import { useLabelingScreen } from './use-labeling-screen';
import { LabelingHeader } from './labeling-header';
import { WorkspaceContent } from './workspace-content';
import { LabelingActions } from './labeling-actions';
import { ImageBuffer } from './image-buffer';
import { LabelingOverlays } from './labeling-overlays';
export default function LabelingScreen() {
    const model = useLabelingScreen();
    const styles = useThemedStyles(createStyles);
    return (
        <ScreenTransition>
            <SafeAreaView style={styles.page}>
                <View testID="main-workspace" style={styles.frame}>
                    <LabelingHeader model={model} />
                    <View style={styles.cardSlot}>
                        <WorkspaceContent model={model} />
                    </View>
                    {model.store.dataset && <LabelingActions model={model} />}
                    {!model.activeSheet && <SaveFeedback />}
                </View>
                <ImageBuffer model={model} />
                <LabelingOverlays model={model} />
            </SafeAreaView>
        </ScreenTransition>
    );
}
