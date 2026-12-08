import { useEffect, useMemo, useState } from 'react';
import { Animated } from 'react-native';
import { ViewerGestures } from '@/lib/gestures/viewer-gestures';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
export function useViewerMotion() {
    const reduced = useReducedMotion();
    const [viewport, setViewport] = useState({ width: 1, height: 1 });
    const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
    const [motion] = useState(() => ({
        scale: new Animated.Value(1),
        x: new Animated.Value(0),
        y: new Animated.Value(0),
        rotation: new Animated.Value(0),
    }));
    const controller = useMemo(
        () =>
            new ViewerGestures(
                (value) => {
                    motion.scale.setValue(value.scale);
                    motion.x.setValue(value.x);
                    motion.y.setValue(value.y);
                    motion.rotation.setValue(value.rotation);
                },
                (target) => {
                    const animation = (key: keyof typeof motion) =>
                        reduced
                            ? Animated.timing(motion[key], {
                                  toValue: target[key],
                                  duration: 0,
                                  useNativeDriver: false,
                              })
                            : Animated.spring(motion[key], {
                                  toValue: target[key],
                                  tension: 230,
                                  friction: 26,
                                  overshootClamping: true,
                                  useNativeDriver: false,
                              });
                    Animated.parallel([
                        animation('scale'),
                        animation('x'),
                        animation('y'),
                        animation('rotation'),
                    ]).start();
                },
                () => {
                    motion.scale.stopAnimation();
                    motion.x.stopAnimation();
                    motion.y.stopAnimation();
                    motion.rotation.stopAnimation();
                },
            ),
        [motion, reduced],
    );
    useEffect(() => {
        const keys = ['scale', 'x', 'y', 'rotation'] as const;
        const listeners = keys.map((key) =>
            motion[key].addListener(({ value }) =>
                controller.sync({
                    ...controller.value,
                    [key]: value,
                }),
            ),
        );
        return () =>
            keys.forEach((key, index) => {
                motion[key].stopAnimation();
                motion[key].removeListener(listeners[index]);
            });
    }, [controller, motion]);
    useEffect(() => {
        controller.setViewport(viewport.width, viewport.height);
    }, [controller, viewport]);
    useEffect(() => {
        controller.setImage(imageSize.width, imageSize.height);
    }, [controller, imageSize]);
    return { motion, controller, setViewport, setImageSize };
}
