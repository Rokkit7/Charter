import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { motion } from '@/ui/tokens';
import { Icon } from '../icon';
import { styles } from './toast.styles';
import { useToastMotion } from './use-toast-motion';

export type ToastAction = { label: string; onPress: () => void };
export type ToastOptions = {
    /** Errors slide in from the top in red; plain notices rise from the bottom. */
    tone?: 'info' | 'error';
    action?: ToastAction;
    /** Stays on screen until dismissed or withdrawn instead of timing out. */
    persistent?: boolean;
};
export type ToastMessage = { id: number; message: string } & ToastOptions;

const edgeGap = 8;
const lifetimeOf = (error: boolean) => (error ? motion.errorToastLifetime : motion.toastLifetime);

export function Toast({ message, onDismiss }: { message: ToastMessage; onDismiss: () => void }) {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const error = message.tone === 'error';
    const { offset, opacity, dismiss, pan } = useToastMotion(onDismiss, {
        fromTop: error,
        lifetime: message.persistent ? undefined : lifetimeOf(error),
    });
    const ink = error ? colors.red : colors.background;
    const placement = error
        ? { top: Math.max(insets.top, 12) + edgeGap }
        : { bottom: Math.max(insets.bottom, 12) + edgeGap };
    return (
        <View pointerEvents="box-none" style={[styles.host, placement]}>
            <Animated.View
                {...pan.panHandlers}
                testID="toast"
                accessibilityRole={error ? 'alert' : undefined}
                accessibilityLiveRegion={error ? 'assertive' : 'polite'}
                aria-live={error ? 'assertive' : 'polite'}
                style={[
                    styles.toast,
                    error && { borderWidth: 1, borderColor: colors.red },
                    {
                        backgroundColor: error ? colors.redLight : colors.ink,
                        opacity,
                        transform: offset.getTranslateTransform(),
                    },
                ]}
            >
                {error && <Icon name="pitfalls" color={ink} size={18} />}
                <Text style={[styles.message, { color: error ? colors.ink : colors.background }]}>
                    {message.message}
                </Text>
                {message.action && (
                    <Pressable
                        accessibilityRole="button"
                        onPress={message.action.onPress}
                        style={styles.action}
                    >
                        <Text style={[styles.actionText, { color: ink }]}>
                            {message.action.label}
                        </Text>
                    </Pressable>
                )}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={copy.dismissNotification}
                    onPress={() => dismiss()}
                    style={styles.close}
                >
                    <Icon name="close" color={ink} size={19} />
                </Pressable>
            </Animated.View>
        </View>
    );
}
