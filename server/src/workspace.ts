import { taxonomies } from '../../src/data/taxonomies.ts';
import type { Account, WorkspaceCommand, WorkspaceSnapshot } from '../../src/domain/workspace.ts';
import type { Decision } from '../../src/domain/labeling.ts';
import { exportManifest, validateDecision } from '../../src/domain/labeling.ts';
import { requireValue, ServiceError } from './errors.ts';

export type StoredImage = {
    id: string;
    dataset_id: string;
    file_name: string;
    storage_name: string;
    mime: string;
};

export interface WorkspaceRepository {
    snapshot(account: Account): WorkspaceSnapshot;

    transaction<T>(work: () => T): T;

    operation(
        accountId: string,
        operationId: string,
    ): { payload: string; dataset_id: string } | undefined;

    saveOperation(accountId: string, datasetId: string, command: WorkspaceCommand): void;

    saveDecision(accountId: string, datasetId: string, decision: Decision, sequence: number): void;

    undo(accountId: string, datasetId: string): void;

    setTaxonomy(accountId: string, taxonomyId: string): void;

    advance(accountId: string, datasetId: string): void;

    image(id: string): StoredImage | undefined;

    teamExport(datasetId: string): string;
}

export function parseCommand(input: unknown): WorkspaceCommand {
    requireValue(input && typeof input === 'object', 'A command is required.');
    const value = input as Record<string, unknown>;
    requireValue(
        typeof value.operation_id === 'string' && /^[\w-]{8,120}$/.test(value.operation_id),
        'Invalid operation ID.',
    );
    requireValue(
        Number.isSafeInteger(value.expected_revision) && (value.expected_revision as number) >= 0,
        'Invalid revision.',
    );
    requireValue(
        value.expected_account_id === undefined || typeof value.expected_account_id === 'string',
        'Invalid expected account.',
    );
    const base = {
        operation_id: value.operation_id,
        expected_revision: value.expected_revision as number,
        ...(value.expected_account_id
            ? { expected_account_id: value.expected_account_id as string }
            : {}),
    };
    if (value.type === 'undo') return { ...base, type: 'undo' };
    if (value.type === 'taxonomy') {
        requireValue(
            typeof value.taxonomy_id === 'string' &&
                taxonomies.some((t) => t.id === value.taxonomy_id),
            'Unknown taxonomy.',
        );
        return { ...base, type: 'taxonomy', taxonomy_id: value.taxonomy_id };
    }
    requireValue(
        value.type === 'decision' && value.decision && typeof value.decision === 'object',
        'Unknown command.',
    );
    const d = value.decision as Decision;
    requireValue(
        typeof d.image_id === 'string' &&
            typeof d.high_quality === 'boolean' &&
            d.operation_id === value.operation_id &&
            typeof d.updated_at === 'string' &&
            Number.isFinite(Date.parse(d.updated_at)) &&
            Array.isArray(d.pitfall_ids) &&
            d.pitfall_ids.length <= 100 &&
            d.pitfall_ids.every((id) => typeof id === 'string'),
        'Invalid decision.',
    );
    const normalized: Decision = {
        image_id: d.image_id,
        label: d.label,
        high_quality: d.high_quality,
        taxonomy_id: d.taxonomy_id,
        taxonomy_version: d.taxonomy_version,
        pitfall_ids: d.pitfall_ids,
        operation_id: d.operation_id,
        updated_at: d.updated_at,
    };
    try {
        validateDecision(normalized);
    } catch {
        throw new ServiceError(
            400,
            'validation',
            'Invalid label, quality flag, or taxonomy fields.',
        );
    }
    if (d.pitfall_ids.length)
        requireValue(
            taxonomies.some(
                (t) =>
                    t.id === d.taxonomy_id &&
                    t.version === d.taxonomy_version &&
                    d.pitfall_ids.every((id) => t.entries.some((p) => p.id === id)),
            ),
            'Pitfalls do not belong to this taxonomy version.',
        );
    return { ...base, type: 'decision', decision: normalized };
}

export class WorkspaceService {
    private repository: WorkspaceRepository;

    constructor(repository: WorkspaceRepository) {
        this.repository = repository;
    }

    snapshot(account: Account) {
        return this.repository.snapshot(account);
    }

    execute(account: Account, datasetId: string, command: WorkspaceCommand) {
        if (command.expected_account_id && command.expected_account_id !== account.id)
            throw new ServiceError(
                409,
                'account_changed',
                'The signed-in account changed in another tab. Reload before continuing.',
            );
        return this.repository.transaction(() => {
            const snapshot = this.repository.snapshot(account);
            const previous = this.repository.operation(account.id, command.operation_id);
            if (previous) {
                if (
                    previous.dataset_id !== datasetId ||
                    previous.payload !== JSON.stringify(command)
                )
                    throw new ServiceError(
                        409,
                        'operation_conflict',
                        'This operation ID has already been used for a different request.',
                    );
                return snapshot;
            }
            if (
                snapshot.dataset.id !== datasetId ||
                snapshot.revision !== command.expected_revision
            )
                throw new ServiceError(
                    409,
                    'revision_conflict',
                    'The workspace changed on another device. Reload before labeling again.',
                );
            if (command.type === 'decision') {
                requireValue(
                    snapshot.images.some((image) => image.id === command.decision.image_id),
                    'Image does not belong to this dataset.',
                );
                this.repository.saveDecision(
                    account.id,
                    datasetId,
                    {
                        ...command.decision,
                        updated_at: new Date().toISOString(),
                    },
                    snapshot.revision + 1,
                );
            } else if (command.type === 'taxonomy')
                this.repository.setTaxonomy(account.id, command.taxonomy_id);
            else this.repository.undo(account.id, datasetId);
            this.repository.advance(account.id, datasetId);
            this.repository.saveOperation(account.id, datasetId, command);
            return this.repository.snapshot(account);
        });
    }

    export(account: Account) {
        const snapshot = this.snapshot(account);
        return exportManifest(snapshot.images, snapshot.state);
    }

    teamExport(account: Account) {
        if (account.role !== 'admin')
            throw new ServiceError(403, 'forbidden', 'Only administrators can export team labels.');
        return this.repository.teamExport(this.snapshot(account).dataset.id);
    }
}
