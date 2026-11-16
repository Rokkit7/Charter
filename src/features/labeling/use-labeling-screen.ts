import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { routes } from '@/config/app';
import type { ImageCardHandle, CardAction } from '@/components/image-card';
import type { Taxonomy } from '@/domain/taxonomy';
import { useLabeling } from '@/providers/labeling-provider';
export function useLabelingScreen() {
    const store = useLabeling();
    useEffect(() => {
        router.prefetch(routes.settings);
    }, []);
    const card = useRef<ImageCardHandle>(null);
    const [sheet, setSheet] = useState<{ imageId: string; taxonomy: Taxonomy } | null>(null);
    const [fullscreen, setFullscreen] = useState(false);
    const [transitioning, setTransitioning] = useState(false);
    const [loadedId, setLoadedId] = useState<string | null>(null);
    const [celebration, setCelebration] = useState(0);
    const { current, state, taxonomy, blocked, queue, ready, images } = store;
    const completed = state.decisions.length;
    const activeSheet = sheet && sheet.imageId === current?.id ? sheet : null;
    const canDecide =
        !blocked && loadedId === current?.id && !activeSheet && !transitioning && !fullscreen;
    const openPitfalls = () => {
        if (canDecide && current) setSheet({ imageId: current.id, taxonomy });
    };
    const perform = (action: CardAction) => {
        if (canDecide) void card.current?.perform(action);
    };
    const onReady = (loaded: boolean) => setLoadedId(loaded && current ? current.id : null);
    const onQuality = () => setCelebration((value) => value + 1);
    const onDecision = (action: CardAction) =>
        store.decide(action === 'no_chart' ? 'no_chart' : 'chart', action === 'quality');
    const openFullscreen = () => {
        if (canDecide) setFullscreen(true);
    };
    return {
        store,
        card,
        current,
        state,
        taxonomy,
        blocked,
        queue,
        ready,
        images,
        completed,
        activeSheet,
        canDecide,
        openPitfalls,
        perform,
        fullscreen,
        transitioning,
        celebration,
        setTransitioning,
        onReady,
        onQuality,
        onDecision,
        openFullscreen,
        closeFullscreen: () => setFullscreen(false),
        closeSheet: () => setSheet(null),
    };
}
export type LabelingScreenModel = ReturnType<typeof useLabelingScreen>;
