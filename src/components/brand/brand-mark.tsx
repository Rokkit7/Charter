import { StyleSheet, View } from 'react-native';
import { useThemedStyles } from '@/ui/use-themed-styles';
import type { ThemeColors } from '@/constants/palette';

const barHeights = [10, 19, 14, 25] as const;

/** The four-bar logo shown next to the app name on the main and sign-in pages. */
export function BrandMark() {
    const styles = useThemedStyles(createStyles);
    return (
        <View aria-hidden style={styles.logo}>
            {barHeights.map((height, index) => (
                <View key={index} style={[styles.bar, { height }]} />
            ))}
        </View>
    );
}

const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        logo: {
            width: 27,
            height: 28,
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 3,
            paddingBottom: 2,
        },
        bar: { width: 4, borderRadius: 2, backgroundColor: colors.primary },
    });
