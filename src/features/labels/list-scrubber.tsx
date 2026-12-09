/* eslint-disable react-hooks/refs, react-hooks/preserve-manual-memoization --
   The list ref and the PanResponder callbacks are only touched from events, never to render. */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type {
    FlatList,
    LayoutChangeEvent,
    NativeScrollEvent,
    NativeSyntheticEvent,
} from 'react-native';
import { PanResponder, Text, View } from 'react-native';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labels-screen.styles';

type Metrics = { offset: number; content: number; viewport: number };
const thumbHeight = 48;
/** A scrubber only earns its place when there is clearly more list than screen. */
const minimumScreens = 1.5;

/** Tracks a list's scroll position and lets a scrubber move it. */
export function useListScrubber<T>(list: RefObject<FlatList<T> | null>) {
    const [metrics, setMetrics] = useState<Metrics>({ offset: 0, content: 0, viewport: 0 });
    return {
        metrics,
        scrollTo: (offset: number) => list.current?.scrollToOffset({ offset, animated: false }),
        listProps: {
            scrollEventThrottle: 16,
            onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
                const offset = event.nativeEvent.contentOffset.y;
                setMetrics((known) => ({ ...known, offset }));
            },
            onLayout: (event: LayoutChangeEvent) => {
                const viewport = event.nativeEvent.layout.height;
                setMetrics((known) => ({ ...known, viewport }));
            },
            onContentSizeChange: (_width: number, content: number) =>
                setMetrics((known) => ({ ...known, content })),
        },
    };
}
export type ListScrubberModel = ReturnType<typeof useListScrubber>;

/** A thin handle along the right edge that drags through the whole list at once. */
export function ListScrubber({
    scrubber,
    count,
}: {
    scrubber: Pick<ListScrubberModel, 'metrics' | 'scrollTo'>;
    count: number;
}) {
    const styles = useThemedStyles(createStyles);
    const { metrics, scrollTo } = scrubber;
    const [dragging, setDragging] = useState(false);
    const latest = useRef({ metrics, scrollTo });
    useEffect(() => {
        latest.current = { metrics, scrollTo };
    });
    const dragStart = useRef(0);

    const scrollable = Math.max(1, metrics.content - metrics.viewport);
    const travel = Math.max(1, metrics.viewport - thumbHeight);
    const ratio = Math.min(1, Math.max(0, metrics.offset / scrollable));
    const top = ratio * travel;

    const pan = useMemo(() => {
        const moveTo = (thumbTop: number) => {
            const { metrics: now, scrollTo: scroll } = latest.current;
            const room = Math.max(1, now.viewport - thumbHeight);
            const clamped = Math.min(room, Math.max(0, thumbTop));
            scroll((clamped / room) * Math.max(0, now.content - now.viewport));
            return clamped;
        };
        return PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: (event) => {
                setDragging(true);
                dragStart.current = moveTo(event.nativeEvent.locationY - thumbHeight / 2);
            },
            onPanResponderMove: (_, gesture) => {
                moveTo(dragStart.current + gesture.dy);
            },
            onPanResponderRelease: () => setDragging(false),
            onPanResponderTerminate: () => setDragging(false),
        });
    }, []);

    if (metrics.content < metrics.viewport * minimumScreens || count < 2) return null;
    const position = Math.round(ratio * (count - 1)) + 1;
    return (
        <View
            testID="list-scrubber"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            {...pan.panHandlers}
            style={styles.scrubber}
        >
            {dragging && (
                <View style={[styles.scrubBubble, { top: top + thumbHeight / 2 - 18 }]}>
                    <Text numberOfLines={1} style={styles.scrubBubbleText}>
                        {position} / {count}
                    </Text>
                </View>
            )}
            <View style={[styles.scrubThumb, dragging && styles.scrubThumbActive, { top }]} />
        </View>
    );
}
