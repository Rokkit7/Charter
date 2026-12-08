import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '@/components/labeling/controls';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
export function WorkspaceSection() {
    const styles = useThemedStyles(createStyles);
    const workspace = useLabeling();
    if (workspace.mode === 'server')
        return (
            <View style={styles.exportButton}>
                <Button tone="secondary" onPress={() => router.push(routes.account)}>
                    {copy.manageAccount}
                </Button>
            </View>
        );
    return (
        <View style={styles.section}>
            <Text style={styles.note}>{copy.localWorkspaceIdentity}</Text>
            <View style={styles.exportButton}>
                <Button tone="secondary" onPress={() => router.push(routes.signIn)}>
                    {copy.signInToSharedWorkspace}
                </Button>
                <Button
                    tone="quiet"
                    disabled={workspace.busy}
                    onPress={() => void workspace.disconnect()}
                >
                    {copy.leaveDemo}
                </Button>
            </View>
        </View>
    );
}
