import { styles } from './labeling-progress.styles';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { copy } from '@/content/en';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/providers/theme-provider';

export function LabelingProgress({
    completed,
    total,
    caption = copy.reviewedCaption,
}: {
    completed: number;
    total: number;
    caption?: string;
}) {
    const { colors } = useTheme();
    const reduced = useReducedMotion();
    const [value] = useState(() => new Animated.Value(completed));
    const [displayed, setDisplayed] = useState(completed);
    useEffect(() => {
        const listener = value.addListener(({ value: next }) => setDisplayed(next));
        return () => value.removeListener(listener);
    }, [value]);
    useEffect(() => {
        const animation = Animated.timing(value, {
            toValue: completed,
            duration: reduced ? 0 : 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        });
        animation.start();
        return () => animation.stop();
    }, [completed, reduced, value]);
    return (
        <View style={styles.host}>
            <View style={styles.row}>
                <Text style={{ color: colors.muted, fontSize: 13, fontVariant: ['tabular-nums'] }}>
                    <Text
                        style={{
                            color: colors.primary,
                            fontSize: 17,
                            fontWeight: '700',
                        }}
                    >
                        {Math.round(displayed)}
                    </Text>{' '}
                    / {total} {caption}
                </Text>
                <Text
                    testID="progress-percent"
                    style={{
                        color: colors.muted,
                        fontSize: 12,
                        fontWeight: '600',
                        fontVariant: ['tabular-nums'],
                    }}
                >
                    {total ? Math.round((displayed / total) * 100) : 0}%
                </Text>
            </View>
            <View
                accessibilityRole="progressbar"
                accessibilityLabel="Labeling progress"
                accessibilityValue={{ min: 0, max: total, now: completed }}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={completed}
                style={[styles.track, { backgroundColor: colors.lavender }]}
            >
                <Animated.View
                    testID="progress-fill"
                    style={[
                        StyleSheet.absoluteFill,
                        {
                            backgroundColor: colors.primary,
                            transformOrigin: 'left center',
                            transform: [
                                {
                                    scaleX: value.interpolate({
                                        inputRange: [0, Math.max(1, total)],
                                        outputRange: [0, 1],
                                        extrapolate: 'clamp',
                                    }),
                                },
                            ],
                        },
                    ]}
                />
            </View>
        </View>
    );
}
