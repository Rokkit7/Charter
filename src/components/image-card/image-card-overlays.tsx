import { useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { stampHandoverDistance, swipeFeedback, swipeStampLabels } from './image-card.config';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Icon } from '../icon';
import { SparkBurst } from '../labeling/spark-burst';
import { createStyles } from './image-card.styles';
import type { CardInteraction } from './use-card-interaction';

/** |value| as an Animated node, so stamps can compare how far each axis has been dragged. */
const magnitude = (value: Animated.Value) =>
    value.interpolate({ inputRange: [-1, 0, 1], outputRange: [1, 0, 1] });

/** 1 while the drag is mostly horizontal, 0 while it is mostly vertical, blending in between. */
function horizontalShare({ x, y }: CardInteraction['position']) {
    return Animated.subtract(magnitude(x), magnitude(y)).interpolate({
        inputRange: [-stampHandoverDistance, stampHandoverDistance],
        outputRange: [0, 1],
        extrapolate: 'clamp',
    });
}

function SwipeFeedback({
    direction,
    interaction,
    share,
}: {
    direction: keyof typeof swipeFeedback;
    interaction: CardInteraction;
    share: Animated.AnimatedInterpolation<number>;
}) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const config = swipeFeedback[direction];
    const axis = interaction.position[config.axis];
    // Only the stamp for the dominant axis may show, so a diagonal drag never shows two at once.
    const weight = config.axis === 'x' ? share : Animated.subtract(1, share);
    const faded = (range: readonly number[], opacity: readonly number[]) =>
        Animated.multiply(
            axis.interpolate({
                inputRange: [...range],
                outputRange: [...opacity],
                extrapolate: 'clamp',
            }),
            weight,
        );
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
                        opacity: faded(config.tintRange, config.tintOpacity),
                    },
                ]}
            />
            <Animated.View
                testID={`${direction}-swipe-icon`}
                pointerEvents="none"
                aria-hidden
                style={[
                    styles.stamp,
                    styles[config.placement],
                    {
                        borderColor: colors[config.color],
                        opacity: faded(config.stampRange, config.stampOpacity),
                    },
                ]}
            >
                <Text style={[styles.stampText, { color: colors[config.color] }]}>
                    {copy[swipeStampLabels[direction]]}
                </Text>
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
    const [share] = useState(() => horizontalShare(interaction.position));
    return (
        <>
            <SwipeFeedback direction="chart" interaction={interaction} share={share} />
            <SwipeFeedback direction="no-chart" interaction={interaction} share={share} />
            <SwipeFeedback direction="pitfall" interaction={interaction} share={share} />
            <QualityFeedback interaction={interaction} />
        </>
    );
}
