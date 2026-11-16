import { randomBytes } from 'node:crypto';
import { backup } from 'node:sqlite';
import { resolve } from 'node:path';
import { config } from './config.ts';
import { openDatabase } from './database.ts';
import { AuthService } from './auth.ts';
import { importDataset } from './importer.ts';

const settings = config();
const db = openDatabase(settings.database);
const [command, ...args] = process.argv.slice(2);
try {
    if (command === 'account') {
        const password = process.env.CHARTER_ACCOUNT_PASSWORD;
        if (!password)
            throw new Error(
                'Set CHARTER_ACCOUNT_PASSWORD to a password of at least 12 characters.',
            );
        const account = await new AuthService(db).createAccount(
            args[0] ?? '',
            password,
            args[1] === 'admin' ? 'admin' : 'labeler',
        );
        console.log(`Created ${account.role}: ${account.email}`);
    } else if (command === 'revoke') {
        new AuthService(db).revoke(args[0] ?? '');
        console.log('Account access revoked.');
    } else if (command === 'import') {
        const [directory, source, revision, name] = args;
        if (!directory || !source || !revision || !name)
            throw new Error('Usage: import <directory> <source-id> <revision> <name>');
        console.log(
            await importDataset(db, settings.storage, { directory, source, revision, name }),
        );
    } else if (command === 'demo') {
        if (process.env.NODE_ENV === 'production')
            throw new Error('Demo setup is disabled in production.');
        const password = randomBytes(18).toString('base64url');
        await new AuthService(db).createAccount('researcher@charter.local', password, 'admin');
        console.log('Demo sign-in: researcher@charter.local');
        console.log(`One-time generated password: ${password}`);
        console.log(
            await importDataset(db, settings.storage, {
                directory: resolve('assets/samples'),
                source: 'charter-synthetic',
                revision: '1',
                name: 'Synthetic samples',
            }),
        );
    } else if (command === 'backup') {
        if (!args[0]) throw new Error('Usage: backup <destination.sqlite>');
        await backup(db, resolve(args[0]));
        console.log('Database backup complete. Back up the image directory separately.');
    } else
        throw new Error('Commands: account, revoke, import, demo, backup. See server/README.md.');
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
} finally {
    db.close();
}
