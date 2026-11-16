import { copy } from '@/content/en';
import { createStyles } from './pitfall-sheet.styles';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import {
    Animated,
    Modal,
    PanResponder,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Taxonomy } from '@/data/taxonomies';
import { useLabeling } from '@/providers/labeling-provider';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { Button, IconButton, SaveFeedback } from './controls';

export function PitfallSheet({ taxonomy, onClose }: { taxonomy: Taxonomy; onClose: () => void }) {
    const { decide, blocked, busy, current } = useLabeling();
    const styles = useThemedStyles(createStyles);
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
    const [selected, setSelected] = useState<string[]>([]);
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
    const categories = [...new Set(taxonomy.entries.map((p) => p.category))];
    const toggle = (id: string) =>
        setSelected((ids) =>
            ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
        );
    return (
        <Modal transparent animationType="none" onRequestClose={close} statusBarTranslucent>
            <View style={styles.overlay}>
                <Animated.View
                    pointerEvents="box-none"
                    style={[StyleSheet.absoluteFill, { opacity: backdrop }]}
                >
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={copy.closePitfallsWithoutSaving}
                        disabled={blocked}
                        onPress={close}
                        style={styles.backdrop}
                    />
                </Animated.View>
                <View style={[styles.workspace, { paddingTop: insets.top }]}>
                    <Animated.View
                        testID="pitfall-image-space"
                        style={[styles.preview, { opacity: backdrop, minHeight: previewMinimum }]}
                    >
                        {current && (
                            <Image
                                source={current.source}
                                contentFit="contain"
                                style={styles.reference}
                                accessibilityLabel={`Current image reference: ${current.title}`}
                                draggable={false}
                            />
                        )}
                    </Animated.View>
                    <Animated.View
                        accessibilityViewIsModal
                        testID="pitfall-panel"
                        style={[
                            styles.sheet,
                            {
                                paddingBottom: Math.max(insets.bottom, 18),
                                height: panelHeight,
                                maxHeight: expanded,
                                transform: [{ translateY: slide }],
                            },
                        ]}
                    >
                        <View
                            {...pan.panHandlers}
                            testID="pitfall-drag-handle"
                            accessibilityRole="adjustable"
                            accessibilityLabel={copy.dragPitfallsPanel}
                            accessibilityActions={[
                                { name: 'increment', label: 'Expand pitfalls' },
                                {
                                    name: 'decrement',
                                    label: 'Collapse pitfalls',
                                },
                                { name: 'escape', label: 'Close pitfalls' },
                            ]}
                            onAccessibilityAction={(event) => {
                                if (!blocked) {
                                    if (event.nativeEvent.actionName === 'escape') close();
                                    else snap(event.nativeEvent.actionName === 'increment');
                                }
                            }}
                            style={styles.dragArea}
                        >
                            <View style={styles.handleTouch}>
                                <View style={styles.handle} />
                            </View>
                            <View style={styles.titleRow}>
                                <View style={{ flex: 1 }}>
                                    <Text accessibilityRole="header" style={styles.title}>
                                        {copy.pitfalls}
                                    </Text>
                                    <Text style={styles.subtitle}>
                                        {taxonomy.name} {copy.preview}
                                    </Text>
                                </View>
                                <IconButton
                                    label={copy.closePitfalls}
                                    icon="close"
                                    size={44}
                                    disabled={blocked}
                                    onPress={close}
                                />
                            </View>
                        </View>
                        <ScrollView
                            style={styles.list}
                            contentContainerStyle={{ paddingBottom: 10 }}
                        >
                            {categories.map((category) => (
                                <View key={category}>
                                    <Text style={styles.category}>{category.toUpperCase()}</Text>
                                    {taxonomy.entries
                                        .filter((p) => p.category === category)
                                        .map((p) => (
                                            <Pressable
                                                key={p.id}
                                                accessibilityRole="checkbox"
                                                aria-checked={selected.includes(p.id)}
                                                accessibilityState={{
                                                    checked: selected.includes(p.id),
                                                    disabled: blocked,
                                                }}
                                                disabled={blocked}
                                                onPress={() => toggle(p.id)}
                                                style={styles.option}
                                            >
                                                <View
                                                    style={[
                                                        styles.checkbox,
                                                        selected.includes(p.id) && styles.checked,
                                                    ]}
                                                >
                                                    {selected.includes(p.id) && (
                                                        <Text style={styles.check}>âœ“</Text>
                                                    )}
                                                </View>
                                                <Text style={styles.optionLabel}>{p.label}</Text>
                                            </Pressable>
                                        ))}
                                </View>
                            ))}
                        </ScrollView>
                        <SaveFeedback />
                        <View style={styles.actions}>
                            <Button tone="quiet" disabled={blocked} onPress={close}>
                                {copy.cancel}
                            </Button>
                            <Button
                                disabled={!selected.length || blocked}
                                onPress={async () => {
                                    if (await decide('chart', false, { taxonomy, ids: selected }))
                                        onClose();
                                }}
                            >
                                {busy
                                    ? 'Saving…'
                                    : `Submit${selected.length ? ` (${selected.length})` : ''}`}
                            </Button>
                        </View>
                    </Animated.View>
                </View>
            </View>
        </Modal>
    );
}
