import { View, useWindowDimensions } from 'react-native';
import { copy } from '@/content/en';
import { IconButton } from '@/components/labeling/controls';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labeling-screen.styles';
import type { LabelingScreenModel } from './use-labeling-screen';
export function LabelingActions({ model }: { model: LabelingScreenModel }) {
    const styles = useThemedStyles(createStyles);
    const { width } = useWindowDimensions();
    const voteSize = width < 360 ? 48 : 62;
    const {
        store,
        transitioning,
        completed,
        canDecide,
        perform,
        openPitfalls,
        celebration,
        blocked,
        activeSheet,
        fullscreen,
    } = model;
    return (
        <View style={styles.actions}>
            <IconButton
                label={copy.undoLastDecision}
                icon="undo"
                disabled={blocked || !completed || !!activeSheet || transitioning || fullscreen}
                onPress={() => void store.undo()}
                size={44}
            />
            <IconButton
                label={copy.noChart}
                showLabel
                icon="close"
                tone="red"
                disabled={!canDecide}
                onPress={() => perform('no_chart')}
                size={voteSize}
            />
            <IconButton
                label={copy.pitfalls}
                showLabel
                icon="pitfalls"
                tone="secondary"
                disabled={!canDecide}
                onPress={openPitfalls}
                size={48}
            />
            <IconButton
                label={copy.chart}
                showLabel
                icon="check"
                tone="green"
                disabled={!canDecide}
                onPress={() => perform('chart')}
                size={voteSize}
            />
            <IconButton
                label={copy.highQuality}
                showLabel
                icon="star"
                tone="gold"
                disabled={!canDecide}
                onPress={() => perform('quality')}
                size={48}
                celebration={celebration}
            />
        </View>
    );
}
