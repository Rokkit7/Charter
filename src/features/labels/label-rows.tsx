import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { DisplayImage } from '@/application/display-image';
import { Icon } from '@/components/icon';
import { Button } from '@/components/labeling/controls';
import { copy } from '@/content/en';
import {
    resolvePitfalls,
    verdictOf,
    type ImageReview,
    type ReviewEntry,
} from '@/domain/label-review';
import type { Taxonomy } from '@/domain/taxonomy';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { AccountAvatar } from '../accounts/account-identity';
import { createStyles } from './labels-screen.styles';
import { VerdictMark } from './verdict-mark';
import { verdictStyle, washStyle } from './verdict-style';

const baseName = (fileName: string) => fileName.split('/').pop() ?? fileName;
const hasPitfalls = (entry: ReviewEntry) => entry.pitfallIds.length > 0;

function Thumbnail({ image }: { image?: DisplayImage }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    return (
        <View aria-hidden style={styles.thumb}>
            {image ? (
                <Image
                    source={image.source}
                    recyclingKey={image.id}
                    cachePolicy="memory-disk"
                    contentFit="contain"
                    style={styles.thumbImage}
                />
            ) : (
                <Icon name="labels" color={colors.muted} size={22} />
            )}
        </View>
    );
}

function PitfallList({ entry, taxonomies }: { entry: ReviewEntry; taxonomies: Taxonomy[] }) {
    const styles = useThemedStyles(createStyles);
    const taxonomy = taxonomies.find((candidate) => candidate.id === entry.taxonomyId);
    return (
        <>
            {resolvePitfalls(entry, taxonomies).map((pitfall) => (
                <View key={pitfall.id} style={styles.pitfall}>
                    <Text style={styles.pitfallLabel}>{pitfall.label}</Text>
                    {!!pitfall.category && (
                        <Text style={styles.pitfallCategory}>{pitfall.category}</Text>
                    )}
                </View>
            ))}
            {taxonomy && (
                <Text
                    style={styles.cardMeta}
                >{`${taxonomy.name} ${entry.taxonomyVersion ?? ''}`}</Text>
            )}
        </>
    );
}

function Chevron({ open }: { open: boolean }) {
    const { colors } = useTheme();
    return <Icon name={open ? 'chevronDown' : 'chevronRight'} color={colors.muted} size={18} />;
}

function Preview({ image }: { image?: DisplayImage }) {
    const styles = useThemedStyles(createStyles);
    if (!image) return null;
    return (
        <View aria-hidden style={styles.preview}>
            <Image
                source={image.source}
                recyclingKey={image.id}
                cachePolicy="memory-disk"
                contentFit="contain"
                style={styles.thumbImage}
            />
        </View>
    );
}

/** The tick circle shown in front of a row while picking several to revert. */
function SelectMark({ selected }: { selected: boolean }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    return (
        <View aria-hidden style={[styles.selectMark, selected && styles.selectMarkOn]}>
            {selected && <Icon name="check" color={colors.onPrimary} size={16} />}
        </View>
    );
}

export type RowSelection = {
    active: boolean;
    selected: boolean;
    onToggle: () => void;
    onStart: () => void;
};

/** What tapping or long-pressing a row does: pick it while selecting, otherwise open it. */
function entryPressProps(
    selection: RowSelection,
    title: string,
    open: boolean,
    toggleOpen: () => void,
) {
    if (selection.active)
        return {
            accessibilityRole: 'checkbox' as const,
            accessibilityLabel: copy.selectChart(title),
            'aria-checked': selection.selected,
            onPress: selection.onToggle,
        };
    return {
        accessibilityRole: 'button' as const,
        accessibilityLabel: copy.showDetails(title),
        'aria-expanded': open,
        onPress: toggleOpen,
        onLongPress: selection.onStart,
    };
}

function EntryDetails({
    entry,
    image,
    taxonomies,
    onRevert,
}: {
    entry: ReviewEntry;
    image?: DisplayImage;
    taxonomies: Taxonomy[];
    onRevert: (image: DisplayImage) => void;
}) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.details}>
            <Preview image={image} />
            <PitfallList entry={entry} taxonomies={taxonomies} />
            {image && (
                <>
                    <Text style={styles.cardMeta}>{copy.revertDecisionHint}</Text>
                    <Button tone="secondary" onPress={() => onRevert(image)}>
                        {copy.revertDecision}
                    </Button>
                </>
            )}
        </View>
    );
}

