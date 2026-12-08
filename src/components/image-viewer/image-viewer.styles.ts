import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    page: { flex: 1 },
    header: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
    name: { flex: 1, fontSize: 14, fontWeight: '600', textAlign: 'center' },
    viewport: { flex: 1, overflow: 'hidden', touchAction: 'none', userSelect: 'none' },
    image: { width: '100%', height: '100%' },
    hint: { textAlign: 'center', fontSize: 11, padding: 17 },
    error: { textAlign: 'center', padding: 12, fontSize: 13 },
});
