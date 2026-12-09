import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { copy } from '@/content/en';
import { parseManifest, type ReviewEntry } from '@/domain/label-review';
import { useLabeling } from '@/providers/labeling-provider';

export type ReviewScope = 'mine' | 'team';

type ReviewResult = {
    key: string;
    entries: ReviewEntry[];
    emails: Map<string, string>;
    error: string;
};

const noEntries: ReviewEntry[] = [];

/** Loads the exact manifest an export would contain, so the page shows what the file will say. */
export function useLabelReview(scope: ReviewScope) {
    const workspace = useLabeling();
    const { images, taxonomies } = workspace;
    const decisionCount = workspace.state.decisions.length;
    const [attempt, setAttempt] = useState(0);
    const [result, setResult] = useState<ReviewResult | null>(null);
    // A new key (scope, saved decisions or retry) means the current result is stale.
    const key = `${scope}:${decisionCount}:${attempt}`;

    /** Names are a nicety: without them reviewers are still told apart by number. */
    const loadEmails = async () => {
        try {
            return new Map(
                (await workspace.listAccounts()).map((person) => [person.id, person.email]),
            );
        } catch {
            return new Map<string, string>();
        }
    };
    const fetchReview = useEffectEvent(async (loadKey: string): Promise<ReviewResult> => {
        try {
            const entries = parseManifest(await workspace.manifest(scope === 'team'));
            const emails = scope === 'team' ? await loadEmails() : new Map<string, string>();
            return { key: loadKey, entries, emails, error: '' };
        } catch {
            return { key: loadKey, entries: [], emails: new Map(), error: copy.couldNotLoadLabels };
        }
    });

    useEffect(() => {
        let current = true;
        void fetchReview(key).then((next) => {
            if (current) setResult(next);
        });
        return () => {
            current = false;
        };
    }, [key]);

    // Keep showing the last labels while a newer copy loads, so a revert does not flash the list.
    const loading = !result || (result.key !== key && !!result.error);
    const loaded = result?.entries ?? noEntries;
    const emails = result?.emails;
    const error = loading ? '' : (result?.error ?? '');
    const imageByFile = useMemo(
        () => new Map(images.map((image) => [image.file_name, image])),
        [images],
    );
    // A reverted decision leaves the list at once; the reload only confirms it.
    const decided = workspace.state.decisions;
    const entries = useMemo(() => {
        if (scope === 'team') return loaded;
        const ids = new Set(decided.map((decision) => decision.image_id));
        return loaded.filter((entry) => {
            const image = imageByFile.get(entry.fileName);
            return !image || ids.has(image.id);
        });
    }, [scope, loaded, decided, imageByFile]);
    const reviewerNames = useMemo(() => {
        const order = [...new Set(entries.flatMap((entry) => entry.accountId ?? []))];
        return new Map(
            order.map((id, index) => [id, emails?.get(id) ?? copy.reviewerNumber(index + 1)]),
        );
    }, [entries, emails]);

    return {
        entries,
        loading,
        error,
        taxonomies,
        imageFor: (fileName: string) => imageByFile.get(fileName),
        reviewerName: (accountId = '') => reviewerNames.get(accountId) ?? copy.reviewerNumber(0),
        reload: () => setAttempt((value) => value + 1),
    };
}
export type LabelReview = ReturnType<typeof useLabelReview>;
