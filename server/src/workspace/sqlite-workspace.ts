import { apiPaths } from '../../../src/domain/api-paths.ts';
import { sql } from '../persistence/sql.ts';
import type { DatabaseSync } from 'node:sqlite';
import { taxonomies } from '../../../src/data/taxonomies.ts';
import type {
    Account,
    Dataset,
    WorkspaceCommand,
    WorkspaceSnapshot,
} from '../../../src/domain/workspace.ts';
import type { Decision } from '../../../src/domain/labeling.ts';
import type { StoredImage, WorkspaceRepository } from './workspace.ts';

export class SqliteWorkspaceRepository implements WorkspaceRepository {
    private db: DatabaseSync;

    constructor(db: DatabaseSync) {
        this.db = db;
    }

    snapshot(account: Account): WorkspaceSnapshot {
        const dataset = this.db.prepare(sql.activeDataset).get() as Dataset | undefined;
        const preference = this.db.prepare(sql.accountTaxonomy).get(account.id) as {
            taxonomy_id: string;
        };
        if (!dataset)
            return {
                account,
                dataset: null,
                taxonomies,
                revision: 0,
                state: {
                    version: 1,
                    activeTaxonomy: preference.taxonomy_id,
                    decisions: [],
                    rereview: [],
                },
                images: [],
            };
        const revision = this.db.prepare(sql.workspaceRevision).get(account.id, dataset.id) as
            | {
                  revision: number;
                  rereview_json: string;
              }
            | undefined;
        const images = this.db.prepare(sql.datasetImages).all(dataset.id) as {
            id: string;
            file_name: string;
        }[];
        const labels = this.db.prepare(sql.accountDecisions).all(account.id, dataset.id) as {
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
                rereview: JSON.parse(revision?.rereview_json ?? '[]') as string[],
            },
            images: images.map((image) => ({
                ...image,
                title: image.file_name.split('/').at(-1)!,
                url: apiPaths.image(image.id),
            })),
        };
    }

    transaction<T>(work: () => T): T {
        this.db.exec(sql.beginTransaction);
        try {
            const value = work();
            this.db.exec(sql.commitTransaction);
            return value;
        } catch (error) {
            this.db.exec(sql.rollbackTransaction);
            throw error;
        }
    }

    operation(accountId: string, operationId: string) {
        return this.db.prepare(sql.savedOperation).get(accountId, operationId) as
            | {
                  payload: string;
                  dataset_id: string;
              }
            | undefined;
    }

    saveOperation(accountId: string, datasetId: string, command: WorkspaceCommand) {
        this.db
            .prepare(sql.saveOperation)
            .run(accountId, command.operation_id, datasetId, JSON.stringify(command));
    }

    saveDecision(accountId: string, datasetId: string, decision: Decision, sequence: number) {
        this.db
            .prepare(sql.saveDecision)
            .run(accountId, decision.image_id, datasetId, JSON.stringify(decision), sequence);
    }

    undo(accountId: string, datasetId: string) {
        this.db.prepare(sql.undoDecision).run(accountId, datasetId, accountId, datasetId);
    }

    deleteDecision(accountId: string, datasetId: string, imageId: string) {
        this.db.prepare(sql.deleteDecision).run(accountId, datasetId, imageId);
    }

    setRereview(accountId: string, datasetId: string, imageIds: string[]) {
        this.db.prepare(sql.setRereview).run(accountId, datasetId, JSON.stringify(imageIds));
    }

    setTaxonomy(accountId: string, taxonomyId: string) {
        this.db.prepare(sql.setTaxonomy).run(taxonomyId, accountId);
    }

    advance(accountId: string, datasetId: string) {
        this.db.prepare(sql.advanceRevision).run(accountId, datasetId);
    }

    image(id: string) {
        return this.db.prepare(sql.imageById).get(id) as StoredImage | undefined;
    }

    teamExport(datasetId: string) {
        const rows = this.db.prepare(sql.teamLabels).all(datasetId) as {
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
