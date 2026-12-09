import { View, Text, ActivityIndicator, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { copy } from '@/content/en';
import { routes } from '@/config/app';
import { IconButton } from '@/components/labeling/controls';
import { LabelingProgress } from '@/components/labeling/labeling-progress';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { useTheme } from '@/providers/theme-provider';
import { layout } from '@/ui/tokens';
import { createStyles } from './labeling-screen.styles';
import { BrandMark } from '@/components/brand/brand-mark';
import type { LabelingScreenModel } from './use-labeling-screen';
import { QueueTabs } from './queue-tabs';
function SavingIndicator({ active }: { active: boolean }) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    return (
        <View testID="save-indicator-slot" style={styles.saveIndicatorSlot}>
            {active && (
                <ActivityIndicator
                    testID="save-indicator"
                    accessibilityLabel={copy.savingDecision}
                    color={colors.primary}
                    size="small"
                />
            )}
        </View>
    );
}
function WorkspaceBrand({ model }: { model: LabelingScreenModel }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.brand}>
            <BrandMark />
            <Text accessibilityRole="header" style={styles.brandText}>
                {copy.charter}
            </Text>
            <SavingIndicator active={model.store.busy && model.ready} />
        </View>
    );
}
/** Below this width the badge collapses to its dot so the brand and settings button keep their room. */
const compactStatusWidth = 360;

function WorkspaceStatus({ model }: { model: LabelingScreenModel }) {
    const styles = useThemedStyles(createStyles);
    const { width } = useWindowDimensions();
    const label = model.store.mode === 'local' ? copy.localDemoBadge : copy.workspaceBadge;
    return (
        <View accessible accessibilityLabel={label} style={styles.status}>
            <View style={styles.dot} />
            {width >= compactStatusWidth && (
                <Text numberOfLines={1} style={styles.statusText}>
                    {label}
                </Text>
            )}
        </View>
    );
}
export function LabelingHeader({ model }: { model: LabelingScreenModel }) {
    const styles = useThemedStyles(createStyles);
    return (
        <>
            <View style={styles.topBar}>
                <WorkspaceBrand model={model} />
                <View style={styles.topActions}>
                    <WorkspaceStatus model={model} />
                    <IconButton
                        label={copy.settings}
                        icon="settings"
                        tone="bare"
                        size={layout.minimumTarget}
                        onPress={() => router.navigate(routes.settings)}
                        disabled={model.transitioning}
                    />
                </View>
            </View>
            {model.store.dataset && (
                <>
                    <QueueTabs model={model} />
                    <LabelingProgress
                        key={`${model.store.account?.id ?? 'demo'}:${model.store.dataset?.id ?? 'unassigned'}:${model.store.queueMode}`}
                        completed={model.progress.completed}
                        total={model.progress.total}
                        caption={model.rereviewing ? copy.reReviewedCaption : copy.reviewedCaption}
                    />
                </>
            )}
        </>
    );
}
