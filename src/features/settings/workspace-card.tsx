import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { ActionGroup, ActionRow } from '@/components/lists/action-list';
import { routes } from '@/config/app';
import { Icon } from '@/components/icon';
import { LabelingProgress } from '@/components/labeling/labeling-progress';
import { copy } from '@/content/en';
import { AccountAvatar, RoleBadge } from '@/features/accounts/account-identity';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import { SettingsGroup } from './settings-group';

/** Where the reviewer stands: which workspace is open, how far along they are and their tally. */
export function WorkspaceCard() {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const { mode, account, dataset, state, images, rereviewCount } = useLabeling();
    const shared = mode === 'server';
    return (
        <SettingsGroup>
            <ActionGroup>
                <View style={styles.cardBody}>
                    <View style={styles.cardHeader}>
                        <View style={styles.cardIcon}>
                            <Icon
                                name={shared ? 'users' : 'labels'}
                                color={colors.primary}
                                size={22}
                            />
                        </View>
                        <View style={styles.cardText}>
                            <Text numberOfLines={1} style={styles.cardTitle}>
                                {dataset?.name ?? copy.noDatasetTitle}
                            </Text>
                            <Text style={styles.note}>
                                {shared ? copy.workspaceBadge : copy.localWorkspaceIdentity}
                            </Text>
                        </View>
                    </View>
                    {shared && account && (
                        <View style={styles.signedIn}>
                            <AccountAvatar email={account.email} size={32} />
                            <Text numberOfLines={1} style={styles.signedInEmail}>
                                {account.email}
                            </Text>
                            <RoleBadge role={account.role} />
                        </View>
                    )}
                    {dataset && (
                        <LabelingProgress
                            key={dataset.id}
                            completed={state.decisions.length + rereviewCount}
                            total={images.length}
                        />
                    )}
                    {rereviewCount > 0 && (
                        <View style={styles.waiting}>
                            <Icon name="undo" color={colors.gold} size={16} />
                            <Text style={styles.waitingText}>
                                {copy.reReviewWaiting(rereviewCount)}
                            </Text>
                        </View>
                    )}
                </View>
                <ActionRow
                    icon="labels"
                    title={copy.reviewLabels}
                    description={copy.reviewLabelsHint}
                    onPress={() => router.push(routes.labels)}
                />
            </ActionGroup>
        </SettingsGroup>
    );
}
