import { Text, View } from 'react-native';
import { Button } from '@/components/labeling/controls';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import { useManifestExport } from './use-manifest-export';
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
                    [charts, copy.charts],
                    [state.decisions.length - charts, copy.noChartStat],
                    [highQuality, copy.highQualityStat],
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
                    {exporting ? copy.preparingDownload : copy.downloadMetadata}
                </Button>
            </View>
            {workspace.account?.role === 'admin' && (
                <View style={styles.exportButton}>
                    <Button
                        tone="secondary"
                        disabled={blocked || exporting || !workspace.dataset}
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
