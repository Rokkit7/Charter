BEGIN IMMEDIATE;

ALTER TABLE workspace_revisions ADD COLUMN rereview_json TEXT NOT NULL DEFAULT '[]';

PRAGMA user_version = 3;
COMMIT;
