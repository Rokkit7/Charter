import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { accentIds, accents } from '@/constants/accents';
import { copy } from '@/content/en';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';

export function AccentPicker() {
    const theme = useTheme();
    const styles = useThemedStyles(createStyles);
    useErrorToast(theme.accentError);
    const scheme = theme.dark ? 'dark' : 'light';
    return (
        <View style={styles.preference}>
            <Text style={styles.preferenceTitle}>{copy.accentColor}</Text>
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel={copy.accentColor}
                style={styles.accentRow}
            >
                {accentIds.map((id) => {
                    const selected = theme.accent === id;
                    const shades = accents[id][scheme];
                    return (
                        <Pressable
                            key={id}
                            accessibilityRole="radio"
                            accessibilityLabel={accents[id].label}
                            aria-checked={selected}
                            accessibilityState={{
                                checked: selected,
                                disabled: !theme.ready || theme.saving,
                            }}
                            disabled={!theme.ready || theme.saving}
                            onPress={() => void theme.setAccent(id)}
                            style={[styles.swatchRing, selected && { borderColor: shades.primary }]}
                        >
                            <View style={[styles.swatch, { backgroundColor: shades.primary }]}>
                                {selected && (
                                    <Icon name="check" color={shades.onPrimary} size={20} />
                                )}
                            </View>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}
