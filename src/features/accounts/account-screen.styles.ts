import { layout, radius } from '@/ui/tokens';
import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    scroll: { alignItems: 'center' },
    frame: {
        width: '100%',
        maxWidth: layout.contentWidth,
        padding: 24,
        paddingBottom: 100,
        gap: 30,
    },
    heading: { flexDirection: 'row', gap: 14, alignItems: 'center' },
    title: { fontSize: 29, fontWeight: '700' },
    section: { gap: 13 },
    sectionTitle: { fontSize: 19, fontWeight: '700' },
    identity: { fontSize: 17, fontWeight: '600' },
    note: { fontSize: 13, lineHeight: 21 },
    input: {
        borderWidth: 1,
        borderRadius: radius.field,
        paddingHorizontal: 15,
        minHeight: layout.fieldHeight,
        fontSize: 16,
    },
    row: { flexDirection: 'row', gap: 10 },
    person: { borderBottomWidth: 1, paddingBottom: 20, gap: 10 },
});
