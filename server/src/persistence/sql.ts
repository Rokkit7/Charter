import { readFileSync } from 'node:fs';
type QueryName =
    | 'saveDecision'
    | 'createInitialAdmin'
    | 'upgradePasswordHash'
    | 'activeAdministrator'
    | 'createAccount'
    | 'accountIdByEmail'
    | 'credentialsByEmail'
    | 'deleteExpiredSessions'
    | 'issueSession'
    | 'authenticatedAccount'
    | 'deleteSession'
    | 'listAccounts'
    | 'accountEmailById'
    | 'activePasswordHash'
    | 'beginTransaction'
    | 'replacePasswordHash'
    | 'deleteOtherSessions'
    | 'commitTransaction'
    | 'rollbackTransaction'
    | 'deactivateAccount'
    | 'deleteAccountSessions'
    | 'accountStatus'
    | 'activeDatasetStatus'
    | 'configureDatabase'
    | 'schemaVersion'
    | 'existingDatasetImages'
    | 'deactivateDatasets'
    | 'activateDataset'
    | 'registerImage'
    | 'activeDataset'
    | 'accountTaxonomy'
    | 'workspaceRevision'
    | 'datasetImages'
    | 'accountDecisions'
    | 'savedOperation'
    | 'saveOperation'
    | 'undoDecision'
    | 'deleteDecision'
    | 'setRereview'
    | 'setTaxonomy'
    | 'advanceRevision'
    | 'imageById'
    | 'teamLabels';
const entries = readFileSync(new URL('../../sql/queries.sql', import.meta.url), 'utf8')
    .split(/^-- name: /m)
    .slice(1)
    .map((block) => {
        const end = block.indexOf('\n');
        return [block.slice(0, end).trim(), block.slice(end + 1).trim()];
    });
export const sql = Object.freeze(Object.fromEntries(entries)) as Readonly<
    Record<QueryName, string>
>;
