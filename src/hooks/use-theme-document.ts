import { useEffect } from 'react';
import * as SystemUI from 'expo-system-ui';

export function useThemeDocument(background: string, dark: boolean) {
    useEffect(() => {
        void SystemUI.setBackgroundColorAsync(background).catch(() => {});
    }, [background]);
    void dark;
}
