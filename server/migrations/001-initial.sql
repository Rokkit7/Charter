BEGIN
IMMEDIATE;
CREATE TABLE accounts
(
    id            TEXT PRIMARY KEY,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL CHECK (role IN ('admin', 'labeler')),
    active        INTEGER NOT NULL DEFAULT 1,
    taxonomy_id   TEXT    NOT NULL DEFAULT 'lan-liu-preview'
);
CREATE TABLE sessions
(
    token_hash TEXT PRIMARY KEY,
    account_id TEXT    NOT NULL REFERENCES accounts (id),
    expires_at INTEGER NOT NULL
);
CREATE TABLE datasets
(
    id       TEXT PRIMARY KEY,
    name     TEXT    NOT NULL,
    source   TEXT    NOT NULL,
    revision TEXT    NOT NULL,
    active   INTEGER NOT NULL DEFAULT 0,
    UNIQUE (source, revision)
);
CREATE UNIQUE INDEX one_active_dataset ON datasets (active) WHERE active=1;
CREATE TABLE images
(
    id           TEXT PRIMARY KEY,
    dataset_id   TEXT    NOT NULL REFERENCES datasets (id),
    file_name    TEXT    NOT NULL,
    storage_name TEXT    NOT NULL,
    checksum     TEXT    NOT NULL,
    mime         TEXT    NOT NULL,
    sort_order   INTEGER NOT NULL,
    UNIQUE (dataset_id, file_name)
);
CREATE TABLE labels
(
    account_id    TEXT    NOT NULL REFERENCES accounts (id),
    image_id      TEXT    NOT NULL REFERENCES images (id),
    dataset_id    TEXT    NOT NULL REFERENCES datasets (id),
    decision_json TEXT    NOT NULL,
    sequence      INTEGER NOT NULL,
    PRIMARY KEY (account_id, image_id)
);
CREATE TABLE workspace_revisions
(
    account_id TEXT    NOT NULL REFERENCES accounts (id),
    dataset_id TEXT    NOT NULL REFERENCES datasets (id),
    revision   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (account_id, dataset_id)
);
CREATE TABLE operations
(
    account_id   TEXT NOT NULL REFERENCES accounts (id),
    operation_id TEXT NOT NULL,
    dataset_id   TEXT NOT NULL REFERENCES datasets (id),
    payload      TEXT NOT NULL,
    PRIMARY KEY (account_id, operation_id)
);
CREATE INDEX labels_account_dataset ON labels (account_id, dataset_id, sequence);
PRAGMA
user_version=1;
COMMIT;
