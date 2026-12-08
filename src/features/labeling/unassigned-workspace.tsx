import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '@/components/labeling/controls';
import { LoadingState } from '@/components/feedback/loading-state';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labeling-screen.styles';
function DatasetCheckFeedback() {
    const store = useLabeling();
    const styles = useThemedStyles(createStyles);
    if (store.checkingDataset) return <LoadingState label={copy.checkingDataset} compact />;
    return (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
            {store.datasetCheckError ? copy.datasetCheckFailed : copy.waitingForDataset}
        </Text>
    );
}
export function UnassignedWorkspace() {
    const store = useLabeling();
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.empty}>
            <Text style={styles.completeTitle}>{copy.noDatasetTitle}</Text>
            <Text style={styles.body}>{copy.noDatasetHint}</Text>
            <View style={styles.restore}>
                <Button onPress={() => router.push(routes.account)}>{copy.manageAccount}</Button>
            </View>
            <View style={styles.restore}>
                <Button
                    tone="quiet"
                    disabled={store.busy || store.checkingDataset}
                    onPress={() => void store.refreshDataset()}
                >
                    {copy.refreshWorkspace}
                </Button>
            </View>
            <View testID="dataset-check-feedback" style={styles.datasetFeedback}>
                <DatasetCheckFeedback />
            </View>
        </View>
    );
}
