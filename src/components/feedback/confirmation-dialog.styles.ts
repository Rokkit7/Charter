import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { layout, spacing, radius, typography } from '@/ui/tokens';
export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
        backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.backdrop, opacity: 0.6 },
        dialog: {
            width: '100%',
            maxWidth: layout.contentWidth,
            borderRadius: radius.card,
            padding: spacing.xl,
            gap: spacing.lg,
            backgroundColor: colors.surface,
        },
        title: { fontSize: typography.section, fontWeight: '700', color: colors.ink },
        message: { fontSize: typography.body, lineHeight: 22, color: colors.muted },
        error: { fontSize: typography.body, lineHeight: 22, color: colors.red },
        actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
    });
