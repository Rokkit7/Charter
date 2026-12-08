import { defaultTaxonomyId } from './taxonomy.ts';

export type Label = 'chart' | 'no_chart';
export type ImageRecord = { id: string; file_name: string };
export type Decision = {
    image_id: string;
    label: Label;
    high_quality: boolean;
    taxonomy_id: string | null;
    taxonomy_version: string | null;
    pitfall_ids: string[];
    operation_id: string;
    updated_at: string;
};
export type LabelingState = { version: 1; activeTaxonomy: string; decisions: Decision[] };
export const initialState: LabelingState = {
    version: 1,
    activeTaxonomy: defaultTaxonomyId,
    decisions: [],
};

export function validateDecision(decision: Decision) {
    if (!['chart', 'no_chart'].includes(decision.label)) throw new Error('Invalid label.');
    if (decision.high_quality && decision.label !== 'chart')
        throw new Error('Only charts can be high quality.');
    if (decision.pitfall_ids.length) {
        if (
            decision.label !== 'chart' ||
            decision.high_quality ||
            !decision.taxonomy_id ||
            !decision.taxonomy_version
        )
            throw new Error('Pitfalls require a chart and a taxonomy version.');
        if (new Set(decision.pitfall_ids).size !== decision.pitfall_ids.length)
            throw new Error('Duplicate pitfalls.');
    } else if (decision.taxonomy_id !== null || decision.taxonomy_version !== null) {
        throw new Error('Taxonomy is only recorded for pitfall decisions.');
    }
}

export function recordDecision(state: LabelingState, decision: Decision): LabelingState {
    validateDecision(decision);
    const existing = state.decisions.find((d) => d.operation_id === decision.operation_id);
    if (existing) {
        if (JSON.stringify(existing) !== JSON.stringify(decision))
            throw new Error('Operation ID already used.');
        return state;
    }
    return {
        ...state,
        decisions: [...state.decisions.filter((d) => d.image_id !== decision.image_id), decision],
    };
}

export function undoDecision(state: LabelingState): LabelingState {
    return { ...state, decisions: state.decisions.slice(0, -1) };
}

export function openImages<T extends ImageRecord>(
    images: T[],
    state: LabelingState,
    skipped: string[] = [],
): T[] {
    const closed = new Set([...state.decisions.map((d) => d.image_id), ...skipped]);
    return images.filter((image) => !closed.has(image.id));
}

/** Orders open images: deferred ones go last (in deferral order); a focused image goes first. */
export function orderReviewQueue<T extends ImageRecord>(
    open: T[],
    deferred: string[],
    focusId: string | null,
): T[] {
    const deferredIds = new Set(deferred);
    const openById = new Map(open.map((image) => [image.id, image]));
    const queue = [
        ...open.filter((image) => !deferredIds.has(image.id)),
        ...deferred.flatMap((id) => {
            const image = openById.get(id);
            return image ? [image] : [];
        }),
    ];
    const focused = queue.find((image) => image.id === focusId);
    return focused ? [focused, ...queue.filter((image) => image.id !== focusId)] : queue;
}

export function exportManifest(images: ImageRecord[], state: LabelingState): string {
    const paths = new Map(images.map((image) => [image.id, image.file_name]));
    const lines = state.decisions.map((d) => {
        validateDecision(d);
        if (!paths.has(d.image_id)) throw new Error('Unknown image in saved decisions.');
        return JSON.stringify({
            file_name: paths.get(d.image_id),
            label: d.label,
            high_quality: d.high_quality,
            taxonomy_id: d.taxonomy_id,
            taxonomy_version: d.taxonomy_version,
            pitfall_ids: d.pitfall_ids,
        });
    });
    return lines.length ? lines.join('\n') + '\n' : '';
}

export function parseSavedState(raw: string): LabelingState {
    const state: unknown = JSON.parse(raw);
    if (!state || typeof state !== 'object') throw new Error('Invalid saved progress.');
    const value = state as LabelingState;
    if (
        value.version !== 1 ||
        typeof value.activeTaxonomy !== 'string' ||
        !Array.isArray(value.decisions)
    )
        throw new Error('Unsupported saved progress.');
    const imageIds = new Set<string>();
    const operationIds = new Set<string>();
    for (const d of value.decisions) {
        if (
            !d ||
            typeof d.image_id !== 'string' ||
            typeof d.high_quality !== 'boolean' ||
            typeof d.operation_id !== 'string' ||
            typeof d.updated_at !== 'string' ||
            !Array.isArray(d.pitfall_ids) ||
            !d.pitfall_ids.every((id) => typeof id === 'string') ||
            (d.taxonomy_id !== null && typeof d.taxonomy_id !== 'string') ||
            (d.taxonomy_version !== null && typeof d.taxonomy_version !== 'string')
        )
            throw new Error('Invalid saved decision.');
        validateDecision(d);
        if (imageIds.has(d.image_id) || operationIds.has(d.operation_id))
            throw new Error('Duplicate saved decision.');
        imageIds.add(d.image_id);
        operationIds.add(d.operation_id);
    }
    return value;
}
