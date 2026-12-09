import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import {
    countVerdicts,
    groupByImage,
    sortEntries,
    sortReviews,
    type SortKey,
    verdictOf,
    verdicts,
    type ImageReview,
    type VerdictCounts,
    type ReviewEntry,
    type Verdict,
} from '@/domain/label-review';
import { useLabeling } from '@/providers/labeling-provider';
import { BarAction, FilterChips, SegmentedControl, SelectionBar, SortMenu } from './label-controls';
import { LabelList } from './label-list';
import { EntryRow, ImageReviewRow, type RowSelection } from './label-rows';
import { RevertSelectionFooter } from './revert-selection-footer';
import { useBulkSelection, type BulkSelection } from './use-bulk-selection';
import { LabelSummary } from './label-summary';
import { verdictStyle } from './verdict-style';
import { useTheme } from '@/providers/theme-provider';
import { useLabelReview, type LabelReview, type ReviewScope } from './use-label-review';

const goBack = () => router.dismissTo(routes.settings);

type ScopeSwitch = { scope: ReviewScope; onChange: (scope: ReviewScope) => void } | null;

function ScopeControl({ scopeSwitch }: { scopeSwitch: ScopeSwitch }) {
    if (!scopeSwitch) return null;
    return (
        <SegmentedControl
            label={copy.labelScope}
            value={scopeSwitch.scope}
            onChange={scopeSwitch.onChange}
            options={[
                { id: 'mine', label: copy.myLabels },
                { id: 'team', label: copy.teamLabels },
            ]}
        />
    );
}

const sortOptions = [
    { id: 'order', label: copy.sortOrder },
    { id: 'order-desc', label: copy.sortOrderReversed },
] as const;

type MyLabelsControlsProps = {
    scopeSwitch: ScopeSwitch;
    review: LabelReview;
    counts: VerdictCounts;
    shown: ReviewEntry[];
    filter: Verdict[];
    onFilter: (filter: Verdict[]) => void;
    sort: SortKey;
    onSort: (sort: SortKey) => void;
    selection: BulkSelection;
};

/** Everything above my list: scope tabs, overview, filters, and sort or selection controls. */
function MyLabelsControls({
    scopeSwitch,
    review,
    counts,
    shown,
    filter,
    onFilter,
    sort,
    onSort,
    selection,
}: MyLabelsControlsProps) {
    const { colors } = useTheme();
    const showSummary = !review.loading && review.entries.length > 0;
    return (
        <>
            <ScopeControl scopeSwitch={scopeSwitch} />
            {showSummary && (
                <>
                    <LabelSummary
                        tiles={[{ value: review.entries.length, label: copy.statLabels }]}
                        counts={counts}
                    />
                    <FilterChips
                        label={copy.labelsFilter}
                        allLabel={copy.filterAll}
                        allCount={review.entries.length}
                        selected={filter}
                        onChange={onFilter}
                        options={verdicts.map((verdict) => ({
                            id: verdict,
                            label: verdictStyle(verdict, colors).label,
                            color: verdictStyle(verdict, colors).color,
                            count: counts[verdict],
                        }))}
                    />
                    {selection.selecting ? (
                        <SelectionBar
                            count={selection.picked.length}
                            total={shown.length}
                            onCancel={selection.cancel}
                            onPickAll={() =>
                                selection.pickAll(shown.map((entry) => entry.fileName))
                            }
                            onClear={selection.clear}
                        />
                    ) : (
                        <SortMenu
                            label={copy.sortBy}
                            value={sort}
                            onChange={onSort}
                            options={[...sortOptions, { id: 'outcome', label: copy.sortOutcome }]}
                            trailing={
                                <BarAction
                                    label={copy.selectCharts}
                                    icon="check"
                                    onPress={() => selection.start()}
                                />
                            }
                        />
                    )}
                </>
            )}
        </>
    );
}

