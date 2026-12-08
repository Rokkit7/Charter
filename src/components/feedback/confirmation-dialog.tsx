import { Modal, Pressable, Text, View } from 'react-native';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { Button } from '../labeling/controls';
import { createStyles } from './confirmation-dialog.styles';
type ConfirmationProps = {
    title: string;
    message: string;
    confirmLabel: string;
    busy?: boolean;
    error?: string;
    onCancel: () => void;
    onConfirm: () => void;
};
export function ConfirmationDialog({
    title,
    message,
    confirmLabel,
    busy,
    error,
    onCancel,
    onConfirm,
}: ConfirmationProps) {
    const styles = useThemedStyles(createStyles);
    const cancel = () => {
        if (!busy) onCancel();
    };
    return (
        <Modal transparent animationType="fade" onRequestClose={cancel}>
            <View style={styles.overlay}>
                <Pressable
                    style={styles.backdrop}
                    onPress={cancel}
                    accessibilityLabel={copy.cancel}
                />
                <View accessibilityViewIsModal accessibilityRole="alert" style={styles.dialog}>
                    <Text accessibilityRole="header" style={styles.title}>
                        {title}
                    </Text>
                    <Text style={styles.message}>{message}</Text>
                    {!!error && (
                        <Text accessibilityLiveRegion="polite" style={styles.error}>
                            {error}
                        </Text>
                    )}
                    <View style={styles.actions}>
                        <Button tone="quiet" disabled={busy} onPress={cancel}>
                            {copy.cancel}
                        </Button>
                        <Button tone="red" disabled={busy} onPress={onConfirm}>
                            {confirmLabel}
                        </Button>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
