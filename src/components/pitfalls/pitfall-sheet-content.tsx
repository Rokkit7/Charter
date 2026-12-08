import { Image } from 'expo-image';
import { Animated, Text, View } from 'react-native';
import { copy } from '@/content/en';
import type { DisplayImage } from '@/application/display-image';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Button, IconButton, SaveFeedback } from '../labeling/controls';
import { createStyles } from './pitfall-sheet.styles';
import type { PitfallSheetModel } from './use-pitfall-sheet';
type ContentProps = { model: PitfallSheetModel };

export function PitfallPreview({
    model,
    source,
}: ContentProps & { source: DisplayImage['source'] }) {
    const styles = useThemedStyles(createStyles);
    const { current, motion } = model;
    return (
        <Animated.View
            testID="pitfall-image-space"
            style={[styles.preview, { opacity: motion.backdrop, minHeight: motion.previewMinimum }]}
        >
            {current && (
                <Image
                    source={source}
                    cachePolicy="memory"
                    contentFit="contain"
                    style={styles.reference}
                    accessibilityLabel={copy.currentImageReference(current.title)}
                    draggable={false}
                />
            )}
        </Animated.View>
    );
}
export function PitfallHeader({ model }: ContentProps) {
    const styles = useThemedStyles(createStyles);
    const {
        taxonomy,
        blocked,
        motion: { pan, close, snap },
    } = model;
    return (
        <View
            {...pan.panHandlers}
            testID="pitfall-drag-handle"
            accessibilityRole="adjustable"
            accessibilityLabel={copy.dragPitfallsPanel}
            accessibilityActions={[
                { name: 'increment', label: copy.expandPitfalls },
                {
                    name: 'decrement',
                    label: copy.collapsePitfalls,
                },
                { name: 'escape', label: copy.closePitfalls },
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
                <View style={styles.titleText}>
                    <Text accessibilityRole="header" style={styles.title}>
                        {copy.pitfalls}
                    </Text>
                    <Text style={styles.subtitle}>{taxonomy.name}</Text>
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
    );
}
export function PitfallActions({ model }: ContentProps) {
    const styles = useThemedStyles(createStyles);
    return (
        <>
            <SaveFeedback />
            <View style={styles.actions}>
                <Button tone="quiet" disabled={model.blocked} onPress={model.motion.close}>
                    {copy.cancel}
                </Button>
                <Button
                    disabled={!model.selected.length || model.blocked}
                    onPress={() => void model.submit()}
                >
                    {model.busy ? copy.saving : copy.submitPitfalls(model.selected.length)}
                </Button>
            </View>
        </>
    );
}