/** One of my own decisions: it opens to show the chart, its pitfalls and the way to revert it. */
export function EntryRow({
    entry,
    image,
    taxonomies,
    selection,
    onRevert,
}: {
    entry: ReviewEntry;
    image?: DisplayImage;
    taxonomies: Taxonomy[];
    selection: RowSelection;
    onRevert: (image: DisplayImage) => void;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const [open, setOpen] = useState(false);
    const title = image?.title ?? baseName(entry.fileName);
    const { active, selected } = selection;
    const press = entryPressProps(selection, title, open, () => setOpen((value) => !value));
    return (
        <View
            style={[
                styles.row,
                washStyle(verdictStyle(verdictOf(entry), colors).color),
                selected && styles.rowSelected,
            ]}
        >
            <Pressable
                {...press}
                style={({ pressed }) => [styles.cardRow, pressed && styles.cardPressed]}
            >
                {active && <SelectMark selected={selected} />}
                <Thumbnail image={image} />
                <View style={styles.cardText}>
                    <Text numberOfLines={1} style={styles.cardTitle}>
                        {title}
                    </Text>
                    <VerdictMark
                        verdict={verdictOf(entry)}
                        pitfallCount={entry.pitfallIds.length}
                    />
                </View>
                {!active && <Chevron open={open} />}
            </Pressable>
            {open && !active && (
                <EntryDetails
                    entry={entry}
                    image={image}
                    taxonomies={taxonomies}
                    onRevert={onRevert}
                />
            )}
        </View>
    );
}

export function ImageReviewRow({
    review,
    image,
    taxonomies,
    reviewerName,
}: {
    review: ImageReview;
    image?: DisplayImage;
    taxonomies: Taxonomy[];
    reviewerName: (accountId?: string) => string;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const [open, setOpen] = useState(false);
    const title = image?.title ?? baseName(review.fileName);
    const expandable = review.entries.some(hasPitfalls);
    return (
        <View style={[styles.row, review.disagree && washStyle(colors.red)]}>
            <Pressable
                accessibilityRole={expandable ? 'button' : undefined}
                accessibilityLabel={expandable ? copy.showPitfalls(title) : undefined}
                aria-expanded={expandable ? open : undefined}
                accessible={expandable}
                disabled={!expandable}
                onPress={() => setOpen((value) => !value)}
                style={({ pressed }) => [styles.cardRow, pressed && styles.cardPressed]}
            >
                <Thumbnail image={image} />
                <View style={styles.cardText}>
                    <Text numberOfLines={1} style={styles.cardTitle}>
                        {title}
                    </Text>
                    {review.disagree && (
                        <View style={styles.mark}>
                            <Icon name="pitfalls" color={colors.red} size={15} />
                            <Text style={[styles.markText, { color: colors.red }]}>
                                {copy.disagree}
                            </Text>
                        </View>
                    )}
                </View>
                {expandable && <Chevron open={open} />}
            </Pressable>
            <View style={styles.reviewers}>
                {review.entries.map((entry) => (
                    <View key={entry.accountId ?? entry.fileName} style={styles.reviewer}>
                        <AccountAvatar email={reviewerName(entry.accountId)} size={28} />
                        <Text numberOfLines={1} style={styles.reviewerName}>
                            {reviewerName(entry.accountId)}
                        </Text>
                        <VerdictMark
                            verdict={verdictOf(entry)}
                            pitfallCount={entry.pitfallIds.length}
                        />
                    </View>
                ))}
            </View>
            {open && (
                <View style={styles.details}>
                    {review.entries.filter(hasPitfalls).map((entry) => (
                        <View key={entry.accountId} style={styles.detailGroup}>
                            <Text style={styles.detailTitle}>{reviewerName(entry.accountId)}</Text>
                            <PitfallList entry={entry} taxonomies={taxonomies} />
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}
