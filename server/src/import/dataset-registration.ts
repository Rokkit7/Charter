import type { DatabaseSync } from 'node:sqlite';
import { cliCopy, serverCopy } from '../content/en.ts';
import { requireValue } from '../errors.ts';
import { sql } from '../persistence/sql.ts';

export type ImportRecord = {
    id: string;
    name: string;
    storageName: string;
    checksum: string;
    type: string;
    index: number;
};

export type DatasetIdentity = { datasetId: string; name: string; source: string; revision: string };

type KnownImage = { id: string; file_name: string; checksum: string };

/** Makes the dataset the active one and registers its images, or changes nothing. */
export function registerDataset(
    db: DatabaseSync,
    dataset: DatasetIdentity,
    records: ImportRecord[],
) {
    inTransaction(db, () => {
        // Immutable revisions are checked under the same write lock as registration.
        assertRevisionUnchanged(db, dataset.datasetId, records);
        db.prepare(sql.deactivateDatasets).run();
        db.prepare(sql.activateDataset).run(
            dataset.datasetId,
            dataset.name,
            dataset.source,
            dataset.revision,
        );
        const insert = db.prepare(sql.registerImage);
        for (const row of records)
            insert.run(
                row.id,
                dataset.datasetId,
                row.name,
                row.storageName,
                row.checksum,
                row.type,
                row.index,
            );
    });
}

/** Re-importing a known revision must match what was imported before. */
function assertRevisionUnchanged(db: DatabaseSync, datasetId: string, records: ImportRecord[]) {
    const rows = db.prepare(sql.existingDatasetImages).all(datasetId) as KnownImage[];
    const known = new Map(rows.map((row) => [row.id, row]));
    if (!known.size) return;
    requireValue(known.size === records.length, serverCopy.thisRevisionChangedItsImageCount);
    for (const record of records) {
        const existing = known.get(record.id);
        requireValue(existing, serverCopy.thisRevisionIsMissingPreviouslyImported);
        requireValue(
            existing.checksum === record.checksum && existing.file_name === record.name,
            cliCopy.revisionChanged(record.name),
        );
    }
}

function inTransaction(db: DatabaseSync, work: () => void) {
    db.exec(sql.beginTransaction);
    try {
        work();
        db.exec(sql.commitTransaction);
    } catch (error) {
        db.exec(sql.rollbackTransaction);
        throw error;
    }
}
