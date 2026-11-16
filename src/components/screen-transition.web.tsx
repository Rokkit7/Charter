import { useFocusEffect } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { useCallback, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/providers/theme-provider';

export function ScreenTransition({ children }: PropsWithChildren) {
    const [progress] = useState(() => new Animated.Value(1));
    const reduced = useReducedMotion();
    const { colors } = useTheme();
    useFocusEffect(
        useCallback(() => {
            progress.setValue(reduced ? 1 : 0);
            const animation = Animated.timing(progress, {
                toValue: 1,
                duration: reduced ? 0 : 180,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: false,
            });
            animation.start();
            return () => animation.stop();
        }, [progress, reduced]),
    );
    return (
        <View
            testID="screen-transition"
            style={{
                flex: 1,
                minHeight: 0,
                backgroundColor: colors.background,
                overflow: 'hidden',
            }}
        >
            <Animated.View
                style={{
                    flex: 1,
                    minHeight: 0,
                    backgroundColor: colors.background,
                    transform: [
                        {
                            translateX: progress.interpolate({
                                inputRange: [0, 1],
                                outputRange: [6, 0],
                                extrapolate: 'clamp',
                            }),
                        },
                    ],
                }}
            >
                {children}
            </Animated.View>
        </View>
    );
}
