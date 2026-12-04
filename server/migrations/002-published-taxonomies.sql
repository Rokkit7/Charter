BEGIN IMMEDIATE;

UPDATE workspace_revisions AS workspace
SET revision = revision + 1
WHERE EXISTS (
    SELECT 1 FROM accounts
    WHERE id = workspace.account_id AND taxonomy_id IN ('lan-liu-preview', 'lo-preview')
) OR EXISTS (
    SELECT 1 FROM labels
    WHERE account_id = workspace.account_id AND dataset_id = workspace.dataset_id
      AND json_extract(decision_json, '$.taxonomy_id') IN ('lan-liu-preview', 'lo-preview')
);

UPDATE accounts SET taxonomy_id = 'lan-liu' WHERE taxonomy_id = 'lan-liu-preview';
UPDATE accounts SET taxonomy_id = 'lo' WHERE taxonomy_id = 'lo-preview';

DELETE FROM labels
WHERE json_extract(decision_json, '$.taxonomy_id') IN ('lan-liu-preview', 'lo-preview');

PRAGMA user_version = 2;
COMMIT;
