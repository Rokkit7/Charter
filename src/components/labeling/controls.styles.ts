import { radius } from '@/ui/tokens';
import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        button: {
            minHeight: 50,
            paddingHorizontal: 17,
            paddingVertical: 13,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            flexGrow: 1,
            flexBasis: 0,
        },
        iconButton: {
            minWidth: 44,
            minHeight: 44,
            borderWidth: 1,
            alignItems: 'center',
            justifyContent: 'center',
        },
        iconAction: { alignItems: 'center', gap: 5 },
        iconLabel: { color: colors.ink, fontSize: 10, fontWeight: '600', textAlign: 'center' },
        bare: { backgroundColor: 'transparent', borderWidth: 0 },
        primary: { backgroundColor: colors.primary, borderColor: colors.primary },
        secondary: { backgroundColor: colors.lavender, borderColor: colors.line },
        quiet: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
        green: { backgroundColor: colors.greenLight, borderColor: colors.green + '44' },
        red: { backgroundColor: colors.redLight, borderColor: colors.red + '44' },
        gold: { backgroundColor: colors.goldLight, borderColor: colors.gold + '44' },
        label: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
        disabled: { opacity: 0.35 },
        pressed: { opacity: 0.7, transform: [{ scale: 0.93 }] },
        tooltip: {
            position: 'absolute',
            bottom: '100%',
            marginBottom: 9,
            alignSelf: 'center',
            borderRadius: 7,
            paddingHorizontal: 10,
            paddingVertical: 7,
            backgroundColor: colors.ink,
            minWidth: 80,
        },
        tooltipText: { color: colors.background, fontSize: 11, textAlign: 'center' },
        feedback: {
            padding: 12,
            backgroundColor: colors.lavender,
            borderRadius: radius.field,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
        },
        feedbackText: { flex: 1, color: colors.primaryDark, fontSize: 12, lineHeight: 18 },
        retry: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
        retryText: { fontWeight: '700', color: colors.primary },
    });
