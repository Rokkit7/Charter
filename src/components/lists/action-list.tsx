import { Children, type PropsWithChildren } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/icon';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './action-list.styles';
import { GroupedCard } from './grouped-card';

/** Rows as a stack of cards: tight corners and a small gap between them, round on the outside. */
export function ActionGroup({ children }: PropsWithChildren) {
    const styles = useThemedStyles(createStyles);
    const rows = Children.toArray(children);
    return (
        <View style={styles.group}>
            {rows.map((row, index) => (
                <GroupedCard key={index} index={index} count={rows.length}>
                    {row}
                </GroupedCard>
            ))}
        </View>
    );
}

export function ActionRow({
    icon,
    title,
    description,
    onPress,
    disabled = false,
    destructive = false,
}: {
    icon: IconName;
    title: string;
    description?: string;
    onPress: () => void;
    disabled?: boolean;
    destructive?: boolean;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const ink = destructive ? colors.red : colors.primary;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.row,
                disabled && styles.disabled,
                pressed && styles.pressed,
            ]}
        >
            <View style={[styles.icon, destructive && styles.iconDestructive]}>
                <Icon name={icon} color={ink} size={20} />
            </View>
            <View style={styles.text}>
                <Text style={[styles.title, destructive && { color: colors.red }]}>{title}</Text>
                {!!description && <Text style={styles.description}>{description}</Text>}
            </View>
            {!destructive && <Icon name="chevronRight" color={colors.muted} size={18} />}
        </Pressable>
    );
}
