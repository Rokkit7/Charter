import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    PanResponder,
    useWindowDimensions,
    type GestureResponderEvent,
} from 'react-native';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { swipeChoice, type SwipeChoice, swipeRearmed } from '@/lib/gestures/swipe';
import type { ImageCardProps, CardAction } from './image-card.types';
const play = (animation: Animated.CompositeAnimation) =>
    new Promise<boolean>((resolve) => animation.start(({ finished }) => resolve(finished)));

const DRAG_START_DISTANCE = 8;
const TAP_MAX_DURATION_MS = 260;
const DOUBLE_TAP_WINDOW_MS = 300;
const MAX_PULL_DOWN = 55;

type Gesture = { dx: number; dy: number };

const isDrag = ({ dx, dy }: Gesture) =>
    Math.abs(dx) > DRAG_START_DISTANCE || Math.abs(dy) > DRAG_START_DISTANCE;

const isTap = ({ dx, dy }: Gesture, pressedAt: number, releasedAt: number) =>
    Math.abs(dx) < DRAG_START_DISTANCE &&
    Math.abs(dy) < DRAG_START_DISTANCE &&
    releasedAt - pressedAt < TAP_MAX_DURATION_MS;

/** Where the card flies to when a decision is made. */
const exitTarget = (action: CardAction, width: number, height: number) =>
    action === 'quality'
        ? { x: 0, y: -height * 1.2 }
        : { x: (action === 'chart' ? 1 : -1) * width * 1.5, y: -MAX_PULL_DOWN };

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

    /** The spark burst and the bouncing quality badge shown for a "High Quality" decision. */
    const celebrateQuality = useCallback(async () => {
        sparks.setValue(0);
        Animated.timing(sparks, {
            toValue: 1,
            duration: reduced ? 0 : 700,
            useNativeDriver: true,
        }).start();
        quality.setValue(0);
        if (reduced) {
            quality.setValue(1);
            return;
        }
        await play(
            Animated.sequence([
                Animated.spring(quality, {
                    toValue: 1,
                    useNativeDriver: true,
                    friction: 6,
                    tension: 130,
                }),
                Animated.delay(240),
            ]),
        );
    }, [quality, sparks, reduced]);

    const flyOff = useCallback(
        (action: CardAction) =>
            play(
                Animated.timing(position, {
                    toValue: exitTarget(action, width, height),
                    duration: reduced ? 0 : 310,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver: true,
                }),
            ),
        [position, reduced, width, height],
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
                    await celebrateQuality();
                }
                if (!(await flyOff(action))) return;
                // A decision that could not be saved brings the card back.
                if (!(await onDecision(action))) {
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
            celebrateQuality,
            flyOff,
            quality,
            reset,
        ],
    );
    useImperativeHandle(ref, () => ({ perform }), [perform]);

    const showTapRipple = useCallback(
        (x: number, y: number) => {
            setTapPoint({ x, y });
            ripple.stopAnimation();
            ripple.setValue(0);
            Animated.timing(ripple, {
                toValue: 1,
                duration: reduced ? 0 : 650,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }).start();
        },
        [ripple, reduced],
    );

    // PanResponder registers these handlers; none of them run during render.
    /* eslint-disable react-hooks/refs, react-hooks/purity */
    const pan = useMemo(() => {
        const canInteract = () => loaded && !failed && !disabled && !lock.current;

        /** Gives a haptic tick each time the drag crosses a decision threshold. */
        const signalThreshold = (gesture: Gesture) => {
            const choice = swipeChoice(gesture.dx, gesture.dy);
            if (choice && choice !== threshold.current) {
                threshold.current = choice;
                void Haptics.selectionAsync().catch(() => {});
            } else if (swipeRearmed(gesture.dx, gesture.dy)) threshold.current = null;
        };

        /** A second quick tap counts as "High Quality". */
        const registerTap = (releasedAt: number) => {
            if (releasedAt - lastTap.current < DOUBLE_TAP_WINDOW_MS) {
                lastTap.current = 0;
                void perform('quality');
            } else lastTap.current = releasedAt;
        };

        const release = (event: GestureResponderEvent, gesture: Gesture) => {
            if (disabled || lock.current) return;
            const releasedAt = Date.now();
            const choice = swipeChoice(gesture.dx, gesture.dy);
            threshold.current = null;
            if (choice === 'pitfalls') {
                lastTap.current = 0;
                void reset();
                onPitfalls();
            } else if (choice) {
                void perform(choice);
            } else {
                void reset();
                if (!isTap(gesture, started.current, releasedAt)) {
                    lastTap.current = 0;
                    return;
                }
                showTapRipple(event.nativeEvent.locationX, event.nativeEvent.locationY);
                registerTap(releasedAt);
            }
        };

        return PanResponder.create({
            onStartShouldSetPanResponder: canInteract,
            onMoveShouldSetPanResponder: (_, gesture) => canInteract() && isDrag(gesture),
            onPanResponderGrant: () => {
                position.stopAnimation();
                started.current = Date.now();
                threshold.current = null;
            },
            onPanResponderMove: (_, gesture) => {
                if (lock.current) return;
                position.setValue({ x: gesture.dx, y: Math.min(gesture.dy, MAX_PULL_DOWN) });
                signalThreshold(gesture);
            },
            onPanResponderRelease: release,
            onPanResponderTerminationRequest: () => !lock.current,
            onPanResponderTerminate: () => {
                lastTap.current = 0;
                threshold.current = null;
                if (!lock.current) void reset();
            },
        });
    }, [loaded, failed, disabled, position, reset, onPitfalls, perform, showTapRipple]);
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
