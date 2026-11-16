import type { Decision, ImageRecord, LabelingState } from './labeling';
import type { Taxonomy } from './taxonomy';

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
    | { type: 'taxonomy'; taxonomy_id: string }
);
export type ApiErrorBody = {
    error: { code: string; message: string };
    snapshot?: WorkspaceSnapshot;
};
