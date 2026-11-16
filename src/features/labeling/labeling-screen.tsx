import { appConfig, routes } from '@/config/app';
import { copy } from '@/content/en';
import { createStyles } from './labeling-screen.styles';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, IconButton, SaveFeedback } from '@/components/controls';
import { type CardAction, ImageCard, type ImageCardHandle } from '@/components/image-card';
import { ImageViewer } from '@/components/image-viewer';
import { PitfallSheet } from '@/components/pitfall-sheet';
import { ScreenTransition } from '@/components/screen-transition';
import { LabelingProgress } from '@/components/labeling-progress';
import type { Taxonomy } from '@/data/taxonomies';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme } from '@/providers/theme-provider';

export default function LabelingScreen() {
    const store = useLabeling();
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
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
    return (
        <ScreenTransition>
            <SafeAreaView style={styles.page}>
                <View testID="main-workspace" style={styles.frame}>
                    <View style={styles.brandRow}>
                        <View style={styles.brand}>
                            <View style={styles.logo}>
                                {[10, 19, 14, 25].map((h, i) => (
                                    <View
                                        key={i}
                                        style={{
                                            height: h,
                                            width: 4,
                                            borderRadius: 2,
                                            backgroundColor: colors.primary,
                                        }}
                                    />
                                ))}
                            </View>
                            <Text style={styles.brandText}>{copy.charter}</Text>
                            <View
                                testID="save-indicator-slot"
                                style={{
                                    width: 22,
                                    height: 22,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                {store.busy && ready && (
                                    <ActivityIndicator
                                        testID="save-indicator"
                                        accessibilityLabel={copy.savingDecision}
                                        color={colors.primary}
                                        size="small"
                                    />
                                )}
                            </View>
                        </View>
                        <View style={styles.demoPill}>
                            <View style={styles.dot} />
                            <Text style={styles.demoText}>
                                {store.mode === 'local' ? 'LOCAL DEMO' : 'WORKSPACE'}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.headingRow}>
                        <Text accessibilityRole="header" style={styles.heading}>
                            {copy.chartLabeling}
                        </Text>
                        <IconButton
                            label={copy.settings}
                            icon="settings"
                            size={46}
                            onPress={() => router.navigate(routes.settings)}
                            disabled={transitioning}
                        />
                    </View>
                    <LabelingProgress
                        key={`${store.account?.id ?? 'demo'}:${store.dataset.id}`}
                        completed={completed}
                        total={images.length}
                    />
                    <View style={styles.cardSlot}>
                        {store.authRequired ? (
                            <View style={styles.empty}>
                                <Text style={styles.completeTitle}>
                                    {copy.signInToYourWorkspace}
                                </Text>
                                <Text style={styles.body}>{copy.privateWorkspaceHint}</Text>
                                <View style={styles.restore}>
                                    <Button onPress={() => router.push(routes.signIn)}>
                                        {copy.signIn}
                                    </Button>
                                </View>
                            </View>
                        ) : !ready ? (
                            <View style={styles.empty}>
                                <ActivityIndicator color={colors.primary} />
                                <Text style={styles.body}>{copy.openingYourWorkspace}</Text>
                            </View>
                        ) : current ? (
                            <ImageCard
                                ref={card}
                                key={`${store.account?.id ?? 'local'}:${store.dataset.id}:${current.id}`}
                                image={current}
                                disabled={blocked || !!activeSheet || fullscreen}
                                onReady={(loaded) => setLoadedId(loaded ? current.id : null)}
                                onAnimating={setTransitioning}
                                onQuality={() => setCelebration((value) => value + 1)}
                                onDecision={(action) =>
                                    store.decide(
                                        action === 'no_chart' ? 'no_chart' : 'chart',
                                        action === 'quality',
                                    )
                                }
                                onPitfalls={openPitfalls}
                                onSkip={store.skip}
                                onFullscreen={() => {
                                    if (canDecide) setFullscreen(true);
                                }}
                            />
                        ) : (
                            <View style={styles.empty}>
                                <Text style={styles.completeMark}>
                                    {completed === images.length ? '✔' : '→'}
                                </Text>
                                <Text style={styles.completeTitle}>
                                    {completed === images.length
                                        ? 'All reviewed. Nicely done.'
                                        : 'You’re through the queue.'}
                                </Text>
                                <Text style={styles.body}>
                                    {completed === images.length
                                        ? 'Export your labels in Settings, or undo your last decision to take another look.'
                                        : `${store.skipped.length} skipped image${store.skipped.length === 1 ? ' is' : 's are'} still unlabeled.`}
                                </Text>
                                {store.skipped.length > 0 && (
                                    <View style={styles.restore}>
                                        <Button tone="secondary" onPress={store.restoreSkipped}>
                                            {copy.reviewSkippedImages}
                                        </Button>
                                    </View>
                                )}
                            </View>
                        )}
                    </View>
                    <View style={styles.actions}>
                        <IconButton
                            label={copy.undoLastDecision}
                            icon="undo"
                            disabled={
                                blocked ||
                                !completed ||
                                !!activeSheet ||
                                transitioning ||
                                fullscreen
                            }
                            onPress={() => void store.undo()}
                            size={44}
                        />
                        <IconButton
                            label={copy.noChart}
                            icon="close"
                            tone="red"
                            disabled={!canDecide}
                            onPress={() => perform('no_chart')}
                            size={62}
                        />
                        <IconButton
                            label={copy.pitfalls}
                            icon="pitfalls"
                            tone="secondary"
                            disabled={!canDecide}
                            onPress={openPitfalls}
                            size={48}
                        />
                        <IconButton
                            label={copy.chart}
                            icon="check"
                            tone="green"
                            disabled={!canDecide}
                            onPress={() => perform('chart')}
                            size={62}
                        />
                        <IconButton
                            label={copy.highQuality}
                            icon="star"
                            tone="gold"
                            disabled={!canDecide}
                            onPress={() => perform('quality')}
                            size={48}
                            celebration={celebration}
                        />
                    </View>
                    {!activeSheet && <SaveFeedback />}
                </View>
                <View
                    pointerEvents="none"
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={styles.preload}
                >
                    {ready &&
                        queue
                            .slice(1, appConfig.preloadCount + 1)
                            .map((image) => (
                                <Image
                                    key={image.id}
                                    source={image.source}
                                    style={{ width: 1, height: 1 }}
                                    cachePolicy="memory-disk"
                                />
                            ))}
                </View>
                {activeSheet && (
                    <PitfallSheet taxonomy={activeSheet.taxonomy} onClose={() => setSheet(null)} />
                )}
                {fullscreen && current && (
                    <ImageViewer image={current} onClose={() => setFullscreen(false)} />
                )}
            </SafeAreaView>
        </ScreenTransition>
    );
}
