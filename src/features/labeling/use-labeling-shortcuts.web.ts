import { useEffect, useEffectEvent } from 'react';
import type { LabelingScreenModel } from './use-labeling-screen';

const isTextEntry = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const hasModifier = (event: KeyboardEvent) => event.metaKey || event.ctrlKey || event.altKey;

/** Arrow keys decide like the swipes do; H marks high quality and Z takes the last decision back. */
export function useLabelingShortcuts({
    perform,
    openPitfalls,
    canUndo,
    store,
}: LabelingScreenModel) {
    const runShortcut = (key: string) => {
        switch (key) {
            case 'arrowright':
                perform('chart');
                return true;
            case 'arrowleft':
                perform('no_chart');
                return true;
            case 'arrowup':
                openPitfalls();
                return true;
            case 'h':
                perform('quality');
                return true;
            case 'z':
                if (canUndo) void store.undo();
                return canUndo;
            default:
                return false;
        }
    };
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (event.repeat || hasModifier(event) || isTextEntry(event.target)) return;
        const handled = runShortcut(event.key.toLowerCase());
        if (handled) event.preventDefault();
    });
    useEffect(() => {
        const listener = (event: KeyboardEvent) => onKeyDown(event);
        window.addEventListener('keydown', listener);
        return () => window.removeEventListener('keydown', listener);
    }, []);
}
