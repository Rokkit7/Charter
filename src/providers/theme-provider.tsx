import { storageKeys } from '@/config/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PropsWithChildren } from 'react';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeDocument } from '@/hooks/use-theme-document';
import { darkColors, lightColors } from '@/constants/palette';
import { applyAccent, defaultAccent, isAccentId, type AccentId } from '@/constants/accents';

export type ThemeMode = 'system' | 'light' | 'dark';
const isThemeMode = (value: string | null): value is ThemeMode =>
    value === 'light' || value === 'dark' || value === 'system';

/** A single stored preference that is loaded once and saved one write at a time. */
function usePersistedChoice<T extends string>(
    key: string,
    initial: T,
    isValid: (value: string | null) => value is T,
    messages: { load: string; save: string },
) {
    const [value, setValue] = useState<T>(initial);
    const [ready, setReady] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);
    useEffect(() => {
        let active = true;
        AsyncStorage.getItem(key)
            .then((stored) => {
                if (active && isValid(stored)) setValue(stored);
            })
            .catch(() => {
                if (active) setError(messages.load);
            })
            .finally(() => {
                if (active) setReady(true);
            });
        return () => {
            active = false;
        };
        // The validator and messages are module constants at every call site.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    const choose = async (next: T) => {
        if (!ready || lock.current) return;
        lock.current = true;
        setSaving(true);
        setError('');
        try {
            await AsyncStorage.setItem(key, next);
            setValue(next);
        } catch {
            setError(messages.save);
        } finally {
            lock.current = false;
            setSaving(false);
        }
    };
    return { value, ready, saving, error, choose };
}

const appearanceMessages = {
    load: 'Could not load appearance preference.',
    save: 'Could not save appearance. Try selecting it again.',
};
const accentMessages = {
    load: 'Could not load accent color.',
    save: 'Could not save accent color. Try selecting it again.',
};

function useThemeStore() {
    const system = useColorScheme();
    const appearance = usePersistedChoice<ThemeMode>(
        storageKeys.appearance,
        'system',
        isThemeMode,
        appearanceMessages,
    );
    const accent = usePersistedChoice<AccentId>(
        storageKeys.accent,
        defaultAccent,
        isAccentId,
        accentMessages,
    );
    const mode = appearance.value;
    const dark = mode === 'dark' || (mode === 'system' && system === 'dark');
    const colors = useMemo(
        () => applyAccent(dark ? darkColors : lightColors, accent.value, dark),
        [dark, accent.value],
    );
    useThemeDocument(colors.background, dark);
    return {
        mode,
        dark,
        colors,
        ready: appearance.ready && accent.ready,
        saving: appearance.saving || accent.saving,
        error: appearance.error,
        setAppearance: appearance.choose,
        accent: accent.value,
        accentError: accent.error,
        setAccent: accent.choose,
    };
}

const ThemeContext = createContext<ReturnType<typeof useThemeStore> | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
    const value = useThemeStore();
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    const value = useContext(ThemeContext);
    if (!value) throw new Error('ThemeProvider is missing.');
    return value;
}
