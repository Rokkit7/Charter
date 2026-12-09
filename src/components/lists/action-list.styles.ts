import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { groupGap } from '@/ui/grouped-corners';
import { spacing } from '@/ui/tokens';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        group: { gap: groupGap },
        row: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            minHeight: 68,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
        },
        icon: {
            width: 40,
            height: 40,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.lavender,
        },
        iconDestructive: { backgroundColor: colors.redLight },
        text: { flex: 1, gap: 2 },
        title: { fontSize: 16, fontWeight: '600', color: colors.ink },
        description: { fontSize: 13, lineHeight: 18, color: colors.muted },
        disabled: { opacity: 0.4 },
        pressed: { backgroundColor: colors.lavender, opacity: 0.8 },
    });
