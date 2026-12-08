import { Animated, Text, View } from 'react-native';
import { swipeFeedback } from './image-card.config';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Icon } from '../icon';
import { SparkBurst } from '../labeling/spark-burst';
import { createStyles } from './image-card.styles';
import type { CardInteraction } from './use-card-interaction';

function SwipeFeedback({
    direction,
    interaction,
}: {
    direction: keyof typeof swipeFeedback;
    interaction: CardInteraction;
}) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const config = swipeFeedback[direction];
    const axis = interaction.position[config.axis];
    return (
        <>
            <Animated.View
                testID={`${direction}-tint`}
                pointerEvents="none"
                aria-hidden
                style={[
                    styles.tint,
                    {
                        backgroundColor: colors[config.color],
                        opacity: axis.interpolate({
                            inputRange: [...config.tintRange],
                            outputRange: [...config.tintOpacity],
                            extrapolate: 'clamp',
                        }),
                    },
                ]}
            />
            <Animated.View
                testID={`${direction}-swipe-icon`}
                pointerEvents="none"
                aria-hidden
                style={[
                    styles.swipeIcon,
                    styles[config.placement],
                    {
                        backgroundColor: colors[config.fill],
                        opacity: axis.interpolate({
                            inputRange: [...config.iconRange],
                            outputRange: [...config.iconOpacity],
                            extrapolate: 'clamp',
                        }),
                    },
                ]}
            >
                <Icon name={config.icon} color={colors[config.color]} size={config.size} />
            </Animated.View>
        </>
    );
}
function QualityFeedback({ interaction }: { interaction: CardInteraction }) {
    const { quality, sparks } = interaction;
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    return (
        <Animated.View
            testID="quality-animation"
            pointerEvents="none"
            aria-hidden
            style={[styles.quality, { opacity: quality }]}
        >
            <Animated.View
                style={[
                    styles.qualityContent,
                    {
                        transform: [
                            {
                                scale: quality.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.3, 1],
                                }),
                            },
                            {
                                rotate: quality.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: ['-24deg', '0deg'],
                                }),
                            },
                        ],
                    },
                ]}
            >
                <View testID="quality-star" collapsable={false} style={styles.qualityStar}>
                    <Icon name="star" color={colors.gold} size={86} filled />
                    <SparkBurst progress={sparks} color={colors.gold} large />
                </View>
                <Text style={styles.qualityText}>{copy.highQuality}</Text>
            </Animated.View>
        </Animated.View>
    );
}
export function CardOverlays({ interaction }: { interaction: CardInteraction }) {
    return (
        <>
            <SwipeFeedback direction="chart" interaction={interaction} />
            <SwipeFeedback direction="no-chart" interaction={interaction} />
            <SwipeFeedback direction="pitfall" interaction={interaction} />
            <QualityFeedback interaction={interaction} />
        </>
    );
}
