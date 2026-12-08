import { useEffect } from 'react';
import type { ViewerGestures, ViewerPoint } from '@/lib/gestures/viewer-gestures';

export function useViewerInput(surface: unknown, controller: ViewerGestures) {
    useEffect(() => {
        const element = surface;
        if (!(element instanceof HTMLElement)) return;
        const pointers = new Map<number, ViewerPoint>();
        let wheelTimer: ReturnType<typeof setTimeout> | undefined;
        const point = (event: PointerEvent | WheelEvent) => {
            const rect = element.getBoundingClientRect();
            return { x: event.clientX - rect.left, y: event.clientY - rect.top };
        };
        const down = (event: PointerEvent) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            event.preventDefault();
            clearTimeout(wheelTimer);
            element.focus({ preventScroll: true });
            element.setPointerCapture(event.pointerId);
            pointers.set(event.pointerId, { id: event.pointerId, ...point(event) });
            controller.begin([...pointers.values()]);
        };
        const move = (event: PointerEvent) => {
            if (!pointers.has(event.pointerId)) return;
            event.preventDefault();
            pointers.set(event.pointerId, { id: event.pointerId, ...point(event) });
            controller.move([...pointers.values()]);
        };
        const up = (event: PointerEvent) => {
            if (!pointers.delete(event.pointerId)) return;
            controller.end([...pointers.values()]);
            if (element.hasPointerCapture(event.pointerId))
                element.releasePointerCapture(event.pointerId);
        };
        const wheel = (event: WheelEvent) => {
            event.preventDefault();
            if (pointers.size) return;
            const delta =
                event.deltaY *
                (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
            controller.wheel(delta, point(event));
            clearTimeout(wheelTimer);
            wheelTimer = setTimeout(() => controller.settle(), 160);
        };
        const key = (event: KeyboardEvent) => {
            if (event.key === '+' || event.key === '=') {
                event.preventDefault();
                controller.wheel(-150);
                controller.settle();
            }
            if (event.key === '-') {
                event.preventDefault();
                controller.wheel(150);
                controller.settle();
            }
            if (event.key === '0') {
                event.preventDefault();
                controller.reset();
            }
        };
        element.addEventListener('pointerdown', down);
        element.addEventListener('pointermove', move);
        element.addEventListener('pointerup', up);
        element.addEventListener('pointercancel', up);
        element.addEventListener('lostpointercapture', up);
        element.addEventListener('wheel', wheel, { passive: false });
        element.addEventListener('keydown', key);
        return () => {
            clearTimeout(wheelTimer);
            element.removeEventListener('pointerdown', down);
            element.removeEventListener('pointermove', move);
            element.removeEventListener('pointerup', up);
            element.removeEventListener('pointercancel', up);
            element.removeEventListener('lostpointercapture', up);
            element.removeEventListener('wheel', wheel);
            element.removeEventListener('keydown', key);
        };
    }, [surface, controller]);
    return {};
}
