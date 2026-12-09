import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { radius, spacing } from '@/ui/tokens';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        page: { gap: spacing.xl },
        group: { gap: spacing.md },
        note: { fontSize: 13, lineHeight: 19, color: colors.muted },
        disabled: { opacity: 0.5 },

        cardBody: { gap: spacing.lg, padding: spacing.lg },
        cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
        cardIcon: {
            width: 44,
            height: 44,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.lavender,
        },
        cardText: { flex: 1, gap: 2 },
        cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
        signedIn: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.md,
            borderRadius: radius.control,
            backgroundColor: colors.lavender,
        },
        signedInEmail: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.ink },

        waiting: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius.control,
            backgroundColor: colors.goldLight,
        },
        waitingText: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.gold },

        choice: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            minHeight: 68,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
        },
        choiceSelected: { backgroundColor: colors.lavender },
        choiceText: { flex: 1, gap: 2 },
        choiceName: { fontSize: 16, fontWeight: '600', color: colors.ink },
        radio: {
            width: 24,
            height: 24,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: colors.muted,
            alignItems: 'center',
            justifyContent: 'center',
        },
        radioSelected: { borderColor: colors.primary, backgroundColor: colors.primary },

        preferences: { gap: spacing.xxl },
        preference: { gap: spacing.md },
        preferenceTitle: { fontSize: 15, fontWeight: '600', color: colors.ink },
        segmented: {
            flexDirection: 'row',
            gap: 4,
            padding: 4,
            borderRadius: radius.control,
            backgroundColor: colors.lavender,
        },
        segment: {
            flex: 1,
            minHeight: 48,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            borderRadius: radius.control - 4,
        },
        segmentSelected: { backgroundColor: colors.surface },
        segmentText: { fontSize: 13, fontWeight: '600', color: colors.muted },
        segmentTextSelected: { color: colors.primaryDark },

        accentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
        swatchRing: {
            width: 52,
            height: 52,
            borderRadius: 26,
            borderWidth: 2,
            borderColor: 'transparent',
            alignItems: 'center',
            justifyContent: 'center',
        },
        swatch: {
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
        },
    });
