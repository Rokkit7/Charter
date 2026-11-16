import type { Taxonomy } from './taxonomy';
import type { ImageRecord, LabelingState } from './labeling';
import { parseSavedState } from './labeling';
import type { WorkspaceSnapshot } from './workspace';

export function validateWorkspaceState(
    state: LabelingState,
    images: ImageRecord[],
    taxonomies: Taxonomy[],
) {
    if (
        !taxonomies.some((t) => t.id === state.activeTaxonomy) ||
        state.decisions.some(
            (d) =>
                !images.some((i) => i.id === d.image_id) ||
                (d.taxonomy_id !== null &&
                    !taxonomies.some(
                        (t) =>
                            t.id === d.taxonomy_id &&
                            t.version === d.taxonomy_version &&
                            d.pitfall_ids.every((id) => t.entries.some((p) => p.id === id)),
                    )),
        )
    )
        throw new Error('Saved progress does not match this workspace or taxonomy catalog.');
}

export function parseSnapshot(input: unknown): WorkspaceSnapshot {
    const value = input as WorkspaceSnapshot;
    if (
        !value ||
        !value.account ||
        typeof value.account.id !== 'string' ||
        typeof value.account.email !== 'string' ||
        !['admin', 'labeler'].includes(value.account.role) ||
        !value.dataset ||
        typeof value.dataset.id !== 'string' ||
        typeof value.dataset.name !== 'string' ||
        typeof value.dataset.revision !== 'string' ||
        !Number.isSafeInteger(value.revision) ||
        value.revision < 0 ||
        !Array.isArray(value.images) ||
        value.images.some(
            (i) =>
                !i ||
                typeof i.id !== 'string' ||
                typeof i.file_name !== 'string' ||
                typeof i.title !== 'string' ||
                !/^[^/\\]+$/.test(i.title) ||
                typeof i.url !== 'string' ||
                !/^\/api\/images\/[a-f0-9]{64}$/.test(i.url),
        )
    )
        throw new Error('The server returned an invalid workspace.');
    if (
        !Array.isArray(value.taxonomies) ||
        !value.taxonomies.length ||
        value.taxonomies.some(
            (t) =>
                !t ||
                typeof t.id !== 'string' ||
                typeof t.name !== 'string' ||
                typeof t.version !== 'string' ||
                !Array.isArray(t.entries) ||
                t.entries.some(
                    (p) =>
                        !p ||
                        typeof p.id !== 'string' ||
                        typeof p.label !== 'string' ||
                        typeof p.category !== 'string',
                ) ||
                new Set(t.entries.map((p) => p.id)).size !== t.entries.length,
        )
    )
        throw new Error('The server returned an invalid taxonomy catalog.');
    const state = parseSavedState(JSON.stringify(value.state));
    if (new Set(value.images.map((i) => i.id)).size !== value.images.length)
        throw new Error('The server returned duplicate image IDs.');
    validateWorkspaceState(state, value.images, value.taxonomies);
    return { ...value, state };
}
