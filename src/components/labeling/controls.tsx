import type { ThemeColors } from '@/constants/palette';
import { copy } from '@/content/en';
import { createStyles } from './controls.styles';
import { useThemedStyles } from '@/ui/use-themed-styles';
import type { PropsWithChildren } from 'react';
import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useTheme } from '@/providers/theme-provider';
import { useLabeling } from '@/providers/labeling-provider';
import { Icon, type IconName } from '../icon';
import { SparkBurst } from './spark-burst';

type Tone = 'primary' | 'secondary' | 'quiet' | 'green' | 'red' | 'gold';

function iconInk(tone: Tone | 'bare', colors: ThemeColors) {
    const tones = {
        primary: colors.onPrimary,
        green: colors.green,
        red: colors.red,
        gold: colors.gold,
        quiet: colors.primaryDark,
        secondary: colors.primaryDark,
        bare: colors.ink,
    };
    return tones[tone];
}

export function IconButton({
    icon,
    label,
    onPress,
    disabled = false,
    tone = 'quiet',
    size = 52,
    celebration = 0,
    showLabel,
}: {
    icon: IconName;
    label: string;
    onPress: () => void;
    disabled?: boolean;
    /** `bare` is just the icon: no fill and no outline. */
    tone?: Tone | 'bare';
    size?: number;
    celebration?: number;
    showLabel?: boolean;
}) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    const [hint, setHint] = useState(false);
    const [sparks] = useState(() => new Animated.Value(1));
    useEffect(() => {
        if (!celebration) return;
        sparks.setValue(0);
        const animation = Animated.timing(sparks, {
            toValue: 1,
            duration: 650,
            useNativeDriver: false,
        });
        animation.start();
        return () => animation.stop();
    }, [celebration, sparks]);
    const ink = iconInk(tone, colors);
    return (
        <View style={{ minWidth: size, zIndex: hint ? 10 : 0 }}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={onPress}
                onHoverIn={() => setHint(true)}
                onHoverOut={() => setHint(false)}
                onFocus={() => setHint(true)}
                onBlur={() => setHint(false)}
                style={({ pressed }) => [
                    styles.iconAction,
                    disabled && styles.disabled,
                    pressed && styles.pressed,
                ]}
            >
                <View
                    style={[
                        styles.iconButton,
                        styles[tone],
                        { width: size, height: size, borderRadius: size / 2 },
                    ]}
                >
                    <Icon name={icon} color={ink} size={size > 55 ? 28 : 23} />
                    {!!celebration && <SparkBurst progress={sparks} color={colors.gold} />}
                </View>
                {showLabel && <Text style={styles.iconLabel}>{label}</Text>}
            </Pressable>
            {hint && !showLabel && (
                <View pointerEvents="none" style={styles.tooltip}>
                    <Text style={styles.tooltipText}>{label}</Text>
                </View>
            )}
        </View>
    );
}

export function Button({
    children,
    onPress,
    disabled = false,
    tone = 'primary',
    accessibilityLabel,
}: PropsWithChildren<{
    onPress: () => void;
    disabled?: boolean;
    tone?: Tone;
    accessibilityLabel?: string;
}>) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.button,
                styles[tone],
                disabled && styles.disabled,
                pressed && styles.pressed,
            ]}
        >
            <Text
                style={[
                    styles.label,
                    {
                        color:
                            tone === 'red'
                                ? colors.red
                                : tone === 'primary'
                                  ? colors.onPrimary
                                  : colors.primaryDark,
                    },
                ]}
            >
                {children}
            </Text>
        </Pressable>
    );
}

export function SaveFeedback() {
    const { error, retry, busy } = useLabeling();
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    if (!error) return null;
    return (
        <View
            accessibilityLiveRegion="polite"
            aria-live="polite"
            style={[styles.feedback, error && { backgroundColor: colors.redLight }]}
        >
            <Text style={[styles.feedbackText, { color: colors.red }]}>{error}</Text>
            {error && (
                <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => void retry()}
                    style={styles.retry}
                >
                    <Text style={styles.retryText}>{copy.retry}</Text>
                </Pressable>
            )}
        </View>
    );
}
