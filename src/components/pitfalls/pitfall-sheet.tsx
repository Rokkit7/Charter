import {
    Animated,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    View,
} from 'react-native';
import type { Taxonomy } from '@/domain/taxonomy';
import type { DisplayImage } from '@/application/display-image';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './pitfall-sheet.styles';
import { usePitfallSheet } from './use-pitfall-sheet';
import { PitfallActions, PitfallHeader, PitfallPreview } from './pitfall-sheet-content';
import { PitfallOptions, SelectedPitfalls } from './pitfall-options';

export function PitfallSheet({
    taxonomy,
    preview,
    onClose,
}: {
    taxonomy: Taxonomy;
    preview: DisplayImage['source'];
    onClose: () => void;
}) {
    const model = usePitfallSheet(taxonomy, onClose);
    const styles = useThemedStyles(createStyles);
    const { motion, blocked } = model;
    return (
        <Modal transparent animationType="none" onRequestClose={motion.close} statusBarTranslucent>
            <View style={styles.overlay}>
                <Animated.View
                    pointerEvents="box-none"
                    style={[StyleSheet.absoluteFill, { opacity: motion.backdrop }]}
                >
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={copy.closePitfallsWithoutSaving}
                        disabled={blocked}
                        onPress={motion.close}
                        style={styles.backdrop}
                    />
                </Animated.View>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={[styles.workspace, { paddingTop: motion.insets.top }]}
                >
                    <PitfallPreview model={model} source={preview} />
                    <Animated.View
                        accessibilityViewIsModal
                        testID="pitfall-panel"
                        style={[
                            styles.sheet,
                            {
                                paddingBottom: Math.max(motion.insets.bottom, 18),
                                height: motion.panelHeight,
                                maxHeight: motion.expanded,
                                transform: [{ translateY: motion.slide }],
                            },
                        ]}
                    >
                        <PitfallHeader model={model} />
                        <PitfallOptions model={model} />
                        <SelectedPitfalls model={model} />
                        <PitfallActions model={model} />
                    </Animated.View>
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
}
