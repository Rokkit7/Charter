import { Image } from 'expo-image';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Text, View } from 'react-native';
import type { DisplayImage } from '@/application/display-image';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Button, IconButton } from '../labeling/controls';
import { createStyles } from './image-card.styles';
import type { ImageCardProps } from './image-card.types';
import type { CardInteraction } from './use-card-interaction';
import { useCardPreview } from './use-card-preview';
type CardContentProps = { props: ImageCardProps; interaction: CardInteraction };

export function CardHeader({ props, interaction }: CardContentProps) {
    const { image, disabled, onFullscreen } = props;
    const { loaded, failed } = interaction;
    const styles = useThemedStyles(createStyles);
    return (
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
    );
}
export function CardFooter({ image }: { image: DisplayImage }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.cardFooter}>
            <Text numberOfLines={1} style={styles.filename}>
                {image.title}
            </Text>
            <Text style={styles.sampleTag}>
                {image.id.startsWith('sample-') ? copy.sampleTag : copy.datasetTag}
            </Text>
        </View>
    );
}
function CardImage({ props, interaction }: CardContentProps) {
    const { image, active, onReady, onSkip, onLoadFailure } = props;
    const { loaded, failed, attempt, setLoaded, setFailed, setAttempt } = interaction;
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    // The card is keyed to the workspace and image. A save replaces the snapshot, not its image.
    const [original] = useState(() => image.source);
    const [priority] = useState<'high' | 'low'>(() => (active ? 'high' : 'low'));
    const markFailed = useCallback(() => {
        setFailed(true);
        setLoaded(false);
        onLoadFailure(image.id);
    }, [image.id, onLoadFailure, setFailed, setLoaded]);
    const source = useCardPreview(original, attempt, priority, markFailed);
    useEffect(() => {
        if (active) onReady(loaded ? source : null);
    }, [active, loaded, onReady, source]);
    return (
        <>
            {!failed && source != null && (
                <Image
                    key={attempt}
                    source={source}
                    style={styles.image}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    loading="eager"
                    priority={priority}
                    accessibilityLabel={active ? copy.unlabeledImage(image.title) : undefined}
                    draggable={false}
                    onLoad={() => setLoaded(true)}
                    onError={markFailed}
                />
            )}
            {active && !loaded && !failed && (
                <View style={styles.loading}>
                    <ActivityIndicator color={colors.primary} />
                    <Text style={styles.muted}>{copy.loadingImage}</Text>
                </View>
            )}
            {active && failed && (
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
        </>
    );
}
function TapRipple({ interaction }: { interaction: CardInteraction }) {
    const { tapPoint, ripple } = interaction;
    const styles = useThemedStyles(createStyles);
    return (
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
    );
}
export function CardSurface({ props, interaction }: CardContentProps) {
    const styles = useThemedStyles(createStyles);
    return (
        <View {...interaction.pan.panHandlers} style={styles.imageArea}>
            <CardImage props={props} interaction={interaction} />
            {props.active && <TapRipple interaction={interaction} />}
        </View>
    );
}
