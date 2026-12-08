import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { spacing, typography } from '@/ui/tokens';
export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        full: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
        compact: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
        },
        label: {
            flexShrink: 1,
            textAlign: 'center',
            color: colors.muted,
            fontSize: typography.body,
        },
    });
