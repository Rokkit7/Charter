import { layout } from '@/ui/tokens';
import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';

export const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        page: {
            flex: 1,
            minHeight: 0,
            backgroundColor: colors.background,
            overflow: 'hidden',
            alignItems: 'center',
        },
        frame: {
            flex: 1,
            minHeight: 0,
            width: '100%',
            maxWidth: layout.contentWidth,
            paddingHorizontal: 24,
            paddingTop: 8,
            paddingBottom: 24,
            gap: 4,
        },
        cardSlot: { flex: 1, minHeight: 0, justifyContent: 'center' },
        saveIndicatorSlot: {
            width: 22,
            height: 22,
            alignItems: 'center',
            justifyContent: 'center',
        },
        topBar: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
        },
        topActions: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
        brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        brandText: { fontSize: 24, fontWeight: '700', color: colors.ink, letterSpacing: -1 },
        status: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            flexShrink: 1,
            backgroundColor: colors.lavender,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 20,
        },
        dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
        statusText: { fontSize: 12, color: colors.primary, fontWeight: '600', flexShrink: 1 },
        actions: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            paddingVertical: 9,
            marginBottom: 5,
        },
        empty: { padding: 23, alignItems: 'center', gap: 15 },
        datasetFeedback: { height: 64, width: '100%', justifyContent: 'center' },
        body: { color: colors.muted, fontSize: 14, lineHeight: 22, textAlign: 'center' },
        completeMark: { fontSize: 45, color: colors.primary },
        completeTitle: { fontSize: 23, fontWeight: '700', color: colors.ink, textAlign: 'center' },
        restore: { alignSelf: 'stretch' },
    });
