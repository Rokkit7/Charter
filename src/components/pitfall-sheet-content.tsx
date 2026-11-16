import { Image } from 'expo-image';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import type { Pitfall } from '@/domain/taxonomy';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Button, IconButton, SaveFeedback } from './controls';
import { createStyles } from './pitfall-sheet.styles';
import type { PitfallSheetModel } from './use-pitfall-sheet';
type ContentProps = { model: PitfallSheetModel };

export function PitfallPreview({ model }: ContentProps) {
    const styles = useThemedStyles(createStyles);
    const { current, motion } = model;
    return (
        <Animated.View
            testID="pitfall-image-space"
            style={[styles.preview, { opacity: motion.backdrop, minHeight: motion.previewMinimum }]}
        >
            {current && (
                <Image
                    source={current.source}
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
    );
}
function PitfallOption({
    pitfall,
    checked,
    blocked,
    onToggle,
}: {
    pitfall: Pitfall;
    checked: boolean;
    blocked: boolean;
    onToggle: (id: string) => void;
}) {
    const styles = useThemedStyles(createStyles);
    return (
        <Pressable
            accessibilityRole="checkbox"
            aria-checked={checked}
            accessibilityState={{ checked, disabled: blocked }}
            disabled={blocked}
            onPress={() => onToggle(pitfall.id)}
            style={styles.option}
        >
            <View style={[styles.checkbox, checked && styles.checked]}>
                {checked && <Text style={styles.check}>{'\u2713'}</Text>}
            </View>
            <Text style={styles.optionLabel}>{pitfall.label}</Text>
        </Pressable>
    );
}
export function PitfallOptions({ model }: ContentProps) {
    const styles = useThemedStyles(createStyles);
    const { taxonomy, selected, blocked, toggle } = model;
    const categories = [...new Set(taxonomy.entries.map((entry) => entry.category))];
    return (
        <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {categories.map((category) => (
                <View key={category}>
                    <Text style={styles.category}>{category.toUpperCase()}</Text>
                    {taxonomy.entries
                        .filter((entry) => entry.category === category)
                        .map((entry) => (
                            <PitfallOption
                                key={entry.id}
                                pitfall={entry}
                                checked={selected.includes(entry.id)}
                                blocked={blocked}
                                onToggle={toggle}
                            />
                        ))}
                </View>
            ))}
        </ScrollView>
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
