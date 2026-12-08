import { View, Text, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { copy } from '@/content/en';
import { routes } from '@/config/app';
import { IconButton } from '@/components/labeling/controls';
import { LabelingProgress } from '@/components/labeling/labeling-progress';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { useTheme } from '@/providers/theme-provider';
import { createStyles, brandBarHeights } from './labeling-screen.styles';
import type { LabelingScreenModel } from './use-labeling-screen';
function BrandMark() {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.logo}>
            {brandBarHeights.map((height, index) => (
                <View key={index} style={[styles.logoBar, { height }]} />
            ))}
        </View>
    );
}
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
        <View style={styles.brandRow}>
            <View style={styles.brand}>
                <BrandMark />
                <Text style={styles.brandText}>{copy.charter}</Text>
                <SavingIndicator active={model.store.busy && model.ready} />
            </View>
            <View style={styles.demoPill}>
                <View style={styles.dot} />
                <Text style={styles.demoText}>
                    {model.store.mode === 'local' ? copy.localDemoBadge : copy.workspaceBadge}
                </Text>
            </View>
        </View>
    );
}
function LabelingTitle({ transitioning }: { transitioning: boolean }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.headingRow}>
            <Text accessibilityRole="header" style={styles.heading}>
                {copy.chartLabeling}
            </Text>
            <IconButton
                label={copy.settings}
                icon="settings"
                size={46}
                onPress={() => router.navigate(routes.settings)}
                disabled={transitioning}
            />
        </View>
    );
}
export function LabelingHeader({ model }: { model: LabelingScreenModel }) {
    return (
        <>
            <WorkspaceBrand model={model} />
            <LabelingTitle transitioning={model.transitioning} />
            {model.store.dataset && (
                <LabelingProgress
                    key={`${model.store.account?.id ?? 'demo'}:${model.store.dataset?.id ?? 'unassigned'}`}
                    completed={model.completed}
                    total={model.images.length}
                />
            )}
        </>
    );
}
