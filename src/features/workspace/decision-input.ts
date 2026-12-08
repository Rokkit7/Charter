import type { Taxonomy } from '@/data/taxonomies';
import type { Decision, Label } from '@/domain/labeling';

export type PitfallSelection = { taxonomy: Taxonomy; ids: string[] };

const randomPart = () => Math.random().toString(36).slice(2);

/** Unique per user action, so a retried save never creates a second label. */
export const newOperationId = () => `${Date.now()}-${randomPart()}-${randomPart()}`;

export function isValidPitfallSelection({ taxonomy, ids }: PitfallSelection) {
    const isKnownPitfall = (id: string) => taxonomy.entries.some((entry) => entry.id === id);
    return ids.length > 0 && ids.every(isKnownPitfall);
}

export function buildDecision(
    imageId: string,
    label: Label,
    highQuality: boolean,
    operationId: string,
    pitfalls?: PitfallSelection,
): Decision {
    return {
        image_id: imageId,
        label,
        high_quality: highQuality,
        taxonomy_id: pitfalls?.taxonomy.id ?? null,
        taxonomy_version: pitfalls?.taxonomy.version ?? null,
        pitfall_ids: pitfalls?.ids ?? [],
        operation_id: operationId,
        updated_at: new Date().toISOString(),
    };
}
