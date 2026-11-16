import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { spacing, typography } from '@/ui/tokens';
export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        form: { gap: spacing.md },
        connectionSlot: { minHeight: 28, justifyContent: 'center' },
        body: { color: colors.muted, fontSize: typography.body, lineHeight: 22 },
        label: { color: colors.ink, fontSize: 13, fontWeight: '600', marginTop: spacing.sm },
        error: { color: colors.red, fontSize: typography.body, lineHeight: 22 },
        row: { flexDirection: 'row', marginTop: spacing.sm },
    });
