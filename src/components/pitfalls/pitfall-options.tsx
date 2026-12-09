import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { copy } from '@/content/en';
import type { Pitfall } from '@/domain/taxonomy';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { IconButton } from '../labeling/controls';
import { FormField } from '../forms/form-field';
import { Icon } from '../icon';
import { createStyles } from './pitfall-sheet.styles';
import type { PitfallSheetModel } from './use-pitfall-sheet';

type Category = { name: string; entries: Pitfall[] };

function groupByCategory(entries: Pitfall[]): Category[] {
    const groups = new Map<string, Pitfall[]>();
    for (const entry of entries) {
        const group = groups.get(entry.category);
        if (group) group.push(entry);
        else groups.set(entry.category, [entry]);
    }
    return Array.from(groups, ([name, entries]) => ({ name, entries }));
}

function onlySelected(categories: Category[], selected: string[]) {
    return categories
        .map((category) => ({
            ...category,
            entries: category.entries.filter((entry) => selected.includes(entry.id)),
        }))
        .filter((category) => category.entries.length > 0);
}

function matchingCategories(categories: Category[], query: string) {
    const term = query.trim().toLowerCase();
    if (!term) return categories;
    return categories
        .map((category) =>
            category.name.toLowerCase().includes(term)
                ? category
                : {
                      ...category,
                      entries: category.entries.filter((entry) =>
                          entry.label.toLowerCase().includes(term),
                      ),
                  },
        )
        .filter((category) => category.entries.length > 0);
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
            accessibilityLabel={pitfall.label}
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

function PitfallCategory({
    category,
    expanded,
    onPress,
    model,
}: {
    category: Category;
    expanded: boolean;
    onPress: () => void;
    model: PitfallSheetModel;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    return (
        <View>
            <Pressable
                accessibilityRole="button"
                aria-expanded={expanded}
                accessibilityState={{ expanded, disabled: model.blocked }}
                disabled={model.blocked}
                onPress={onPress}
                style={styles.categoryButton}
            >
                <Text style={styles.category}>{category.name}</Text>
                <Icon
                    name={expanded ? 'chevronDown' : 'chevronRight'}
                    color={colors.muted}
                    size={18}
                />
            </Pressable>
            {expanded && (
                <View style={styles.categoryOptions}>
                    {category.entries.map((entry) => (
                        <PitfallOption
                            key={entry.id}
                            pitfall={entry}
                            checked={model.selected.includes(entry.id)}
                            blocked={model.blocked}
                            onToggle={model.toggle}
                        />
                    ))}
                </View>
            )}
        </View>
    );
}

export function PitfallOptions({ model }: { model: PitfallSheetModel }) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const { taxonomy } = model;
    const { entries } = taxonomy;
    const categories = useMemo(() => groupByCategory(entries), [entries]);
    const [query, setQuery] = useState('');
    const [expanded, setExpanded] = useState<string[]>([]);
    const list = useRef<ComponentRef<typeof ScrollView>>(null);
    const { filtering } = model;
    const searched = matchingCategories(categories, query);
    const visible = filtering ? onlySelected(searched, model.selected) : searched;
    const allExpanded =
        filtering || (visible.length > 0 && visible.every(({ name }) => expanded.includes(name)));

    const search = (text: string) => {
        setQuery(text);
        setExpanded(
            text.trim() ? matchingCategories(categories, text).map(({ name }) => name) : [],
        );
        list.current?.scrollTo({ y: 0, animated: false });
    };

    const toggleCategory = (name: string) =>
        setExpanded((open) =>
            open.includes(name) ? open.filter((category) => category !== name) : [...open, name],
        );

    return (
        <>
            <View style={styles.toolbar}>
                <View style={styles.searchBox}>
                    <View pointerEvents="none" style={styles.searchIcon}>
                        <Icon name="search" color={colors.muted} size={18} />
                    </View>
                    <FormField
                        style={styles.searchInput}
                        accessibilityLabel={copy.searchPitfallsLabel}
                        placeholder={copy.searchPitfalls}
                        autoCapitalize="none"
                        autoCorrect={false}
                        enterKeyHint="search"
                        editable={!model.blocked}
                        value={query}
                        onChangeText={search}
                    />
                </View>
                <IconButton
                    label={allExpanded ? copy.collapseAllCategories : copy.expandAllCategories}
                    icon={allExpanded ? 'collapseAll' : 'expandAll'}
                    size={44}
                    disabled={model.blocked || !visible.length || filtering}
                    onPress={() => setExpanded(allExpanded ? [] : visible.map(({ name }) => name))}
                />
                <IconButton
                    label={copy.closePitfalls}
                    icon="close"
                    size={44}
                    disabled={model.blocked}
                    onPress={model.motion.close}
                />
            </View>
            <ScrollView
                ref={list}
                style={styles.list}
                contentContainerStyle={styles.listContent}
                keyboardShouldPersistTaps="handled"
            >
                {!visible.length && (
                    <Text accessibilityLiveRegion="polite" style={styles.emptyCatalog}>
                        {copy.noMatchingPitfalls}
                    </Text>
                )}
                {visible.map((category) => (
                    <PitfallCategory
                        key={category.name}
                        category={category}
                        expanded={filtering || expanded.includes(category.name)}
                        onPress={() => toggleCategory(category.name)}
                        model={model}
                    />
                ))}
            </ScrollView>
        </>
    );
}
