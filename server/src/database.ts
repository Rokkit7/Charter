import { serverCopy } from './content/en.ts';
import { sql } from './persistence/sql.ts';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDatabase(filename: string) {
    if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
    const db = new DatabaseSync(filename);
    db.exec(sql.configureDatabase);
    const version = (db.prepare(sql.schemaVersion).get() as { user_version: number }).user_version;
    if (version > 1) throw new Error(serverCopy.databaseSchemaIsNewerThanThis);
    if (version === 0)
        db.exec(readFileSync(new URL('../migrations/001-initial.sql', import.meta.url), 'utf8'));
    return db;
}
