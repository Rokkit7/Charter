import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
    layer: {
        ...StyleSheet.absoluteFill,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
    },
    origin: { width: 0, height: 0 },
});
