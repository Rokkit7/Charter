import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { layout, spacing, typography } from '@/ui/tokens';
export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        page: { flex: 1, backgroundColor: colors.background },
        scroll: { alignItems: 'center', flexGrow: 1 },
        frame: {
            width: '100%',
            maxWidth: layout.contentWidth,
            padding: spacing.xl,
            paddingBottom: 100,
            gap: spacing.xl,
        },
        heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
        title: { fontSize: typography.title, color: colors.ink, fontWeight: '700' },
    });