function MyLabels({ scopeSwitch }: { scopeSwitch: ScopeSwitch }) {
    const review = useLabelReview('mine');
    const { revert } = useLabeling();
    const selection = useBulkSelection();
    const [filter, setFilter] = useState<Verdict[]>([]);
    const [sort, setSort] = useState<SortKey>('order');
    const counts = useMemo(() => countVerdicts(review.entries), [review.entries]);
    const shown = useMemo(
        () =>
            sortEntries(
                review.entries.filter(
                    (entry) => !filter.length || filter.includes(verdictOf(entry)),
                ),
                sort,
            ),
        [review.entries, filter, sort],
    );
    const revertPicked = () => {
        const ids = selection.picked.flatMap((fileName) => review.imageFor(fileName)?.id ?? []);
        void revert(ids);
        selection.cancel();
    };
    const rowSelection = (entry: ReviewEntry): RowSelection => ({
        active: selection.selecting,
        selected: selection.isPicked(entry.fileName),
        onToggle: () => selection.toggle(entry.fileName),
        onStart: () => selection.start(entry.fileName),
    });
    return (
        <LabelList<ReviewEntry>
            team={false}
            review={review}
            onBack={goBack}
            data={shown}
            keyExtractor={(entry) => entry.fileName}
            renderItem={(entry) => (
                <EntryRow
                    entry={entry}
                    image={review.imageFor(entry.fileName)}
                    taxonomies={review.taxonomies}
                    selection={rowSelection(entry)}
                    onRevert={(image) => void revert([image.id])}
                />
            )}
            footer={
                selection.selecting ? (
                    <RevertSelectionFooter
                        count={selection.picked.length}
                        onConfirm={revertPicked}
                    />
                ) : undefined
            }
            controls={
                <MyLabelsControls
                    scopeSwitch={scopeSwitch}
                    review={review}
                    counts={counts}
                    shown={shown}
                    filter={filter}
                    onFilter={setFilter}
                    sort={sort}
                    onSort={setSort}
                    selection={selection}
                />
            }
        />
    );
}

type TeamFilter = 'disagree' | 'single';

const matchesTeamFilter = (review: ImageReview, filter: TeamFilter) =>
    filter === 'disagree' ? review.disagree : review.entries.length === 1;

const filterReviews = (reviews: ImageReview[], filters: TeamFilter[]) =>
    reviews.filter(
        (review) => !filters.length || filters.some((filter) => matchesTeamFilter(review, filter)),
    );

function TeamLabels({ scopeSwitch }: { scopeSwitch: ScopeSwitch }) {
    const review = useLabelReview('team');
    const [filter, setFilter] = useState<TeamFilter[]>([]);
    const [sort, setSort] = useState<SortKey>('order');
    const reviews = useMemo(() => groupByImage(review.entries), [review.entries]);
    const counts = useMemo(() => countVerdicts(review.entries), [review.entries]);
    const reviewerCount = new Set(review.entries.map((entry) => entry.accountId)).size;
    const disagreements = reviews.filter((item) => item.disagree).length;
    const single = reviews.filter((item) => item.entries.length === 1).length;
    const showSummary = !review.loading && review.entries.length > 0;
    return (
        <LabelList<ImageReview>
            team
            review={review}
            onBack={goBack}
            data={sortReviews(filterReviews(reviews, filter), sort)}
            keyExtractor={(item) => item.fileName}
            renderItem={(item) => (
                <ImageReviewRow
                    review={item}
                    image={review.imageFor(item.fileName)}
                    taxonomies={review.taxonomies}
                    reviewerName={review.reviewerName}
                />
            )}
            controls={
                <>
                    <ScopeControl scopeSwitch={scopeSwitch} />
                    {showSummary && (
                        <>
                            <LabelSummary
                                tiles={[
                                    { value: reviews.length, label: copy.statImages },
                                    { value: reviewerCount, label: copy.statReviewers },
                                    { value: disagreements, label: copy.statDisagreements },
                                ]}
                                counts={counts}
                            />
                            <FilterChips
                                label={copy.labelsFilter}
                                allLabel={copy.filterAll}
                                allCount={reviews.length}
                                selected={filter}
                                onChange={setFilter}
                                options={[
                                    {
                                        id: 'disagree',
                                        label: copy.filterDisagreements,
                                        count: disagreements,
                                    },
                                    {
                                        id: 'single',
                                        label: copy.filterSingleReviewer,
                                        count: single,
                                    },
                                ]}
                            />
                            <SortMenu
                                label={copy.sortBy}
                                value={sort}
                                onChange={setSort}
                                options={[
                                    ...sortOptions,
                                    { id: 'outcome', label: copy.sortDisagreements },
                                ]}
                            />
                        </>
                    )}
                </>
            }
        />
    );
}

export default function LabelsScreen() {
    const { account, mode } = useLabeling();
    const [scope, setScope] = useState<ReviewScope>('mine');
    const canReviewTeam = mode === 'server' && account?.role === 'admin';
    const scopeSwitch: ScopeSwitch = canReviewTeam ? { scope, onChange: setScope } : null;
    return canReviewTeam && scope === 'team' ? (
        <TeamLabels key="team" scopeSwitch={scopeSwitch} />
    ) : (
        <MyLabels key="mine" scopeSwitch={scopeSwitch} />
    );
}
