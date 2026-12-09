import type { Label } from './labeling.ts';
import type { Taxonomy } from './taxonomy.ts';

/** One line of an exported manifest. Team manifests also say who made the decision and when. */
export type ReviewEntry = {
    fileName: string;
    label: Label;
    highQuality: boolean;
    taxonomyId: string | null;
    taxonomyVersion: string | null;
    pitfallIds: string[];
    accountId?: string;
    updatedAt?: string;
};

/** The one outcome a decision amounts to; it drives the colors and filters of the review pages. */
export type Verdict = 'chart' | 'high_quality' | 'pitfalls' | 'no_chart';
export const verdicts: readonly Verdict[] = ['chart', 'high_quality', 'pitfalls', 'no_chart'];

export function verdictOf(entry: ReviewEntry): Verdict {
    if (entry.label === 'no_chart') return 'no_chart';
    if (entry.highQuality) return 'high_quality';
    return entry.pitfallIds.length ? 'pitfalls' : 'chart';
}

export type VerdictCounts = Record<Verdict, number>;

export function countVerdicts(entries: ReviewEntry[]): VerdictCounts {
    const counts: VerdictCounts = { chart: 0, high_quality: 0, pitfalls: 0, no_chart: 0 };
    for (const entry of entries) counts[verdictOf(entry)]++;
    return counts;
}

/** Reads the JSONL the server or the local workspace exports, one JSON object per line. */
export function parseManifest(text: string): ReviewEntry[] {
    return text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, index) => {
            try {
                return toEntry(JSON.parse(line));
            } catch {
                throw new Error(`Line ${index + 1} of the manifest is not a valid label.`);
            }
        });
}

function toEntry(row: Record<string, unknown>): ReviewEntry {
    if (typeof row.file_name !== 'string') throw new Error('Missing file name.');
    if (row.label !== 'chart' && row.label !== 'no_chart') throw new Error('Unknown label.');
    return {
        fileName: row.file_name,
        label: row.label,
        highQuality: row.high_quality === true,
        taxonomyId: typeof row.taxonomy_id === 'string' ? row.taxonomy_id : null,
        taxonomyVersion: typeof row.taxonomy_version === 'string' ? row.taxonomy_version : null,
        pitfallIds: Array.isArray(row.pitfall_ids)
            ? row.pitfall_ids.filter((id): id is string => typeof id === 'string')
            : [],
        accountId: typeof row.account_id === 'string' ? row.account_id : undefined,
        updatedAt: typeof row.updated_at === 'string' ? row.updated_at : undefined,
    };
}

/** All reviewers' decisions on one image, which is how a team review compares them. */
export type ImageReview = {
    fileName: string;
    entries: ReviewEntry[];
    /** Reviewers split between chart and no chart. */
    disagree: boolean;
};

export function groupByImage(entries: ReviewEntry[]): ImageReview[] {
    const groups = new Map<string, ReviewEntry[]>();
    for (const entry of entries) {
        const group = groups.get(entry.fileName);
        if (group) group.push(entry);
        else groups.set(entry.fileName, [entry]);
    }
    return Array.from(groups, ([fileName, group]) => ({
        fileName,
        entries: group,
        disagree: new Set(group.map((entry) => entry.label)).size > 1,
    }));
}

export type ResolvedPitfall = { id: string; label: string; category: string };

/** Looks pitfall ids up in the taxonomy they were recorded with; unknown ids keep their raw id. */
export function resolvePitfalls(entry: ReviewEntry, taxonomies: Taxonomy[]): ResolvedPitfall[] {
    const taxonomy = taxonomies.find((candidate) => candidate.id === entry.taxonomyId);
    return entry.pitfallIds.map((id) => {
        const found = taxonomy?.entries.find((pitfall) => pitfall.id === id);
        return found ?? { id, label: id, category: '' };
    });
}

/**
 * How a review list is ordered: the dataset's image order either way round, or by "outcome",
 * which groups by verdict (or puts disagreements first for teams).
 */
export type SortKey = 'order' | 'order-desc' | 'outcome';

const baseName = (fileName: string) => fileName.split('/').pop() ?? fileName;
const byName = (a: string, b: string) =>
    baseName(a).localeCompare(baseName(b), undefined, { numeric: true });

export function sortEntries(entries: ReviewEntry[], key: SortKey): ReviewEntry[] {
    if (key === 'order') return entries;
    if (key === 'order-desc') return [...entries].reverse();
    const rank = (entry: ReviewEntry) => verdicts.indexOf(verdictOf(entry));
    return [...entries].sort((a, b) => rank(a) - rank(b) || byName(a.fileName, b.fileName));
}

export function sortReviews(reviews: ImageReview[], key: SortKey): ImageReview[] {
    if (key === 'order') return reviews;
    if (key === 'order-desc') return [...reviews].reverse();
    return [...reviews].sort(
        (a, b) => Number(b.disagree) - Number(a.disagree) || byName(a.fileName, b.fileName),
    );
}
