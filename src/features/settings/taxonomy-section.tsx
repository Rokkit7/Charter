import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { ActionGroup } from '@/components/lists/action-list';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import { SettingsGroup } from './settings-group';

export function TaxonomySection() {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const { state, blocked: savingBlocked, changeTaxonomy, ...workspace } = useLabeling();
    const blocked = savingBlocked || !workspace.dataset;
    return (
        <SettingsGroup>
            <View accessibilityRole="radiogroup" accessibilityLabel={copy.pitfallTaxonomy}>
                <ActionGroup>
                    {workspace.taxonomies.map((t) => {
                        const selected = state.activeTaxonomy === t.id;
                        return (
                            <Pressable
                                key={t.id}
                                accessibilityRole="radio"
                                accessibilityLabel={t.name}
                                aria-checked={selected}
                                accessibilityState={{ checked: selected, disabled: blocked }}
                                disabled={blocked}
                                onPress={() => void changeTaxonomy(t.id)}
                                style={[
                                    styles.choice,
                                    selected && styles.choiceSelected,
                                    blocked && styles.disabled,
                                ]}
                            >
                                <View style={styles.choiceText}>
                                    <Text style={styles.choiceName}>{t.name}</Text>
                                    <Text style={styles.note}>
                                        {copy.taxonomyTermCount(t.entries.length)}
                                    </Text>
                                </View>
                                <View style={[styles.radio, selected && styles.radioSelected]}>
                                    {selected && (
                                        <Icon name="check" color={colors.onPrimary} size={14} />
                                    )}
                                </View>
                            </Pressable>
                        );
                    })}
                </ActionGroup>
            </View>
        </SettingsGroup>
    );
}
