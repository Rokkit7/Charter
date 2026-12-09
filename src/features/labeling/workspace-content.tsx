import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '@/components/labeling/controls';
import { ImageCard } from '@/components/image-card/image-card';
import { LoadingState } from '@/components/feedback/loading-state';
import { appConfig, routes } from '@/config/app';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labeling-screen.styles';
import type { LabelingScreenModel } from './use-labeling-screen';
import { UnassignedWorkspace } from './unassigned-workspace';
function SignedOutWorkspace() {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.empty}>
            <Text style={styles.completeTitle}>{copy.signInToYourWorkspace}</Text>
            <Text style={styles.body}>{copy.privateWorkspaceHint}</Text>
            <View style={styles.restore}>
                <Button onPress={() => router.push(routes.signIn)}>{copy.signIn}</Button>
            </View>
        </View>
    );
}
function QueueSummary({ model }: { model: LabelingScreenModel }) {
    const { store, completed, images } = model;
    const styles = useThemedStyles(createStyles);
    const complete = completed === images.length;
    return (
        <View style={styles.empty}>
            <Text style={styles.completeMark}>{complete ? '✔' : '→'}</Text>
            <Text style={styles.completeTitle}>
                {complete ? copy.allReviewed : copy.queueReviewed}
            </Text>
            <Text style={styles.body}>
                {complete ? copy.completedHint : copy.skippedImagesHint(store.skipped.length)}
            </Text>
            {store.rereviewCount > 0 && !model.rereviewing && (
                <View style={styles.restore}>
                    <Button onPress={() => store.setQueueMode('rereview')}>
                        {copy.startReReview}
                    </Button>
                </View>
            )}
            {store.skipped.length > 0 && (
                <View style={styles.restore}>
                    <Button tone="secondary" onPress={store.restoreSkipped}>
                        {copy.reviewSkippedImages}
                    </Button>
                </View>
            )}
        </View>
    );
}
export function WorkspaceContent({ model }: { model: LabelingScreenModel }) {
    const { store, ready, current } = model;
    if (store.authRequired) return <SignedOutWorkspace />;
    if (!ready) return <LoadingState label={copy.openingYourWorkspace} />;
    if (!store.dataset) return <UnassignedWorkspace />;
    if (!current) return <QueueSummary model={model} />;
    return (
        <WorkspaceCards
            key={`${store.serverUrl}:${store.account?.id ?? 'local'}:${store.dataset.id}`}
            model={model}
        />
    );
}

function WorkspaceCards({ model }: { model: LabelingScreenModel }) {
    const { card, queue, blocked, activeSheet, fullscreen, store } = model;
    // Keep an image mounted when it moves from the buffer into the active position.
    return queue
        .slice(0, appConfig.preloadCount + 1)
        .map((image, index) => (
            <ImageCard
                ref={index === 0 ? card : undefined}
                key={image.id}
                image={image}
                active={index === 0}
                disabled={index !== 0 || blocked || !!activeSheet || fullscreen}
                onReady={model.onReady}
                onAnimating={model.setTransitioning}
                onQuality={model.onQuality}
                onDecision={model.onDecision}
                onPitfalls={model.openPitfalls}
                onSkip={store.skip}
                onLoadFailure={store.requeue}
                onFullscreen={model.openFullscreen}
            />
        ));
}
