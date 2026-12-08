import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { Icon } from '../icon';
import { styles } from './toast.styles';
import { useToastMotion } from './use-toast-motion';
export type ToastMessage = { id: number; message: string };

export function Toast({ message, onDismiss }: { message: ToastMessage; onDismiss: () => void }) {
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { offset, opacity, dismiss, pan } = useToastMotion(onDismiss);
    return (
        <View
            pointerEvents="box-none"
            style={[styles.host, { bottom: Math.max(insets.bottom, 12) + 8 }]}
        >
            <Animated.View
                {...pan.panHandlers}
                testID="toast"
                accessibilityLiveRegion="polite"
                aria-live="polite"
                style={[
                    styles.toast,
                    {
                        backgroundColor: colors.ink,
                        opacity,
                        transform: offset.getTranslateTransform(),
                    },
                ]}
            >
                <Text style={[styles.message, { color: colors.background }]}>
                    {message.message}
                </Text>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={copy.dismissNotification}
                    onPress={() => dismiss()}
                    style={styles.close}
                >
                    <Icon name="close" color={colors.background} size={19} />
                </Pressable>
            </Animated.View>
        </View>
    );
}
