import { router } from 'expo-router';
import { ActionGroup, ActionRow } from '@/components/lists/action-list';
import { accents } from '@/constants/accents';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useTheme, type ThemeMode } from '@/providers/theme-provider';
import { SettingsGroup } from './settings-group';

const modeLabels: Record<ThemeMode, string> = {
    system: copy.systemAppearance,
    light: copy.lightAppearance,
    dark: copy.darkAppearance,
};

/** One row that opens the appearance page and says what is currently chosen. */
export function AppearanceSection() {
    const theme = useTheme();
    return (
        <SettingsGroup>
            <ActionGroup>
                <ActionRow
                    icon="palette"
                    title={copy.appearance}
                    description={`${modeLabels[theme.mode]} · ${accents[theme.accent].label}`}
                    onPress={() => router.push(routes.appearance)}
                />
            </ActionGroup>
        </SettingsGroup>
    );
}
