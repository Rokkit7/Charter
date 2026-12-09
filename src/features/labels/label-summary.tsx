import { Text, View } from 'react-native';
import { verdicts, type VerdictCounts } from '@/domain/label-review';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labels-screen.styles';
import { verdictStyle } from './verdict-style';

export type SummaryTile = { value: number; label: string };

/** Headline numbers plus one bar showing how the decisions split across outcomes. */
export function LabelSummary({ tiles, counts }: { tiles: SummaryTile[]; counts: VerdictCounts }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const present = verdicts.filter((verdict) => counts[verdict] > 0);
    return (
        <View style={styles.summary}>
            {tiles.length > 0 && (
                <View style={styles.tiles}>
                    {tiles.map((tile) => (
                        <View key={tile.label} style={styles.tile}>
                            <Text style={styles.tileValue}>{tile.value}</Text>
                            <Text style={styles.tileLabel}>{tile.label}</Text>
                        </View>
                    ))}
                </View>
            )}
            {present.length > 0 && (
                <View aria-hidden style={styles.bar}>
                    {present.map((verdict) => (
                        <View
                            key={verdict}
                            style={{
                                flexGrow: counts[verdict],
                                flexBasis: 0,
                                backgroundColor: verdictStyle(verdict, colors).color,
                            }}
                        />
                    ))}
                </View>
            )}
            <View style={styles.legend}>
                {verdicts.map((verdict) => {
                    const look = verdictStyle(verdict, colors);
                    return (
                        <View key={verdict} style={styles.legendItem}>
                            <View style={[styles.legendDot, { backgroundColor: look.color }]} />
                            <Text style={styles.legendText}>
                                {look.label} {counts[verdict]}
                            </Text>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}
