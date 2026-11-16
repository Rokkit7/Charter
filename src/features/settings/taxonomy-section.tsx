import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
export function TaxonomySection() {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const { state, blocked: savingBlocked, changeTaxonomy, ...workspace } = useLabeling();
    const blocked = savingBlocked || !workspace.dataset;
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
                            accessibilityLabel={copy.taxonomyAccessibilityLabel(t.name)}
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
