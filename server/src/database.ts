import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDatabase(filename: string) {
    if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
    const db = new DatabaseSync(filename);
    db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
    const version = (db.prepare('PRAGMA user_version').get() as { user_version: number })
        .user_version;
    if (version > 1) throw new Error('Database schema is newer than this server.');
    if (version === 0)
        db.exec(readFileSync(new URL('../migrations/001-initial.sql', import.meta.url), 'utf8'));
    return db;
}
