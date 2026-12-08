import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { Button } from '@/components/labeling/controls';
import { copy } from '@/content/en';
import { routes } from '@/config/app';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { AccountSection, AccountNote } from './account-section';
import { SignOutAction } from './sign-out-action';
function AccountSummary() {
    const { account, dataset } = useLabeling();
    const styles = useThemedStyles(createStyles);
    return (
        <AccountSection title={copy.accountOverview}>
            <Text style={styles.identity}>{account?.email}</Text>
            <AccountNote>
                {account?.role === 'admin' ? copy.administrator : copy.labeler}
            </AccountNote>
            {dataset && <AccountNote>{dataset.name}</AccountNote>}
        </AccountSection>
    );
}
function AccountNavigation() {
    const { account } = useLabeling();
    const styles = useThemedStyles(createStyles);
    return (
        <AccountSection>
            <AccountNote>{copy.accountDetailsHint}</AccountNote>
            <View style={styles.row}>
                <Button tone="secondary" onPress={() => router.push(routes.password)}>
                    {copy.changePassword}
                </Button>
            </View>
            {account?.role === 'admin' && (
                <>
                    <AccountNote>{copy.teamManagementHint}</AccountNote>
                    <View style={styles.row}>
                        <Button tone="secondary" onPress={() => router.push(routes.team)}>
                            {copy.teamAdministration}
                        </Button>
                    </View>
                </>
            )}
        </AccountSection>
    );
}
export default function AccountScreen() {
    const styles = useThemedStyles(createStyles);
    return (
        <PageShell
            title={copy.manageAccount}
            backLabel={copy.backToSettings}
            onBack={() => router.dismissTo(routes.settings)}
        >
            <AccountSummary />
            <AccountNavigation />
            <View style={styles.row}>
                <SignOutAction />
            </View>
        </PageShell>
    );
}
