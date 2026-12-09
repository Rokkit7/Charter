import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ThemeColors } from '@/constants/palette';
import { groupedCorners } from '@/ui/grouped-corners';
import { useThemedStyles } from '@/ui/use-themed-styles';

const createStyles = (colors: ThemeColors) =>
    StyleSheet.create({
        card: {
            backgroundColor: colors.surface,
            overflow: 'hidden',
        },
    });

/** One card of a stacked group: `index` of `count` decides which corners are tight or round. */
export function GroupedCard({
    index,
    count,
    children,
}: PropsWithChildren<{ index: number; count: number }>) {
    const styles = useThemedStyles(createStyles);
    return <View style={[styles.card, groupedCorners(index, count)]}>{children}</View>;
}
