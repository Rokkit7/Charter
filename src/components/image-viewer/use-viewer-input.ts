import type { ComponentRef } from 'react';
import { useMemo, useRef } from 'react';
import { type GestureResponderEvent, PanResponder, type View } from 'react-native';
import type { ViewerGestures, ViewerPoint } from '@/lib/gestures/viewer-gestures';

export function useViewerInput(
    surface: ComponentRef<typeof View> | null,
    controller: ViewerGestures,
) {
    const tracking = useRef({ origin: { x: 0, y: 0 }, active: false, latest: [] as ViewerPoint[] });
    // PanResponder only registers callbacks here; gesture refs are read during touch dispatch.
    /* eslint-disable react-hooks/refs */
    return useMemo(() => {
        const touches = (event: GestureResponderEvent) => {
            const gesture = tracking.current;
            gesture.latest = event.nativeEvent.touches.map((touch) => ({
                id: touch.identifier,
                x: touch.pageX,
                y: touch.pageY,
            }));
            return gesture.latest.map((point) => ({
                ...point,
                x: point.x - gesture.origin.x,
                y: point.y - gesture.origin.y,
            }));
        };
        return PanResponder.create({
            onStartShouldSetPanResponderCapture: () => true,
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: (event) => {
                const gesture = {
                    origin: tracking.current.origin,
                    active: true,
                    latest: [] as ViewerPoint[],
                };
                tracking.current = gesture;
                controller.begin(touches(event));
                surface?.measureInWindow((x, y) => {
                    if (!gesture.active || tracking.current !== gesture) return;
                    gesture.origin = { x, y };
                    // Rebase the latest fingers, not an old grant event, after async measurement.
                    controller.begin(
                        gesture.latest.map((point) => ({
                            ...point,
                            x: point.x - x,
                            y: point.y - y,
                        })),
                    );
                });
            },
            onPanResponderStart: (event) => controller.begin(touches(event)),
            onPanResponderMove: (event) => controller.move(touches(event)),
            onPanResponderEnd: (event) => {
                const remaining = touches(event);
                tracking.current.active = remaining.length > 0;
                controller.end(remaining);
            },
            onPanResponderRelease: () => {
                tracking.current.active = false;
                controller.end();
            },
            onPanResponderTerminate: () => {
                tracking.current.active = false;
                controller.end();
            },
            onPanResponderTerminationRequest: () => false,
        }).panHandlers;
    }, [surface, controller]);
    /* eslint-enable react-hooks/refs */
}
