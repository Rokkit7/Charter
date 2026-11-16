import { Animated, View } from 'react-native';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './image-card.styles';
import { useCardInteraction } from './use-card-interaction';
import { CardHeader, CardFooter, CardSurface } from './image-card-content';
import { CardOverlays } from './image-card-overlays';
import type { ImageCardProps } from './image-card.types';
export type { CardAction, ImageCardHandle } from './image-card.types';

export function ImageCard(props: ImageCardProps) {
    const styles = useThemedStyles(createStyles);
    const interaction = useCardInteraction(props);
    const { width, position, entrance } = interaction;
    return (
        <View style={styles.deck}>
            <View style={[styles.back, styles.backLeft]} />
            <View style={[styles.back, styles.backRight]} />
            <Animated.View
                testID="image-card"
                style={[
                    styles.card,
                    {
                        opacity: entrance,
                        transform: [
                            { translateX: position.x },
                            {
                                translateY: Animated.add(
                                    position.y,
                                    entrance.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [24, 0],
                                    }),
                                ),
                            },
                            {
                                scale: entrance.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.96, 1],
                                }),
                            },
                            {
                                rotate: position.x.interpolate({
                                    inputRange: [-width, 0, width],
                                    outputRange: ['-24deg', '0deg', '24deg'],
                                }),
                            },
                        ],
                    },
                ]}
            >
                <CardHeader props={props} interaction={interaction} />
                <CardSurface props={props} interaction={interaction} />
                <CardFooter image={props.image} />
                <CardOverlays interaction={interaction} />
            </Animated.View>
        </View>
    );
}
