import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';

export const createQueueTabStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        host: {
            flexDirection: 'row',
            alignSelf: 'flex-start',
            gap: 2,
            padding: 3,
            marginTop: 6,
            borderRadius: 18,
            backgroundColor: colors.lavender,
        },
        tab: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            minHeight: 32,
            paddingHorizontal: 14,
            borderRadius: 15,
        },
        tabSelected: { backgroundColor: colors.surface },
        label: { fontSize: 13, fontWeight: '600', color: colors.muted },
        labelSelected: { color: colors.primaryDark },
        badge: {
            minWidth: 20,
            height: 20,
            paddingHorizontal: 6,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.gold,
        },
        badgeText: { fontSize: 11, fontWeight: '800', color: colors.surface },
    });
