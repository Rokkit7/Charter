import type { DatabaseSync } from 'node:sqlite';
import { taxonomies } from '../../src/data/taxonomies.ts';
import type {
    Account,
    Dataset,
    WorkspaceCommand,
    WorkspaceSnapshot,
} from '../../src/domain/workspace.ts';
import type { Decision } from '../../src/domain/labeling.ts';
import { ServiceError } from './errors.ts';
import type { StoredImage, WorkspaceRepository } from './workspace.ts';

export class SqliteWorkspaceRepository implements WorkspaceRepository {
    private db: DatabaseSync;

    constructor(db: DatabaseSync) {
        this.db = db;
    }

    snapshot(account: Account): WorkspaceSnapshot {
        const dataset = this.db
            .prepare('SELECT id,name,revision FROM datasets WHERE active=1')
            .get() as Dataset | undefined;
        if (!dataset)
            throw new ServiceError(
                503,
                'no_dataset',
                'No active dataset. Ask an administrator to import one.',
            );
        const preference = this.db
            .prepare('SELECT taxonomy_id FROM accounts WHERE id=?')
            .get(account.id) as {
            taxonomy_id: string;
        };
        const revision = this.db
            .prepare('SELECT revision FROM workspace_revisions WHERE account_id=? AND dataset_id=?')
            .get(account.id, dataset.id) as
            | {
                  revision: number;
              }
            | undefined;
        const images = this.db
            .prepare('SELECT id,file_name FROM images WHERE dataset_id=? ORDER BY sort_order,id')
            .all(dataset.id) as {
            id: string;
            file_name: string;
        }[];
        const labels = this.db
            .prepare(
                'SELECT decision_json FROM labels WHERE account_id=? AND dataset_id=? ORDER BY sequence',
            )
            .all(account.id, dataset.id) as {
            decision_json: string;
        }[];
        return {
            account,
            dataset,
            taxonomies,
            revision: revision?.revision ?? 0,
            state: {
                version: 1,
                activeTaxonomy: preference.taxonomy_id,
                decisions: labels.map((row) => JSON.parse(row.decision_json) as Decision),
            },
            images: images.map((image) => ({
                ...image,
                title: image.file_name.split('/').at(-1)!,
                url: `/api/images/${image.id}`,
            })),
        };
    }

    transaction<T>(work: () => T): T {
        this.db.exec('BEGIN IMMEDIATE');
        try {
            const value = work();
            this.db.exec('COMMIT');
            return value;
        } catch (error) {
            this.db.exec('ROLLBACK');
            throw error;
        }
    }

    operation(accountId: string, operationId: string) {
        return this.db
            .prepare(
                'SELECT payload,dataset_id FROM operations WHERE account_id=? AND operation_id=?',
            )
            .get(accountId, operationId) as
            | {
                  payload: string;
                  dataset_id: string;
              }
            | undefined;
    }

    saveOperation(accountId: string, datasetId: string, command: WorkspaceCommand) {
        this.db
            .prepare('INSERT INTO operations VALUES(?,?,?,?)')
            .run(accountId, command.operation_id, datasetId, JSON.stringify(command));
    }

    saveDecision(accountId: string, datasetId: string, decision: Decision, sequence: number) {
        this.db
            .prepare(
                `INSERT INTO labels VALUES(?,?,?,?,?) ON CONFLICT(account_id,image_id) DO UPDATE SET decision_json=excluded.decision_json,sequence=excluded.sequence`,
            )
            .run(accountId, decision.image_id, datasetId, JSON.stringify(decision), sequence);
    }

    undo(accountId: string, datasetId: string) {
        this.db
            .prepare(
                'DELETE FROM labels WHERE account_id=? AND dataset_id=? AND image_id=(SELECT image_id FROM labels WHERE account_id=? AND dataset_id=? ORDER BY sequence DESC LIMIT 1)',
            )
            .run(accountId, datasetId, accountId, datasetId);
    }

    setTaxonomy(accountId: string, taxonomyId: string) {
        this.db.prepare('UPDATE accounts SET taxonomy_id=? WHERE id=?').run(taxonomyId, accountId);
    }

    advance(accountId: string, datasetId: string) {
        this.db
            .prepare(
                'INSERT INTO workspace_revisions VALUES(?,?,1) ON CONFLICT(account_id,dataset_id) DO UPDATE SET revision=revision+1',
            )
            .run(accountId, datasetId);
    }

    image(id: string) {
        return this.db.prepare('SELECT * FROM images WHERE id=?').get(id) as
            StoredImage | undefined;
    }

    teamExport(datasetId: string) {
        const rows = this.db
            .prepare(
                'SELECT l.account_id,l.decision_json,i.file_name FROM labels l JOIN images i ON i.id=l.image_id WHERE l.dataset_id=? ORDER BY l.account_id,i.sort_order',
            )
            .all(datasetId) as {
            account_id: string;
            decision_json: string;
            file_name: string;
        }[];
        return (
            rows
                .map((row) => {
                    const d = JSON.parse(row.decision_json) as Decision;
                    return JSON.stringify({
                        account_id: row.account_id,
                        dataset_id: datasetId,
                        image_id: d.image_id,
                        file_name: row.file_name,
                        label: d.label,
                        high_quality: d.high_quality,
                        taxonomy_id: d.taxonomy_id,
                        taxonomy_version: d.taxonomy_version,
                        pitfall_ids: d.pitfall_ids,
                        updated_at: d.updated_at,
                    });
                })
                .join('\n') + (rows.length ? '\n' : '')
        );
    }
}
