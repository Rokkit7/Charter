import { cliDefaults } from './config/cli.ts';
import { securityPolicy } from './config/security.ts';
import { serverCopy, cliCopy } from './content/en.ts';
import { sql } from './persistence/sql.ts';
import { randomBytes } from 'node:crypto';
import { backup } from 'node:sqlite';
import { resolve } from 'node:path';
import { config } from './config.ts';
import { openDatabase } from './persistence/database.ts';
import { AuthService } from './auth/auth.ts';
import { importChartPf } from './import/chartpf.ts';
import { importDataset } from './import/importer.ts';

const settings = config();
const db = openDatabase(settings.database);
const [command, ...args] = process.argv.slice(2);
try {
    if (command === 'setup') {
        const password = randomBytes(securityPolicy.setup.passwordBytes).toString('base64url');
        const account = await new AuthService(db).createInitialAdmin(
            args[0] ?? cliDefaults.adminEmail,
            password,
        );
        console.log(cliCopy.adminCreated(account.email));
        console.log(cliCopy.initialPassword(password));
        console.log(cliCopy.setupHelp);
        console.log(cliCopy.setupReady);
    } else if (command === 'reset-admin-password') {
        if (args.length !== 1 || !args[0].trim()) throw new Error(cliCopy.usageResetAdminPassword);
        const password = randomBytes(securityPolicy.setup.passwordBytes).toString('base64url');
        const email = await new AuthService(db).resetAdminPassword(args[0], password);
        console.log(cliCopy.adminPasswordReset(email));
        console.log(cliCopy.initialPassword(password));
    } else if (command === 'status') {
        const accounts = db.prepare(sql.accountStatus).all();
        const dataset = db.prepare(sql.activeDatasetStatus).get();
        console.log(JSON.stringify({ accounts, dataset: dataset ?? null }, null, 2));
    } else if (command === 'account') {
        const password = process.env.CHARTER_ACCOUNT_PASSWORD;
        if (!password) throw new Error(serverCopy.setCHARTERACCOUNTPASSWORDToA);
        const account = await new AuthService(db).createAccount(
            args[0] ?? '',
            password,
            args[1] === 'admin' ? 'admin' : 'labeler',
        );
        console.log(cliCopy.created(account.role, account.email));
    } else if (command === 'revoke') {
        new AuthService(db).revoke(args[0] ?? '');
        console.log(cliCopy.revoked);
    } else if (command === 'import') {
        const [directory, source, revision, name] = args;
        if (!directory || !source || !revision || !name)
            throw new Error(serverCopy.usageImportDirectorySourceIdRevision);
        console.log(
            await importDataset(db, settings.storage, { directory, source, revision, name }),
        );
    } else if (command === 'import-chartpf') {
        const [directory, revision] = args;
        if (!directory || !revision || args.length !== 2)
            throw new Error(serverCopy.usageImportChartPf);
        console.log(await importChartPf(db, settings.storage, directory, revision));
    } else if (command === 'demo') {
        if (process.env.NODE_ENV === 'production')
            throw new Error(serverCopy.demoSetupIsDisabledInProduction);
        const password = randomBytes(securityPolicy.setup.passwordBytes).toString('base64url');
        await new AuthService(db).createAccount(cliDefaults.demo.email, password, 'admin');
        console.log(cliCopy.demoLogin(cliDefaults.demo.email));
        console.log(cliCopy.demoPassword(password));
        console.log(
            await importDataset(db, settings.storage, {
                directory: resolve(cliDefaults.demo.directory),
                source: cliDefaults.demo.source,
                revision: cliDefaults.demo.revision,
                name: cliDefaults.demo.name,
            }),
        );
    } else if (command === 'backup') {
        if (!args[0]) throw new Error(serverCopy.usageBackupDestinationSqlite);
        await backup(db, resolve(args[0]));
        console.log(cliCopy.backupComplete);
    } else throw new Error(cliCopy.commands);
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
} finally {
    db.close();
}
