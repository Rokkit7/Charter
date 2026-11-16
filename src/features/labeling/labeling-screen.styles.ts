import { layout } from '@/ui/tokens';
import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/palette';

export const brandBarHeights = [10, 19, 14, 25] as const;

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
            paddingTop: 14,
            paddingBottom: 82,
            gap: 4,
        },
        cardSlot: { flex: 1, minHeight: 0, justifyContent: 'center' },
        logoBar: { width: 4, borderRadius: 2, backgroundColor: colors.primary },
        saveIndicatorSlot: {
            width: 22,
            height: 22,
            alignItems: 'center',
            justifyContent: 'center',
        },
        brandRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 17,
        },
        brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
        logo: {
            width: 27,
            height: 28,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 3,
            paddingBottom: 2,
        },
        brandText: { fontSize: 22, fontWeight: '700', color: colors.ink, letterSpacing: -1 },
        demoPill: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            backgroundColor: colors.lavender,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 20,
        },
        dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary },
        demoText: { fontSize: 9, letterSpacing: 1, color: colors.primary, fontWeight: '700' },
        headingRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 5,
            marginBottom: 13,
        },
        heading: { fontSize: 29, fontWeight: '700', letterSpacing: -1, color: colors.ink },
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
        bufferImage: { width: 1, height: 1 },
        body: { color: colors.muted, fontSize: 14, lineHeight: 22, textAlign: 'center' },
        completeMark: { fontSize: 45, color: colors.primary },
        completeTitle: { fontSize: 23, fontWeight: '700', color: colors.ink, textAlign: 'center' },
        restore: { alignSelf: 'stretch' },
        preload: {
            position: 'absolute',
            width: 1,
            height: 1,
            opacity: 0,
            overflow: 'hidden',
            bottom: 0,
        },
    });
