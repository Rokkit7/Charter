import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { routes } from '@/config/app';
import type { ImageCardHandle, CardAction } from '@/components/image-card/image-card';
import type { Taxonomy } from '@/domain/taxonomy';
import { useLabeling } from '@/providers/labeling-provider';
import type { DisplayImage } from '@/application/display-image';
export function useLabelingScreen() {
    const store = useLabeling();
    useEffect(() => {
        router.prefetch(routes.settings);
    }, []);
    const card = useRef<ImageCardHandle>(null);
    const [sheet, setSheet] = useState<{ imageId: string; taxonomy: Taxonomy } | null>(null);
    const [fullscreen, setFullscreen] = useState(false);
    const [transitioning, setTransitioning] = useState(false);
    const [loaded, setLoaded] = useState<{
        id: string;
        source: DisplayImage['source'];
    } | null>(null);
    const [celebration, setCelebration] = useState(0);
    const { current, state, taxonomy, interactionBlocked: blocked, queue, ready, images } = store;
    const currentId = current?.id;
    const preview = loaded?.id === currentId ? loaded?.source : undefined;
    const completed = state.decisions.length;
    const activeSheet = sheet && sheet.imageId === current?.id ? sheet : null;
    const canDecide = !blocked && preview != null && !activeSheet && !transitioning && !fullscreen;
    const openPitfalls = () => {
        if (canDecide && current) setSheet({ imageId: current.id, taxonomy });
    };
    const perform = (action: CardAction) => {
        if (canDecide) void card.current?.perform(action);
    };
    const onReady = useCallback(
        (source: DisplayImage['source'] | null) =>
            setLoaded(currentId && source != null ? { id: currentId, source } : null),
        [currentId],
    );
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
        preview,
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
