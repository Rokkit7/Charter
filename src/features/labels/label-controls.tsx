import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Icon, type IconName } from '@/components/icon';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './labels-screen.styles';

type Option<T extends string> = { id: T; label: string; count?: number; color?: string };

export function SegmentedControl<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: Option<T>[];
    value: T;
    onChange: (id: T) => void;
}) {
    const styles = useThemedStyles(createStyles);
    return (
        <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.segmented}>
            {options.map((option) => {
                const selected = option.id === value;
                return (
                    <Pressable
                        key={option.id}
                        accessibilityRole="radio"
                        accessibilityLabel={option.label}
                        aria-checked={selected}
                        accessibilityState={{ checked: selected }}
                        onPress={() => onChange(option.id)}
                        style={[styles.segment, selected && styles.segmentSelected]}
                    >
                        <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

/**
 * Filter chips that combine: any number can be on, and "All" (nothing selected) clears them.
 * A chart shows when it matches at least one selected chip.
 */
export function FilterChips<T extends string>({
    label,
    allLabel,
    allCount,
    options,
    selected,
    onChange,
}: {
    label: string;
    allLabel: string;
    allCount: number;
    options: Option<T>[];
    selected: T[];
    onChange: (next: T[]) => void;
}) {
    const styles = useThemedStyles(createStyles);
    const toggle = (id: T) =>
        onChange(
            selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id],
        );
    const chip = (
        key: string,
        text: string,
        on: boolean,
        onPress: () => void,
        count?: number,
        color?: string,
    ) => (
        <Pressable
            key={key}
            accessibilityRole="checkbox"
            accessibilityLabel={text}
            aria-checked={on}
            accessibilityState={{ checked: on }}
            onPress={onPress}
            style={[styles.chip, on && styles.chipSelected]}
        >
            {!!color && <View style={[styles.legendDot, { backgroundColor: color }]} />}
            <Text style={[styles.chipText, on && styles.chipTextSelected]}>{text}</Text>
            {count !== undefined && (
                <Text style={[styles.chipCount, on && styles.chipCountSelected]}>{count}</Text>
            )}
        </Pressable>
    );
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            accessibilityLabel={label}
            style={styles.filtersScroll}
            contentContainerStyle={styles.filters}
        >
            {chip('all', allLabel, selected.length === 0, () => onChange([]), allCount)}
            {options.map((option) =>
                chip(
                    option.id,
                    option.label,
                    selected.includes(option.id),
                    () => toggle(option.id),
                    option.count,
                    option.color,
                ),
            )}
        </ScrollView>
    );
}

/** A one-line sort button that opens the available orders underneath it. */
export function SortMenu<T extends string>({
    label,
    options,
    value,
    onChange,
    trailing,
}: {
    label: string;
    options: { id: T; label: string }[];
    value: T;
    onChange: (id: T) => void;
    /** Sits at the far end of the sort button's line. */
    trailing?: ReactNode;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const [open, setOpen] = useState(false);
    const current = options.find((option) => option.id === value);
    return (
        <View style={styles.sortHost}>
            <View style={styles.sortBar}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${label}: ${current?.label}`}
                    aria-expanded={open}
                    accessibilityState={{ expanded: open }}
                    onPress={() => setOpen((on) => !on)}
                    style={styles.sortButton}
                >
                    <Icon name="sort" color={colors.muted} size={16} />
                    <Text style={styles.sortText}>
                        {label}: <Text style={styles.sortValue}>{current?.label}</Text>
                    </Text>
                    <Icon
                        name={open ? 'chevronDown' : 'chevronRight'}
                        color={colors.muted}
                        size={16}
                    />
                </Pressable>
                {trailing}
            </View>
            {open && (
                <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel={label}
                    style={styles.sortList}
                >
                    {options.map((option) => {
                        const selected = option.id === value;
                        return (
                            <Pressable
                                key={option.id}
                                accessibilityRole="radio"
                                accessibilityLabel={option.label}
                                aria-checked={selected}
                                accessibilityState={{ checked: selected }}
                                onPress={() => {
                                    onChange(option.id);
                                    setOpen(false);
                                }}
                                style={[styles.sortOption, selected && styles.sortOptionSelected]}
                            >
                                <Text style={styles.sortOptionText}>{option.label}</Text>
                                {selected && <Icon name="check" color={colors.primary} size={18} />}
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

/** A small text button for the line of controls above a list. */
export function BarAction({
    label,
    icon,
    onPress,
}: {
    label: string;
    icon?: IconName;
    onPress: () => void;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={onPress}
            style={styles.barAction}
        >
            {icon && <Icon name={icon} color={colors.primary} size={16} />}
            <Text style={styles.barActionText}>{label}</Text>
        </Pressable>
    );
}

/** Replaces the sort line while picking rows: cancel, how many are picked, and pick all or none. */
export function SelectionBar({
    count,
    total,
    onCancel,
    onPickAll,
    onClear,
}: {
    count: number;
    total: number;
    onCancel: () => void;
    onPickAll: () => void;
    onClear: () => void;
}) {
    const styles = useThemedStyles(createStyles);
    const allPicked = total > 0 && count === total;
    return (
        <View style={styles.selectionBar}>
            <BarAction label={copy.cancelSelection} onPress={onCancel} />
            <Text accessibilityLiveRegion="polite" style={styles.selectionCount}>
                {copy.selectedCount(count)}
            </Text>
            <BarAction
                label={allPicked ? copy.clearSelection : copy.selectAll}
                onPress={allPicked ? onClear : onPickAll}
            />
        </View>
    );
}
