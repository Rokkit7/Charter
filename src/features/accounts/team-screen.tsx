import { router } from 'expo-router';
import { View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { Button, IconButton } from '@/components/labeling/controls';
import { ActionGroup } from '@/components/lists/action-list';
import { LoadingState } from '@/components/feedback/loading-state';
import { ConfirmationDialog } from '@/components/feedback/confirmation-dialog';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { useTeamAccounts } from './use-team-accounts';
import { TeamAccountRow } from './team-account-row';
function TeamDirectory() {
    const team = useTeamAccounts();
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.directory}>
            <View style={styles.toolbar}>
                <Button disabled={team.disabled} onPress={() => router.push(routes.createAccount)}>
                    {copy.createAccount}
                </Button>
                <IconButton
                    tone="bare"
                    icon="refresh"
                    label={copy.refresh}
                    size={44}
                    disabled={team.disabled || team.loading}
                    onPress={team.refresh}
                />
            </View>
            {team.loading && <LoadingState label={copy.loadingAccounts} compact />}
            <ActionGroup>
                {team.accounts.map((person) => (
                    <TeamAccountRow
                        key={person.id}
                        person={person}
                        ownId={team.ownId}
                        disabled={team.disabled}
                        onRevoke={team.select}
                    />
                ))}
            </ActionGroup>
            {team.selected && (
                <ConfirmationDialog
                    title={copy.confirmRevoke}
                    message={copy.revokeConfirmation}
                    confirmLabel={copy.confirmRevoke}
                    busy={team.disabled}
                    error={team.error}
                    onCancel={() => team.select(null)}
                    onConfirm={team.revoke}
                />
            )}
        </View>
    );
}
export default function TeamScreen() {
    return (
        <PageShell
            title={copy.teamAccounts}
            backLabel={copy.backToAccount}
            onBack={() => router.dismissTo(routes.account)}
        >
            <TeamDirectory />
        </PageShell>
    );
}
