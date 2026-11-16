import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '@/components/controls';
import { SignOutAction } from '@/features/accounts/sign-out-action';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
export function WorkspaceSection() {
    const styles = useThemedStyles(createStyles);
    const workspace = useLabeling();
    return (
        <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
                {copy.accountWorkspace}
            </Text>
            <Text style={styles.note}>
                {workspace.account
                    ? copy.workspaceIdentity(workspace.account.email, workspace.account.role)
                    : copy.localWorkspaceIdentity}
            </Text>
            {workspace.dataset ? (
                <Text style={styles.note}>
                    {workspace.dataset.name} {copy.revision}
                    {workspace.dataset.revision}
                </Text>
            ) : null}
            <View style={styles.exportButton}>
                {workspace.mode === 'local' ? (
                    <Button tone="secondary" onPress={() => router.push(routes.signIn)}>
                        {copy.signInToSharedWorkspace}
                    </Button>
                ) : (
                    <Button tone="secondary" onPress={() => router.push(routes.account)}>
                        {copy.manageAccount}
                    </Button>
                )}
            </View>
            {workspace.mode === 'server' && (
                <View style={styles.exportButton}>
                    <SignOutAction />
                </View>
            )}
            {workspace.mode === 'local' && (
                <View style={styles.exportButton}>
                    <Button
                        tone="quiet"
                        disabled={workspace.busy}
                        onPress={() => void workspace.disconnect()}
                    >
                        {copy.leaveDemo}
                    </Button>
                </View>
            )}
        </View>
    );
}
