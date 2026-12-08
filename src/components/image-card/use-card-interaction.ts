import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, useWindowDimensions } from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { swipeChoice, type SwipeChoice, swipeRearmed } from '@/lib/gestures/swipe';
import type { ImageCardProps, CardAction } from './image-card.types';
const play = (animation: Animated.CompositeAnimation) =>
    new Promise<boolean>((resolve) => animation.start(({ finished }) => resolve(finished)));
export function useCardInteraction({
    ref,
    active,
    disabled,
    onDecision,
    onPitfalls,
    onAnimating,
    onQuality,
}: ImageCardProps) {
    const { width, height } = useWindowDimensions();
    const reduced = useReducedMotion();
    const [position] = useState(() => new Animated.ValueXY());
    const [entrance] = useState(() => new Animated.Value(0));
    const [quality] = useState(() => new Animated.Value(0));
    const [sparks] = useState(() => new Animated.Value(1));
    const [ripple] = useState(() => new Animated.Value(1));
    const [tapPoint, setTapPoint] = useState({ x: 0, y: 0 });
    const lastTap = useRef(0);
    const started = useRef(0);
    const lock = useRef(false);
    const threshold = useRef<SwipeChoice | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        if (!active) return;
        const animation = Animated.timing(entrance, {
            toValue: 1,
            duration: reduced ? 0 : 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        });
        animation.start();
        return () => animation.stop();
    }, [active, entrance, reduced]);
    const reset = useCallback(
        () =>
            play(
                Animated.spring(position, {
                    toValue: { x: 0, y: 0 },
                    useNativeDriver: true,
                    friction: 8,
                    tension: 90,
                }),
            ),
        [position],
    );
    const perform = useCallback(
        async (action: CardAction) => {
            if (disabled || !loaded || failed || lock.current) return;
            lock.current = true;
            lastTap.current = 0;
            onAnimating(true);
            try {
                if (action === 'quality') {
                    onQuality();
                    sparks.setValue(0);
                    Animated.timing(sparks, {
                        toValue: 1,
                        duration: reduced ? 0 : 700,
                        useNativeDriver: true,
                    }).start();
                    quality.setValue(0);
                    if (reduced) quality.setValue(1);
                    else
                        await play(
                            Animated.sequence([
                                Animated.spring(quality, {
                                    toValue: 1,
                                    useNativeDriver: true,
                                    friction: 6,
                                    tension: 130,
                                }),
                                Animated.delay(reduced ? 0 : 240),
                            ]),
                        );
                }
                const target =
                    action === 'quality'
                        ? { x: 0, y: -height * 1.2 }
                        : { x: (action === 'chart' ? 1 : -1) * width * 1.5, y: -55 };
                const finished = await play(
                    Animated.timing(position, {
                        toValue: target,
                        duration: reduced ? 0 : 310,
                        easing: Easing.in(Easing.cubic),
                        useNativeDriver: true,
                    }),
                );
                if (!finished) return;
                const saved = await onDecision(action);
                if (!saved) {
                    quality.setValue(0);
                    await reset();
                }
            } finally {
                lock.current = false;
                onAnimating(false);
            }
        },
        [
            disabled,
            loaded,
            failed,
            onAnimating,
            onDecision,
            onQuality,
            quality,
            sparks,
            reduced,
            position,
            width,
            height,
            reset,
        ],
    );
    useImperativeHandle(ref, () => ({ perform }), [perform]);
    // PanResponder registers these handlers; none of them run during render.
    /* eslint-disable react-hooks/refs, react-hooks/purity */
    const pan = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponder: () => loaded && !failed && !disabled && !lock.current,
                onMoveShouldSetPanResponder: (_, g) =>
                    loaded &&
                    !failed &&
                    !disabled &&
                    !lock.current &&
                    (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8),
                onPanResponderGrant: () => {
                    position.stopAnimation();
                    started.current = Date.now();
                    threshold.current = null;
                },
                onPanResponderMove: (_, g) => {
                    if (lock.current) return;
                    position.setValue({ x: g.dx, y: Math.min(g.dy, 55) });
                    const choice = swipeChoice(g.dx, g.dy);
                    if (choice && choice !== threshold.current) {
                        threshold.current = choice;
                        void Haptics.selectionAsync().catch(() => {});
                    } else if (swipeRearmed(g.dx, g.dy)) threshold.current = null;
                },
                onPanResponderRelease: (event, g) => {
                    if (disabled || lock.current) return;
                    const now = Date.now();
                    const choice = swipeChoice(g.dx, g.dy);
                    threshold.current = null;
                    if (choice === 'pitfalls') {
                        lastTap.current = 0;
                        void reset();
                        onPitfalls();
                    } else if (choice) {
                        void perform(choice);
                    } else {
                        void reset();
                        if (
                            Math.abs(g.dx) < 8 &&
                            Math.abs(g.dy) < 8 &&
                            now - started.current < 260
                        ) {
                            setTapPoint({
                                x: event.nativeEvent.locationX,
                                y: event.nativeEvent.locationY,
                            });
                            ripple.stopAnimation();
                            ripple.setValue(0);
                            Animated.timing(ripple, {
                                toValue: 1,
                                duration: reduced ? 0 : 650,
                                easing: Easing.out(Easing.cubic),
                                useNativeDriver: true,
                            }).start();
                            if (now - lastTap.current < 300) {
                                lastTap.current = 0;
                                void perform('quality');
                            } else lastTap.current = now;
                        } else lastTap.current = 0;
                    }
                },
                onPanResponderTerminationRequest: () => !lock.current,
                onPanResponderTerminate: () => {
                    lastTap.current = 0;
                    threshold.current = null;
                    if (!lock.current) void reset();
                },
            }),
        [loaded, failed, disabled, position, reset, onPitfalls, perform, ripple, reduced],
    );
    /* eslint-enable react-hooks/refs, react-hooks/purity */

    return {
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
    };
}

export type CardInteraction = ReturnType<typeof useCardInteraction>;
