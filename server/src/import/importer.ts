import { createHash } from 'node:crypto';
import { mkdir, readFile, realpath } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { cliCopy, serverCopy } from '../content/en.ts';
import { requireValue } from '../errors.ts';
import { registerDataset, type ImportRecord } from './dataset-registration.ts';
import { detectImageType } from './image-format.ts';
import { storeOriginal } from './image-store.ts';
import {
    contains,
    IMAGES_PREFIX,
    listLocalImages,
    resolveImageFile,
    type ImportEntry,
} from './source-files.ts';

type ImportInput = {
    directory: string;
    source: string;
    revision: string;
    name: string;
    /** Explicit file list (ChartPF); otherwise every image below `directory` is imported. */
    entries?: ImportEntry[];
};

type EntryContext = { root: string; storage: string; datasetId: string; explicit: boolean };
type EntryOutcome = { record: ImportRecord } | { error: string };

const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

export async function importDataset(db: DatabaseSync, storage: string, input: ImportInput) {
    requireValue(
        input.source && input.revision && input.name,
        serverCopy.sourceRevisionAndNameAreRequired,
    );
    const root = await realpath(input.directory);
    requireValue(!contains(root, resolve(storage)), serverCopy.imageStorageMustBeOutsideThe);
    const entries = input.entries ?? (await listLocalImages(root));
    requireValue(entries.length, serverCopy.noSupportedImages);
    const privateStorage = await prepareStorage(root, storage);
    const datasetId = digest(`${input.source}\n${input.revision}`);

    const context = { root, storage: privateStorage, datasetId, explicit: !!input.entries };
    const { records, errors } = await storeImages(context, entries);
    if (input.entries && errors.length) throw new Error(cliCopy.incompleteChartPfImport(errors));
    requireValue(records.length, serverCopy.noValidImagesWereFound);

    const { name, source, revision } = input;
    registerDataset(db, { datasetId, name, source, revision }, records);
    return { datasetId, imported: records.length, errors };
}

async function prepareStorage(root: string, storage: string) {
    await mkdir(storage, { recursive: true });
    const privateStorage = await realpath(storage);
    requireValue(!contains(root, privateStorage), serverCopy.imageStorageMustBeOutsideThe);
    return privateStorage;
}

async function storeImages(context: EntryContext, entries: ImportEntry[]) {
    const records: ImportRecord[] = [];
    const errors: string[] = [];
    for (const [index, entry] of entries.entries()) {
        const outcome = await storeEntry(context, entry, index);
        if ('record' in outcome) records.push(outcome.record);
        else errors.push(outcome.error);
    }
    return { records, errors };
}

async function storeEntry(
    { root, storage, datasetId, explicit }: EntryContext,
    { sourceId, fileName: name }: ImportEntry,
    index: number,
): Promise<EntryOutcome> {
    const path = resolve(root, explicit ? name : name.slice(IMAGES_PREFIX.length));
    const verified = await resolveImageFile(root, path);
    if (!verified) return { error: cliCopy.missingImage(name) };
    const bytes = await readFile(verified);
    const type = detectImageType(bytes);
    if (!type) return { error: cliCopy.invalidImage(name) };
    const checksum = digest(bytes);
    const storageName = `${checksum}${extname(path).toLowerCase()}`;
    await storeOriginal(storage, storageName, bytes);
    const id = digest(`${datasetId}\n${sourceId}`);
    return { record: { id, name, storageName, checksum, type, index } };
}
