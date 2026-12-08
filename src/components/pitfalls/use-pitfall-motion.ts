import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

export function usePitfallMotion(blocked: boolean, onClose: () => void) {
    const { height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const reduced = useReducedMotion();
    const usable = height - insets.top;
    const previewMinimum = Math.min(140, usable * 0.24);
    const expanded = usable - previewMinimum;
    const collapsed = Math.min(expanded, usable * 0.6);
    const [panelHeight] = useState(() => new Animated.Value(collapsed));
    const [slide] = useState(() => new Animated.Value(height));
    const [backdrop] = useState(() => new Animated.Value(0));
    const [isExpanded, setExpanded] = useState(false);
    const dragStart = useRef(collapsed);
    const closing = useRef(false);
    useEffect(() => {
        const animation = Animated.parallel([
            Animated.timing(backdrop, {
                toValue: 1,
                duration: reduced ? 0 : 240,
                useNativeDriver: false,
            }),
            reduced
                ? Animated.timing(slide, { toValue: 0, duration: 0, useNativeDriver: false })
                : Animated.spring(slide, {
                      toValue: 0,
                      friction: 10,
                      tension: 85,
                      useNativeDriver: false,
                  }),
        ]);
        animation.start();
        return () => animation.stop();
    }, [backdrop, slide, reduced]);
    const close = useCallback(() => {
        if (blocked || closing.current) return;
        closing.current = true;
        Animated.parallel([
            Animated.timing(backdrop, {
                toValue: 0,
                duration: reduced ? 0 : 210,
                useNativeDriver: false,
            }),
            Animated.timing(slide, {
                toValue: height,
                duration: reduced ? 0 : 230,
                useNativeDriver: false,
            }),
        ]).start(({ finished }) => {
            if (finished) onClose();
        });
    }, [blocked, backdrop, height, onClose, reduced, slide]);
    const snap = useCallback(
        (expand: boolean) => {
            setExpanded(expand);
            const toValue = expand ? expanded : collapsed;
            const animation = reduced
                ? Animated.timing(panelHeight, { toValue, duration: 0, useNativeDriver: false })
                : Animated.spring(panelHeight, {
                      toValue,
                      friction: 11,
                      tension: 100,
                      useNativeDriver: false,
                  });
            animation.start();
        },
        [panelHeight, expanded, collapsed, reduced],
    );
    // PanResponder registers event callbacks; gesture refs are only read during a drag.
    /* eslint-disable react-hooks/refs */
    const pan = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponder: () => !blocked && !closing.current,
                onMoveShouldSetPanResponderCapture: (_, g) =>
                    !blocked && !closing.current && Math.abs(g.dy) > 6,
                onMoveShouldSetPanResponder: (_, g) =>
                    !blocked && !closing.current && Math.abs(g.dy) > 6,
                onPanResponderGrant: () => {
                    panelHeight.stopAnimation((value) => {
                        dragStart.current = value;
                    });
                },
                onPanResponderMove: (_, g) =>
                    panelHeight.setValue(
                        Math.min(expanded, Math.max(260, dragStart.current - g.dy)),
                    ),
                onPanResponderRelease: (_, g) => {
                    if (Math.abs(g.dy) < 6) snap(!isExpanded);
                    else if (!isExpanded && (g.dy > 100 || g.vy > 1.1)) close();
                    else if (isExpanded && g.dy > 55) snap(false);
                    else snap(g.dy < -45 || (isExpanded && g.dy < 45));
                },
                onPanResponderTerminate: () => snap(isExpanded),
            }),
        [blocked, panelHeight, expanded, isExpanded, close, snap],
    );
    /* eslint-enable react-hooks/refs */
    return { insets, previewMinimum, expanded, panelHeight, slide, backdrop, pan, snap, close };
}
export type PitfallMotion = ReturnType<typeof usePitfallMotion>;
