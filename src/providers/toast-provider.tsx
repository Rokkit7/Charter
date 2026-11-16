import type { PropsWithChildren } from 'react';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    Animated,
    PanResponder,
    Pressable,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from './theme-provider';

type ToastMessage = { id: number; message: string };
const Context = createContext<{ show: (message: string) => void } | null>(null);

function Toast({ message, onDismiss }: { message: ToastMessage; onDismiss: () => void }) {
    const { colors } = useTheme();
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const reduced = useReducedMotion();
    const [offset] = useState(() => new Animated.ValueXY({ x: 0, y: 30 }));
    const [opacity] = useState(() => new Animated.Value(0));
    const closing = useRef(false);
    const dismiss = useCallback(
        (direction = 0) => {
            if (closing.current) return;
            closing.current = true;
            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: reduced ? 0 : 170,
                    useNativeDriver: false,
                }),
                Animated.timing(offset, {
                    toValue: { x: direction * width, y: direction ? 0 : 16 },
                    duration: reduced ? 0 : 190,
                    useNativeDriver: false,
                }),
            ]).start(({ finished }) => {
                if (finished) onDismiss();
            });
        },
        [offset, opacity, onDismiss, reduced, width],
    );
    useEffect(() => {
        const animation = Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: reduced ? 0 : 180,
                useNativeDriver: false,
            }),
            Animated.spring(offset, {
                toValue: { x: 0, y: 0 },
                friction: 10,
                tension: 120,
                useNativeDriver: false,
            }),
        ]);
        animation.start();
        const timer = setTimeout(() => dismiss(), 4500);
        return () => {
            clearTimeout(timer);
            animation.stop();
        };
    }, [dismiss, offset, opacity, reduced]);
    // PanResponder stores event handlers; dismiss reads its lock only on an interaction.
    /* eslint-disable react-hooks/refs */
    const pan = useMemo(
        () =>
            PanResponder.create({
                onMoveShouldSetPanResponderCapture: (_, g) =>
                    Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
                onMoveShouldSetPanResponder: (_, g) =>
                    Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
                onPanResponderGrant: () => {
                    offset.stopAnimation();
                    opacity.stopAnimation();
                    opacity.setValue(1);
                    offset.setValue({ x: 0, y: 0 });
                },
                onPanResponderMove: (_, g) => offset.setValue({ x: g.dx, y: 0 }),
                onPanResponderRelease: (_, g) => {
                    if (Math.abs(g.dx) > 65 || Math.abs(g.vx) > 0.8) dismiss(g.dx < 0 ? -1 : 1);
                    else
                        Animated.spring(offset, {
                            toValue: { x: 0, y: 0 },
                            friction: 9,
                            useNativeDriver: false,
                        }).start();
                },
                onPanResponderTerminate: () =>
                    Animated.spring(offset, {
                        toValue: { x: 0, y: 0 },
                        useNativeDriver: false,
                    }).start(),
            }),
        [dismiss, offset, opacity],
    );
    /* eslint-enable react-hooks/refs */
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
                    accessibilityLabel="Dismiss notification"
                    onPress={() => dismiss()}
                    style={styles.close}
                >
                    <Icon name="close" color={colors.background} size={19} />
                </Pressable>
            </Animated.View>
        </View>
    );
}

export function ToastProvider({ children }: PropsWithChildren) {
    const [message, setMessage] = useState<ToastMessage | null>(null);
    const id = useRef(0);
    const show = useCallback((text: string) => {
        setMessage({ id: ++id.current, message: text });
    }, []);
    const dismiss = useCallback(() => setMessage(null), []);
    const value = useMemo(() => ({ show }), [show]);
    return (
        <Context.Provider value={value}>
            {children}
            {message && <Toast key={message.id} message={message} onDismiss={dismiss} />}
        </Context.Provider>
    );
}

export function useToast() {
    const value = useContext(Context);
    if (!value) throw new Error('ToastProvider is missing.');
    return value;
}

const styles = StyleSheet.create({
    host: { position: 'absolute', left: 16, right: 16, zIndex: 1000, alignItems: 'center' },
    toast: {
        width: '100%',
        maxWidth: 480,
        borderRadius: 16,
        paddingLeft: 18,
        paddingVertical: 7,
        paddingRight: 5,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        touchAction: 'pan-y',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 5 },
        elevation: 12,
    },
    message: { flex: 1, fontSize: 13, lineHeight: 19 },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
