import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Button } from '@/components/controls';
import { Icon, type IconName } from '@/components/icon';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme, type ThemeMode } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import { useManifestExport } from './use-manifest-export';
const appearances: { mode: ThemeMode; label: string; icon: IconName }[] = [
    { mode: 'system', label: 'System', icon: 'system' },
    { mode: 'light', label: 'Light', icon: 'sun' },
    {
        mode: 'dark',
        label: 'Dark',
        icon: 'moon',
    },
];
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
                    ? `${workspace.account.email} · ${workspace.account.role}`
                    : 'Local demo · Saved on this device'}
            </Text>
            {workspace.dataset.name ? (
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
                    <Button
                        tone="quiet"
                        disabled={workspace.busy}
                        onPress={() => void workspace.disconnect()}
                    >
                        {copy.signOut}
                    </Button>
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
export function TaxonomySection() {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const { state, blocked, changeTaxonomy, ...workspace } = useLabeling();
    return (
        <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
                {copy.pitfallTaxonomy}
            </Text>
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel={copy.pitfallTaxonomy}
                style={{ gap: 10 }}
            >
                {workspace.taxonomies.map((t) => {
                    const selected = state.activeTaxonomy === t.id;
                    return (
                        <Pressable
                            key={t.id}
                            accessibilityRole="radio"
                            accessibilityLabel={`${t.name}, preview vocabulary`}
                            aria-checked={selected}
                            accessibilityState={{
                                checked: selected,
                                disabled: blocked,
                            }}
                            disabled={blocked}
                            onPress={() => void changeTaxonomy(t.id)}
                            style={[styles.taxonomy, selected && styles.selected]}
                        >
                            <View
                                style={[styles.radio, selected && { borderColor: colors.primary }]}
                            >
                                {selected && <View style={styles.radioDot} />}
                            </View>
                            <View style={styles.taxonomyText}>
                                <Text style={styles.taxonomyName}>{t.name}</Text>
                                <Text style={styles.taxonomyCount}>
                                    {t.entries.length} {copy.previewTerms}
                                    {t.expectedCount} {copy.inPublication}
                                </Text>
                            </View>
                            {selected && <Icon name="check" color={colors.primary} size={20} />}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
export function ProgressSection() {
    const styles = useThemedStyles(createStyles);
    const workspace = useLabeling();
    const { state, blocked } = workspace;
    const { exporting, error, exportLabels } = useManifestExport();
    const charts = state.decisions.filter((d) => d.label === 'chart').length;
    const highQuality = state.decisions.filter((d) => d.high_quality).length;
    return (
        <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
                {copy.yourProgress}
            </Text>
            <View style={styles.stats}>
                {[
                    [charts, 'Charts'],
                    [state.decisions.length - charts, 'No chart'],
                    [highQuality, 'High quality'],
                ].map(([count, label]) => (
                    <View key={label} style={styles.stat}>
                        <Text style={styles.statValue}>{count}</Text>
                        <Text style={styles.statLabel}>{label}</Text>
                    </View>
                ))}
            </View>
            <View style={styles.exportButton}>
                <Button
                    disabled={blocked || !state.decisions.length || exporting}
                    onPress={() => void exportLabels()}
                >
                    {exporting ? 'Preparing download…' : 'Download metadata.jsonl'}
                </Button>
            </View>
            {workspace.account?.role === 'admin' && (
                <View style={styles.exportButton}>
                    <Button
                        tone="secondary"
                        disabled={blocked || exporting}
                        onPress={() => void exportLabels(true)}
                    >
                        {copy.downloadTeamLabels}
                    </Button>
                </View>
            )}
            {!!error && (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                    {error}
                </Text>
            )}
        </View>
    );
}
export function AppearanceSection() {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const theme = useTheme();
    return (
        <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
                {copy.appearance}
            </Text>
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel={copy.appearance}
                style={styles.appearanceRow}
            >
                {appearances.map((option) => (
                    <Pressable
                        key={option.mode}
                        accessibilityRole="radio"
                        accessibilityLabel={option.label}
                        aria-checked={theme.mode === option.mode}
                        accessibilityState={{
                            checked: theme.mode === option.mode,
                            disabled: !theme.ready || theme.saving,
                        }}
                        disabled={!theme.ready || theme.saving}
                        onPress={() => void theme.setAppearance(option.mode)}
                        style={[styles.appearance, theme.mode === option.mode && styles.selected]}
                    >
                        <Icon
                            name={option.icon}
                            color={theme.mode === option.mode ? colors.primary : colors.muted}
                            size={21}
                        />
                        <Text
                            style={[
                                styles.appearanceLabel,
                                theme.mode === option.mode && {
                                    color: colors.primaryDark,
                                },
                            ]}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                ))}
            </View>
            {!!theme.error && (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                    {theme.error}
                </Text>
            )}
        </View>
    );
}
