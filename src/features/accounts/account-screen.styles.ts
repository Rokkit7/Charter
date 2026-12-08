import type { ThemeColors } from '@/constants/palette';
import { spacing } from '@/ui/tokens';
import { StyleSheet } from 'react-native';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        section: {
            gap: spacing.lg,
            paddingBottom: spacing.xl,
            borderBottomWidth: 1,
            borderBottomColor: colors.line,
        },
        sectionTitle: { fontSize: 19, fontWeight: '700', color: colors.ink },
        identity: { fontSize: 17, fontWeight: '600', color: colors.ink },
        note: { fontSize: 13, lineHeight: 21, color: colors.muted },
        error: { fontSize: 13, lineHeight: 21, color: colors.red },
        row: { flexDirection: 'row', gap: 10 },
        directory: { gap: spacing.lg },
        person: { gap: 10 },
        personDivider: {
            borderBottomWidth: 1,
            borderBottomColor: colors.line,
            paddingBottom: 20,
        },
    });
