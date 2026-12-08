import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { cliCopy, serverCopy } from '../content/en.ts';
import { requireValue } from '../errors.ts';
import { importDataset } from './importer.ts';

export async function importChartPf(
    db: DatabaseSync,
    storage: string,
    directory: string,
    revision: string,
) {
    requireValue(/^[a-f0-9]{40}$/.test(revision), serverCopy.chartPfCommitRequired);
    const manifest = await readFile(join(directory, 'manifest.jsonl'), 'utf8');
    const ids = new Set<string>();
    const paths = new Set<string>();
    const entries = manifest.split(/\r?\n/).flatMap((line, index) => {
        if (!line.trim()) return [];
        const message = cliCopy.invalidChartPfManifestRow(index + 1);
        let row: { id?: unknown; file_name?: unknown } | null;
        try {
            row = JSON.parse(line);
        } catch {
            throw new Error(message);
        }
        requireValue(
            typeof row?.id === 'string' &&
                row.id.trim() &&
                typeof row.file_name === 'string' &&
                /^images\/(?:[a-z0-9_-][a-z0-9._-]*\/)*[a-z0-9_-][a-z0-9._-]*\.(png|jpe?g|webp|gif|avif)$/i.test(
                    row.file_name,
                ),
            message,
        );
        const path = row.file_name.toLowerCase();
        requireValue(!ids.has(row.id) && !paths.has(path), message);
        ids.add(row.id);
        paths.add(path);
        return [{ sourceId: row.id, fileName: row.file_name }];
    });
    requireValue(entries.length, serverCopy.emptyChartPfManifest);
    return importDataset(db, storage, {
        directory,
        source: 'KaiMBlum/ChartPF',
        revision,
        name: 'ChartPF',
        entries,
    });
}
