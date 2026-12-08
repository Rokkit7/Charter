import { StyleSheet } from 'react-native';
export const styles = StyleSheet.create({
    host: { position: 'absolute', left: 16, right: 16, zIndex: 1000, alignItems: 'center' },
    toast: {
        width: '100%',
        maxWidth: 480,
        borderRadius: 16,
        paddingLeft: 18,
        paddingVertical: 7,
        paddingRight: 5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        touchAction: 'pan-y',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 5 },
        elevation: 12,
    },
    message: { flex: 1, fontSize: 13, lineHeight: 19 },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
