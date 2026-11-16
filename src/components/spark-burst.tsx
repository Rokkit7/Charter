import { styles } from './spark-burst.styles';
import { Animated, View } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const sparks = Array.from({ length: 12 }, (_, index) => ({
    angle: (index * Math.PI) / 6 - Math.PI / 2,
    distance: 42 + (index % 3) * 15,
    size: index % 3 === 0 ? 6 : 4,
}));

export function SparkBurst({
    progress,
    color,
    large = false,
}: {
    progress: Animated.Value;
    color: string;
    large?: boolean;
}) {
    const reduced = useReducedMotion();
    if (reduced) return null;
    return (
        <View testID="spark-burst" pointerEvents="none" aria-hidden style={styles.layer}>
            <View style={styles.origin}>
                {sparks.map((spark, index) => (
                    <Animated.View
                        key={index}
                        style={{
                            position: 'absolute',
                            left: -spark.size / 2,
                            top: (-spark.size * (index % 2 ? 1 : 2)) / 2,
                            width: spark.size,
                            height: spark.size * (index % 2 ? 1 : 2),
                            borderRadius: spark.size,
                            backgroundColor: color,
                            opacity: progress.interpolate({
                                inputRange: [0, 0.12, 0.65, 1],
                                outputRange: [0, 1, 1, 0],
                            }),
                            transform: [
                                {
                                    translateX: progress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [
                                            0,
                                            Math.cos(spark.angle) *
                                                spark.distance *
                                                (large ? 1.5 : 1),
                                        ],
                                    }),
                                },
                                {
                                    translateY: progress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [
                                            0,
                                            Math.sin(spark.angle) *
                                                spark.distance *
                                                (large ? 1.5 : 1) +
                                                12,
                                        ],
                                    }),
                                },
                                { rotate: `${index * 30}deg` },
                                {
                                    scale: progress.interpolate({
                                        inputRange: [0, 0.2, 1],
                                        outputRange: [0.4, 1.2, 0.1],
                                    }),
                                },
                            ],
                        }}
                    />
                ))}
            </View>
        </View>
    );
}
