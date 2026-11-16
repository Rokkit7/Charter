import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/icon';
import { copy } from '@/content/en';
import { useTheme, type ThemeMode } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
const appearances: { mode: ThemeMode; label: string; icon: IconName }[] = [
    { mode: 'system', label: copy.systemAppearance, icon: 'system' },
    { mode: 'light', label: copy.lightAppearance, icon: 'sun' },
    {
        mode: 'dark',
        label: copy.darkAppearance,
        icon: 'moon',
    },
];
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
