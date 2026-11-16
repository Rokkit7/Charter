import { layout, radius } from '@/ui/tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    page: { flex: 1 },
    scroll: { alignItems: 'center', flexGrow: 1 },
    frame: {
        width: '100%',
        maxWidth: layout.contentWidth,
        padding: 24,
        gap: 13,
        paddingBottom: 100,
    },
    heading: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 15 },
    title: { fontSize: 29, fontWeight: '700' },
    body: { fontSize: 14, lineHeight: 22, marginBottom: 8 },
    label: { fontSize: 13, fontWeight: '600', marginTop: 6 },
    input: {
        borderWidth: 1,
        borderRadius: radius.field,
        paddingHorizontal: 15,
        minHeight: layout.fieldHeight,
        fontSize: 16,
    },
    row: { flexDirection: 'row', marginTop: 8 },
});
