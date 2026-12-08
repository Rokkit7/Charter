import type { Account, Dataset, WorkspaceCommand } from '@/domain/workspace';
import type { DisplayImage } from '@/application/display-image';
import type { LabelingState } from '@/domain/labeling';
import type { Taxonomy } from '@/domain/taxonomy';

export type WorkspaceData = {
    state: LabelingState;
    images: DisplayImage[];
    revision: number;
    account: Account | null;
    dataset: Dataset | null;
    taxonomies: Taxonomy[];
};

export interface WorkspaceGateway {
    readonly kind: 'local' | 'server';

    load(): Promise<WorkspaceData>;

    execute(command: WorkspaceCommand): Promise<WorkspaceData>;

    manifest(team?: boolean): Promise<string>;

    logout(): Promise<void>;

    dispose(): void;
}

export class WorkspaceError extends Error {
    code: string;

    constructor(code: string, message: string) {
        super(message);
        this.code = code;
    }
}

/** Failures that are not workspace errors come from local storage. */
export const errorCodeOf = (cause: unknown) =>
    cause instanceof WorkspaceError ? cause.code : 'storage';

export const isUnauthorized = (cause: unknown) => errorCodeOf(cause) === 'unauthorized';
