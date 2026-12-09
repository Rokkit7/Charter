import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenTransition } from '@/components/layout/screen-transition';
import { useSaveErrorToast } from '@/hooks/use-save-error-toast';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labeling-screen.styles';
import { useLabelingScreen } from './use-labeling-screen';
import { LabelingHeader } from './labeling-header';
import { WorkspaceContent } from './workspace-content';
import { LabelingActions } from './labeling-actions';
import { LabelingOverlays } from './labeling-overlays';
import { useLabelingShortcuts } from './use-labeling-shortcuts';
export default function LabelingScreen() {
    const model = useLabelingScreen();
    useLabelingShortcuts(model);
    // While a sheet is open its own footer shows the error, so the page stays quiet.
    useSaveErrorToast(!model.activeSheet);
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
                </View>
                <LabelingOverlays model={model} />
            </SafeAreaView>
        </ScreenTransition>
    );
}
