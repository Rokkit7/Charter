import type { ThemeColors } from '@/constants/palette';
import { radius, spacing } from '@/ui/tokens';
import { StyleSheet } from 'react-native';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        section: { gap: spacing.lg },
        sectionTitle: { fontSize: 19, fontWeight: '700', color: colors.ink },
        identity: { fontSize: 17, fontWeight: '700', color: colors.ink },
        note: { fontSize: 13, lineHeight: 21, color: colors.muted },
        error: { fontSize: 13, lineHeight: 21, color: colors.red },
        row: { flexDirection: 'row', gap: 10 },
        toolbar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
        directory: { gap: spacing.md },

        avatar: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
        avatarText: { color: colors.onPrimary, fontWeight: '700' },
        badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
        badge: {
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 12,
            backgroundColor: colors.lavender,
        },
        badgeText: { fontSize: 12, fontWeight: '600', color: colors.primaryDark },
        badgeActive: { backgroundColor: colors.greenLight },
        badgeActiveText: { color: colors.green },
        badgeRevoked: { backgroundColor: colors.redLight },
        badgeRevokedText: { color: colors.red },

        profile: { gap: spacing.lg, padding: spacing.lg },
        profileHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
        profileText: { flex: 1, gap: 8 },
        profileDataset: { gap: spacing.sm },

        actionDisabled: { opacity: 0.4 },
        actionPressed: { backgroundColor: colors.lavender, opacity: 0.8 },

        member: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.lg,
        },
        memberRevoked: { opacity: 0.7 },
        memberText: { flex: 1, gap: 6 },
        memberEmail: { fontSize: 15, fontWeight: '600', color: colors.ink },
        revoke: {
            minHeight: 44,
            justifyContent: 'center',
            paddingHorizontal: spacing.md,
            borderRadius: radius.control,
            backgroundColor: colors.redLight,
        },
        revokeText: { fontSize: 13, fontWeight: '700', color: colors.red },
    });
