import { serverCopy } from '../content/en.ts';
import { taxonomies } from '../../../src/data/taxonomies.ts';
import type {
    Account,
    WorkspaceCommand,
    WorkspaceSnapshot,
} from '../../../src/domain/workspace.ts';
import type { Decision } from '../../../src/domain/labeling.ts';
import { exportManifest, validateDecision } from '../../../src/domain/labeling.ts';
import { applyCommandToState } from '../../../src/domain/workspace.ts';
import { requireValue, ServiceError } from '../errors.ts';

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

    deleteDecision(accountId: string, datasetId: string, imageId: string): void;

    setRereview(accountId: string, datasetId: string, imageIds: string[]): void;

    setTaxonomy(accountId: string, taxonomyId: string): void;

    advance(accountId: string, datasetId: string): void;

    image(id: string): StoredImage | undefined;

    teamExport(datasetId: string): string;
}

export function parseCommand(input: unknown): WorkspaceCommand {
    requireValue(input && typeof input === 'object', serverCopy.aCommandIsRequired);
    const value = input as Record<string, unknown>;
    requireValue(
        typeof value.operation_id === 'string' && /^[\w-]{8,120}$/.test(value.operation_id),
        serverCopy.invalidOperationID,
    );
    requireValue(
        Number.isSafeInteger(value.expected_revision) && (value.expected_revision as number) >= 0,
        serverCopy.invalidRevision,
    );
    requireValue(
        value.expected_account_id === undefined || typeof value.expected_account_id === 'string',
        serverCopy.invalidExpectedAccount,
    );
    const base = {
        operation_id: value.operation_id,
        expected_revision: value.expected_revision as number,
        ...(value.expected_account_id
            ? { expected_account_id: value.expected_account_id as string }
            : {}),
    };
    if (value.type === 'undo') return { ...base, type: 'undo' };
    if (value.type === 'revert') {
        requireValue(typeof value.image_id === 'string', serverCopy.invalidDecision);
        return { ...base, type: 'revert', image_id: value.image_id };
    }
    if (value.type === 'taxonomy') {
        requireValue(
            typeof value.taxonomy_id === 'string' &&
                taxonomies.some((t) => t.id === value.taxonomy_id),
            serverCopy.unknownTaxonomy,
        );
        return { ...base, type: 'taxonomy', taxonomy_id: value.taxonomy_id };
    }
    requireValue(
        value.type === 'decision' && value.decision && typeof value.decision === 'object',
        serverCopy.unknownCommand,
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
        serverCopy.invalidDecision,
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
        throw new ServiceError(400, 'validation', serverCopy.invalidLabelQualityFlagOrTaxonomy);
    }
    if (d.pitfall_ids.length)
        requireValue(
            taxonomies.some(
                (t) =>
                    t.id === d.taxonomy_id &&
                    t.version === d.taxonomy_version &&
                    d.pitfall_ids.every((id) => t.entries.some((p) => p.id === id)),
            ),
            serverCopy.pitfallsDoNotBelongToThis,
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
            throw new ServiceError(409, 'account_changed', serverCopy.theSignedInAccountChangedIn);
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
                        serverCopy.thisOperationIDHasAlreadyBeen,
                    );
                return snapshot;
            }
            if (
                snapshot.dataset?.id !== datasetId ||
                snapshot.revision !== command.expected_revision
            )
                throw new ServiceError(
                    409,
                    'revision_conflict',
                    serverCopy.theWorkspaceChangedOnAnotherDevice,
                );
            this.apply(account, datasetId, snapshot, command);
            this.repository.advance(account.id, datasetId);
            this.repository.saveOperation(account.id, datasetId, command);
            return this.repository.snapshot(account);
        });
    }

    private apply(
        account: Account,
        datasetId: string,
        snapshot: WorkspaceSnapshot,
        command: WorkspaceCommand,
    ) {
        if (command.type === 'taxonomy') {
            this.repository.setTaxonomy(account.id, command.taxonomy_id);
            return;
        }
        if (command.type === 'decision' || command.type === 'revert') {
            const imageId =
                command.type === 'decision' ? command.decision.image_id : command.image_id;
            requireValue(
                snapshot.images.some((image) => image.id === imageId),
                serverCopy.imageDoesNotBelongToThis,
            );
        }
        let next;
        try {
            next = applyCommandToState(snapshot.state, command);
        } catch {
            throw new ServiceError(
                409,
                'invalid_state',
                serverCopy.theWorkspaceChangedOnAnotherDevice,
            );
        }
        if (command.type === 'decision') {
            const decision = next.decisions.find((d) => d.image_id === command.decision.image_id)!;
            this.repository.saveDecision(
                account.id,
                datasetId,
                { ...decision, updated_at: new Date().toISOString() },
                snapshot.revision + 1,
            );
        } else if (command.type === 'revert')
            this.repository.deleteDecision(account.id, datasetId, command.image_id);
        else this.repository.undo(account.id, datasetId);
        this.repository.setRereview(account.id, datasetId, next.rereview);
    }

    export(account: Account) {
        const snapshot = this.snapshot(account);
        if (!snapshot.dataset)
            throw new ServiceError(409, 'no_dataset', serverCopy.noActiveDatasetHasBeenImported);
        return exportManifest(snapshot.images, snapshot.state);
    }

    teamExport(account: Account) {
        if (account.role !== 'admin')
            throw new ServiceError(
                403,
                'forbidden',
                serverCopy.onlyAdministratorsCanExportTeamLabels,
            );
        const dataset = this.snapshot(account).dataset;
        if (!dataset)
            throw new ServiceError(409, 'no_dataset', serverCopy.noActiveDatasetHasBeenImported);
        return this.repository.teamExport(dataset.id);
    }
}
