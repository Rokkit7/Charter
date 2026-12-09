-- name: activeAdministrator
SELECT id FROM accounts WHERE role='admin' AND active=1 LIMIT 1

-- name: createAccount
INSERT INTO accounts(id,email,password_hash,role,taxonomy_id) VALUES(?,?,?,?,?)

-- name: accountIdByEmail
SELECT id FROM accounts WHERE email=?

-- name: credentialsByEmail
SELECT * FROM accounts WHERE email=?

-- name: deleteExpiredSessions
DELETE FROM sessions WHERE expires_at < ?

-- name: issueSession
INSERT INTO sessions(token_hash,account_id,expires_at) SELECT ?,id,? FROM accounts WHERE id=? AND active=1 AND password_hash=?

-- name: authenticatedAccount
SELECT a.id,a.email,a.role FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.active=1

-- name: deleteSession
DELETE FROM sessions WHERE token_hash=?

-- name: listAccounts
SELECT id,email,role,active FROM accounts ORDER BY email

-- name: accountEmailById
SELECT email FROM accounts WHERE id=?

-- name: activePasswordHash
SELECT password_hash FROM accounts WHERE id=? AND active=1

-- name: beginTransaction
BEGIN IMMEDIATE

-- name: replacePasswordHash
UPDATE accounts SET password_hash=? WHERE id=? AND password_hash=? AND active=1

-- name: deleteOtherSessions
DELETE FROM sessions WHERE account_id=? AND token_hash<>?

-- name: commitTransaction
COMMIT

-- name: rollbackTransaction
ROLLBACK

-- name: deactivateAccount
UPDATE accounts SET active=0 WHERE id=?

-- name: deleteAccountSessions
DELETE FROM sessions WHERE account_id=?

-- name: accountStatus
SELECT email,role,active FROM accounts ORDER BY email

-- name: activeDatasetStatus
SELECT name,revision FROM datasets WHERE active=1

-- name: configureDatabase
PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;

-- name: schemaVersion
PRAGMA user_version

-- name: existingDatasetImages
SELECT id,file_name,checksum FROM images WHERE dataset_id=?

-- name: deactivateDatasets
UPDATE datasets SET active=0

-- name: activateDataset
INSERT INTO datasets VALUES(?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET active=1

-- name: registerImage
INSERT INTO images VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING

-- name: activeDataset
SELECT id,name,revision FROM datasets WHERE active=1

-- name: accountTaxonomy
SELECT taxonomy_id FROM accounts WHERE id=?

-- name: workspaceRevision
SELECT revision,rereview_json FROM workspace_revisions WHERE account_id=? AND dataset_id=?

-- name: datasetImages
SELECT id,file_name FROM images WHERE dataset_id=? ORDER BY sort_order,id

-- name: accountDecisions
SELECT decision_json FROM labels WHERE account_id=? AND dataset_id=? ORDER BY sequence

-- name: savedOperation
SELECT payload,dataset_id FROM operations WHERE account_id=? AND operation_id=?

-- name: saveOperation
INSERT INTO operations VALUES(?,?,?,?)

-- name: undoDecision
DELETE FROM labels WHERE account_id=? AND dataset_id=? AND image_id=(SELECT image_id FROM labels WHERE account_id=? AND dataset_id=? ORDER BY sequence DESC LIMIT 1)

-- name: deleteDecision
DELETE FROM labels WHERE account_id=? AND dataset_id=? AND image_id=?

-- name: setRereview
INSERT INTO workspace_revisions(account_id,dataset_id,rereview_json) VALUES(?,?,?) ON CONFLICT(account_id,dataset_id) DO UPDATE SET rereview_json=excluded.rereview_json

-- name: setTaxonomy
UPDATE accounts SET taxonomy_id=? WHERE id=?

-- name: advanceRevision
INSERT INTO workspace_revisions(account_id,dataset_id,revision) VALUES(?,?,1) ON CONFLICT(account_id,dataset_id) DO UPDATE SET revision=revision+1

-- name: imageById
SELECT * FROM images WHERE id=?

-- name: teamLabels
SELECT l.account_id,l.decision_json,i.file_name FROM labels l JOIN images i ON i.id=l.image_id WHERE l.dataset_id=? ORDER BY l.account_id,i.sort_order

-- name: upgradePasswordHash
UPDATE accounts SET password_hash=? WHERE id=? AND password_hash=? AND active=1

-- name: saveDecision
INSERT INTO labels VALUES(?,?,?,?,?) ON CONFLICT(account_id,image_id) DO UPDATE SET decision_json=excluded.decision_json,sequence=excluded.sequence

-- name: createInitialAdmin
INSERT INTO accounts(id,email,password_hash,role,taxonomy_id) SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT id FROM accounts WHERE role='admin' AND active=1)
