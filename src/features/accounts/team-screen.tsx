import { router } from 'expo-router';
import { View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { Button } from '@/components/labeling/controls';
import { LoadingState } from '@/components/feedback/loading-state';
import { ConfirmationDialog } from '@/components/feedback/confirmation-dialog';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { AccountNote } from './account-section';
import { useTeamAccounts } from './use-team-accounts';
import { TeamAccountRow } from './team-account-row';
function TeamDirectory() {
    const team = useTeamAccounts();
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.directory}>
            <View style={styles.row}>
                <Button disabled={team.disabled} onPress={() => router.push(routes.createAccount)}>
                    {copy.createAccount}
                </Button>
                <Button
                    tone="quiet"
                    disabled={team.disabled || team.loading}
                    onPress={team.refresh}
                >
                    {copy.refresh}
                </Button>
            </View>
            {team.loading && <LoadingState label={copy.loadingAccounts} compact />}
            {team.accounts.map((person, index) => (
                <TeamAccountRow
                    key={person.id}
                    person={person}
                    ownId={team.ownId}
                    disabled={team.disabled}
                    divider={index < team.accounts.length - 1}
                    onRevoke={team.select}
                />
            ))}
            {!!team.error && !team.selected && <AccountNote error>{team.error}</AccountNote>}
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
