import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { routes } from '@/config/app';
import { Icon, type IconName } from '@/components/icon';
import { copy } from '@/content/en';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useTheme, type ThemeMode } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';
import { AccentPicker } from './accent-picker';

const appearances: { mode: ThemeMode; label: string; icon: IconName }[] = [
    { mode: 'system', label: copy.systemAppearance, icon: 'system' },
    { mode: 'light', label: copy.lightAppearance, icon: 'sun' },
    { mode: 'dark', label: copy.darkAppearance, icon: 'moon' },
];

function ThemeModes() {
    const theme = useTheme();
    const styles = useThemedStyles(createStyles);
    const disabled = !theme.ready || theme.saving;
    return (
        <View style={styles.preference}>
            <Text style={styles.preferenceTitle}>{copy.themeMode}</Text>
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel={copy.appearance}
                style={styles.segmented}
            >
                {appearances.map((option) => {
                    const selected = theme.mode === option.mode;
                    return (
                        <Pressable
                            key={option.mode}
                            accessibilityRole="radio"
                            accessibilityLabel={option.label}
                            aria-checked={selected}
                            accessibilityState={{ checked: selected, disabled }}
                            disabled={disabled}
                            onPress={() => void theme.setAppearance(option.mode)}
                            style={[styles.segment, selected && styles.segmentSelected]}
                        >
                            <Icon
                                name={option.icon}
                                color={selected ? theme.colors.primary : theme.colors.muted}
                                size={18}
                            />
                            <Text
                                style={[styles.segmentText, selected && styles.segmentTextSelected]}
                            >
                                {option.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

export default function AppearanceScreen() {
    const styles = useThemedStyles(createStyles);
    const theme = useTheme();
    useErrorToast(theme.error);
    return (
        <PageShell
            title={copy.appearance}
            backLabel={copy.backToSettings}
            onBack={() => router.dismissTo(routes.settings)}
        >
            <View style={styles.preferences}>
                <ThemeModes />
                <AccentPicker />
            </View>
        </PageShell>
    );
}
