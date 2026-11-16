import { copy } from '@/content/en';
import { Image } from 'expo-image';
import { ActivityIndicator, Animated, Text, View } from 'react-native';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { SWIPE_HORIZONTAL, SWIPE_UP } from '@/lib/swipe';
import { Button, IconButton } from './controls';
import { Icon } from './icon';
import { SparkBurst } from './spark-burst';
import { createStyles } from './image-card.styles';
import { useCardInteraction } from './use-card-interaction';
import type { ImageCardProps } from './image-card.types';
export type { CardAction, ImageCardHandle } from './image-card.types';
export function ImageCard(props: ImageCardProps) {
    const { image, disabled, onFullscreen, onReady, onSkip } = props;
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const {
        width,
        position,
        entrance,
        quality,
        sparks,
        ripple,
        tapPoint,
        loaded,
        failed,
        attempt,
        setFailed,
        setAttempt,
        setLoaded,
        pan,
    } = useCardInteraction(props);
    return (
        <View style={styles.deck}>
            <View style={[styles.back, { transform: [{ rotate: '-3deg' }] }]} />
            <View style={[styles.back, { transform: [{ rotate: '2deg' }] }]} />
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
                <View style={styles.cardHeader}>
                    <Text numberOfLines={1} style={styles.micro}>
                        {copy.imagePrefix}
                        {image.id.startsWith('sample-')
                            ? image.id.replace('sample-', '')
                            : image.id.slice(0, 8)}
                    </Text>
                    <IconButton
                        label={copy.openImageFullscreen}
                        icon="expand"
                        size={44}
                        disabled={!loaded || failed || disabled}
                        onPress={onFullscreen}
                    />
                </View>
                <View {...pan.panHandlers} style={styles.imageArea}>
                    {!failed && (
                        <Image
                            key={attempt}
                            source={image.source}
                            style={styles.image}
                            contentFit="contain"
                            cachePolicy="memory-disk"
                            accessibilityLabel={`Unlabeled image: ${image.title}`}
                            draggable={false}
                            onLoad={() => {
                                setLoaded(true);
                                onReady(true);
                            }}
                            onError={() => {
                                setFailed(true);
                                setLoaded(false);
                                onReady(false);
                            }}
                        />
                    )}
                    {!loaded && !failed && (
                        <View style={styles.loading}>
                            <ActivityIndicator color={colors.primary} />
                            <Text style={styles.muted}>{copy.loadingImage}</Text>
                        </View>
                    )}
                    {failed && (
                        <View style={styles.loading}>
                            <Text style={styles.errorTitle}>{copy.imageUnavailable}</Text>
                            <Text style={styles.muted}>{copy.imageFailureHint}</Text>
                            <View style={styles.errorActions}>
                                <Button
                                    onPress={() => {
                                        setFailed(false);
                                        setAttempt((a) => a + 1);
                                    }}
                                >
                                    {copy.retryImage}
                                </Button>
                                <Button tone="quiet" onPress={onSkip}>
                                    {copy.skip}
                                </Button>
                            </View>
                        </View>
                    )}
                    <Animated.View
                        testID="tap-ripple"
                        pointerEvents="none"
                        aria-hidden
                        style={[
                            styles.ripple,
                            {
                                left: tapPoint.x - 90,
                                top: tapPoint.y - 90,
                                opacity: ripple.interpolate({
                                    inputRange: [0, 0.15, 1],
                                    outputRange: [0.3, 0.22, 0],
                                }),
                                transform: [
                                    {
                                        scale: ripple.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0.03, 3.5],
                                        }),
                                    },
                                ],
                            },
                        ]}
                    />
                </View>
                <View style={styles.cardFooter}>
                    <Text numberOfLines={1} style={styles.filename}>
                        {image.title}
                    </Text>
                    <Text style={styles.sampleTag}>
                        {image.id.startsWith('sample-') ? 'SAMPLE' : 'DATASET'}
                    </Text>
                </View>
                <Animated.View
                    testID="chart-tint"
                    pointerEvents="none"
                    aria-hidden
                    style={[
                        styles.tint,
                        {
                            backgroundColor: colors.green,
                            opacity: position.x.interpolate({
                                inputRange: [0, 140],
                                outputRange: [0, 0.3],
                                extrapolate: 'clamp',
                            }),
                        },
                    ]}
                />
                <Animated.View
                    testID="no-chart-tint"
                    pointerEvents="none"
                    aria-hidden
                    style={[
                        styles.tint,
                        {
                            backgroundColor: colors.red,
                            opacity: position.x.interpolate({
                                inputRange: [-140, 0],
                                outputRange: [0.3, 0],
                                extrapolate: 'clamp',
                            }),
                        },
                    ]}
                />
                <Animated.View
                    testID="pitfall-tint"
                    pointerEvents="none"
                    aria-hidden
                    style={[
                        styles.tint,
                        {
                            backgroundColor: colors.primary,
                            opacity: position.y.interpolate({
                                inputRange: [-120, 0],
                                outputRange: [0.25, 0],
                                extrapolate: 'clamp',
                            }),
                        },
                    ]}
                />
                <Animated.View
                    testID="chart-swipe-icon"
                    pointerEvents="none"
                    aria-hidden
                    style={[
                        styles.swipeIcon,
                        styles.leftIcon,
                        {
                            backgroundColor: colors.greenLight,
                            opacity: position.x.interpolate({
                                inputRange: [18, SWIPE_HORIZONTAL],
                                outputRange: [0, 1],
                                extrapolate: 'clamp',
                            }),
                        },
                    ]}
                >
                    <Icon name="check" color={colors.green} size={36} />
                </Animated.View>
                <Animated.View
                    testID="no-chart-swipe-icon"
                    pointerEvents="none"
                    aria-hidden
                    style={[
                        styles.swipeIcon,
                        styles.rightIcon,
                        {
                            backgroundColor: colors.redLight,
                            opacity: position.x.interpolate({
                                inputRange: [-SWIPE_HORIZONTAL, -18],
                                outputRange: [1, 0],
                                extrapolate: 'clamp',
                            }),
                        },
                    ]}
                >
                    <Icon name="close" color={colors.red} size={36} />
                </Animated.View>
                <Animated.View
                    testID="pitfall-swipe-icon"
                    pointerEvents="none"
                    aria-hidden
                    style={[
                        styles.swipeIcon,
                        styles.upIcon,
                        {
                            backgroundColor: colors.lavender,
                            opacity: position.y.interpolate({
                                inputRange: [-SWIPE_UP, -15],
                                outputRange: [1, 0],
                                extrapolate: 'clamp',
                            }),
                        },
                    ]}
                >
                    <Icon name="pitfalls" color={colors.primary} size={32} />
                </Animated.View>
                <Animated.View
                    testID="quality-animation"
                    pointerEvents="none"
                    aria-hidden
                    style={[styles.quality, { opacity: quality }]}
                >
                    <Animated.View
                        style={{
                            alignItems: 'center',
                            gap: 14,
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
                        }}
                    >
                        <View
                            testID="quality-star"
                            collapsable={false}
                            style={{
                                width: 86,
                                height: 86,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Icon name="star" color={colors.gold} size={86} filled />
                            <SparkBurst progress={sparks} color={colors.gold} large />
                        </View>
                        <Text style={styles.qualityText}>{copy.highQuality}</Text>
                    </Animated.View>
                </Animated.View>
            </Animated.View>
        </View>
    );
}
