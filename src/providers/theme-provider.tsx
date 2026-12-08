import { storageKeys } from '@/config/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PropsWithChildren } from 'react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useThemeDocument } from '@/hooks/use-theme-document';
import { darkColors, lightColors } from '@/constants/palette';

export type ThemeMode = 'system' | 'light' | 'dark';
const KEY = storageKeys.appearance;

function useThemeStore() {
    const system = useColorScheme();
    const [mode, setMode] = useState<ThemeMode>('system');
    const [ready, setReady] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);
    useEffect(() => {
        let active = true;
        AsyncStorage.getItem(KEY)
            .then((value) => {
                if (active && (value === 'light' || value === 'dark' || value === 'system'))
                    setMode(value);
            })
            .catch(() => {
                if (active) setError('Could not load appearance preference.');
            })
            .finally(() => {
                if (active) setReady(true);
            });
        return () => {
            active = false;
        };
    }, []);
    const setAppearance = async (next: ThemeMode) => {
        if (!ready || lock.current) return;
        lock.current = true;
        setSaving(true);
        setError('');
        try {
            await AsyncStorage.setItem(KEY, next);
            setMode(next);
        } catch {
            setError('Could not save appearance. Try selecting it again.');
        } finally {
            lock.current = false;
            setSaving(false);
        }
    };
    const dark = mode === 'dark' || (mode === 'system' && system === 'dark');
    const colors = dark ? darkColors : lightColors;
    useThemeDocument(colors.background, dark);
    return { mode, dark, colors, ready, saving, error, setAppearance };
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
