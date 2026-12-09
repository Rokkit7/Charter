import type { Decision, ImageRecord, LabelingState } from './labeling.ts';
import { recordDecision, revertDecision, undoDecision } from './labeling.ts';
import type { Taxonomy } from './taxonomy.ts';

export type Account = { id: string; email: string; role: 'admin' | 'labeler' };
export type Dataset = { id: string; name: string; revision: string };
export type WorkspaceImage = ImageRecord & { title: string; url: string };
export type WorkspaceSnapshot = {
    account: Account;
    dataset: Dataset | null;
    revision: number;
    state: LabelingState;
    images: WorkspaceImage[];
    taxonomies: Taxonomy[];
};
export type WorkspaceCommand = {
    operation_id: string;
    expected_revision: number;
    expected_account_id?: string;
} & (
    | { type: 'decision'; decision: Decision }
    | { type: 'undo' }
    | { type: 'revert'; image_id: string }
    | { type: 'taxonomy'; taxonomy_id: string }
);

/** The one definition of what a command does to the labeling state, shared by every workspace. */
export function applyCommandToState(
    state: LabelingState,
    command: WorkspaceCommand,
): LabelingState {
    switch (command.type) {
        case 'decision':
            return recordDecision(state, command.decision);
        case 'undo':
            return undoDecision(state);
        case 'revert':
            return revertDecision(state, command.image_id);
        case 'taxonomy':
            return { ...state, activeTaxonomy: command.taxonomy_id };
    }
}
export type ApiErrorBody = {
    error: { code: string; message: string };
    snapshot?: WorkspaceSnapshot;
};
