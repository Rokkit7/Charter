import { useMemo } from 'react';
import type { ThemeColors } from '@/constants/palette';
import { useTheme } from '@/providers/theme-provider';

/** Factories stay outside components and rebuild only when the palette changes. */
export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
    const { colors } = useTheme();
    return useMemo(() => factory(colors), [factory, colors]);
}
