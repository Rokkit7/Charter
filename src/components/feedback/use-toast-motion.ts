import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, useWindowDimensions } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

/** `lifetime` is how long the toast stays; leave it out to keep the toast until dismissed. */
type MotionOptions = { fromTop?: boolean; lifetime?: number };

export function useToastMotion(
    onDismiss: () => void,
    { fromTop = false, lifetime }: MotionOptions = {},
) {
    // Slides away the way it arrived: down for bottom notices, up for top ones.
    const rise = fromTop ? -1 : 1;
    const { width } = useWindowDimensions();
    const reduced = useReducedMotion();
    const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: 30 * rise }));
    const [opacity] = useState(() => new Animated.Value(0));
    const closing = useRef(false);
    const dismiss = useCallback(
        (direction = 0) => {
            if (closing.current) return;
            closing.current = true;
            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: reduced ? 0 : 170,
                    useNativeDriver: false,
                }),
                Animated.timing(offset, {
                    toValue: { x: direction * width, y: direction ? 0 : 16 * rise },
                    duration: reduced ? 0 : 190,
                    useNativeDriver: false,
                }),
            ]).start(({ finished }) => {
                if (finished) onDismiss();
            });
        },
        [offset, opacity, onDismiss, reduced, rise, width],
    );
    useEffect(() => {
        const animation = Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: reduced ? 0 : 180,
                useNativeDriver: false,
            }),
            Animated.spring(offset, {
                toValue: { x: 0, y: 0 },
                friction: 10,
                tension: 120,
                useNativeDriver: false,
            }),
        ]);
        animation.start();
        const timer = lifetime === undefined ? undefined : setTimeout(() => dismiss(), lifetime);
        return () => {
            clearTimeout(timer);
            animation.stop();
        };
    }, [dismiss, lifetime, offset, opacity, reduced]);
    // PanResponder stores event handlers; dismiss reads its lock only on an interaction.
    /* eslint-disable react-hooks/refs */
    const pan = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponderCapture: (_, g) =>
                    Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
                onMoveShouldSetPanResponder: (_, g) =>
                    Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
                onPanResponderGrant: () => {
                    offset.stopAnimation();
                    opacity.stopAnimation();
                    opacity.setValue(1);
                    offset.setValue({ x: 0, y: 0 });
                },
                onPanResponderMove: (_, g) => offset.setValue({ x: g.dx, y: 0 }),
                onPanResponderRelease: (_, g) => {
                    if (Math.abs(g.dx) > 65 || Math.abs(g.vx) > 0.8) dismiss(g.dx < 0 ? -1 : 1);
                    else
                        Animated.spring(offset, {
                            toValue: { x: 0, y: 0 },
                            friction: 9,
                            useNativeDriver: false,
                        }).start();
                },
                onPanResponderTerminate: () =>
                    Animated.spring(offset, {
                        toValue: { x: 0, y: 0 },
                        useNativeDriver: false,
                    }).start(),
            }),
        [dismiss, offset, opacity],
    );
    /* eslint-enable react-hooks/refs */
    return { offset, opacity, dismiss, pan };
}
