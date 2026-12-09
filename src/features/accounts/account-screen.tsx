import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { LabelingProgress } from '@/components/labeling/labeling-progress';
import { copy } from '@/content/en';
import { routes } from '@/config/app';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { AccountAvatar, RoleBadge } from './account-identity';
import { ActionGroup, ActionRow } from '@/components/lists/action-list';
import { SignOutAction } from './sign-out-action';
function ProfileCard() {
    const { account, dataset, state, images } = useLabeling();
    const styles = useThemedStyles(createStyles);
    if (!account) return null;
    return (
        <View style={styles.profile}>
            <View style={styles.profileHeader}>
                <AccountAvatar email={account.email} size={64} />
                <View style={styles.profileText}>
                    <Text numberOfLines={1} style={styles.identity}>
                        {account.email}
                    </Text>
                    <View style={styles.badges}>
                        <RoleBadge role={account.role} />
                    </View>
                </View>
            </View>
            {dataset && (
                <View style={styles.profileDataset}>
                    <Text numberOfLines={1} style={styles.note}>
                        {dataset.name}
                    </Text>
                    <LabelingProgress
                        key={`${account.id}:${dataset.id}`}
                        completed={state.decisions.length}
                        total={images.length}
                    />
                </View>
            )}
        </View>
    );
}
export default function AccountScreen() {
    const { account } = useLabeling();
    return (
        <PageShell
            title={copy.manageAccount}
            backLabel={copy.backToSettings}
            onBack={() => router.dismissTo(routes.settings)}
        >
            <ActionGroup>
                <ProfileCard />
                <ActionRow
                    icon="key"
                    title={copy.changePassword}
                    description={copy.changePasswordHint}
                    onPress={() => router.push(routes.password)}
                />
                {account?.role === 'admin' && (
                    <ActionRow
                        icon="users"
                        title={copy.teamAdministration}
                        description={copy.teamManagementHint}
                        onPress={() => router.push(routes.team)}
                    />
                )}
            </ActionGroup>
            <ActionGroup>
                <SignOutAction />
            </ActionGroup>
        </PageShell>
    );
}
