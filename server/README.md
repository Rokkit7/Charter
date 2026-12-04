# Charter workspace server

Node 24.13+ HTTP service using the built-in SQLite driver. This is a runnable development milestone, not a deployed
service. No cloud account is required. Use a persistent disk when hosting this service; an ephemeral serverless
filesystem is unsuitable for its SQLite repository.

## Try locally

For a first run with an administrator, a labeler, and bundled images, follow the
[account demo quick start](../README.md#quick-start-with-accounts).

To test accounts **without any dataset**, create the first administrator from the repository root:

```sh
npm run server:manage -- setup your-email@example.org
npm run server
```

Setup prints an initial randomly generated password once. Use that email and password on the app's login screen.
It imports no images, preserves existing accounts, and refuses to run if an active administrator already exists.
After signing in, use Settings → Manage account → Change password. Administrators use
Team administration → Create account to provision team accounts. These are separate screens.
Emails identify local accounts; they do not send mail or sign in to Google, Microsoft, or Hugging Face.

With no active dataset the app shows “No dataset assigned yet”. Login, session restoration, account provisioning,
password changes, sign-out, and revocation all work. Labeling and exports wait for a later dataset import.
The app checks automatically while it is open; “Check for dataset” also triggers an immediate check.
Polling feedback stays below this button without shifting the controls.

Inspect existing accounts and the active dataset without exposing passwords:

```sh
npm run server:manage -- status
```

If the API is already running, restart it after code changes. For physical-phone testing on your LAN, in PowerShell:

```powershell
$env:CHARTER_HOST = '0.0.0.0'
$env:CHARTER_CLIENT_ORIGIN = 'http://YOUR-PC-IP:8087'
npm run server
```

Use `http://YOUR-PC-IP:8090` as the server on the phone. For web testing, open Expo at
`http://YOUR-PC-IP:8087`; its exact origin must match CHARTER_CLIENT_ORIGIN. For Expo Go/native testing,
the API needs the LAN address but does not require a browser Origin. Keep the computer and phone on the same network.

To test server-backed labeling with synthetic images instead:

From the repository root:

```sh
npm run server:manage -- demo
npm run server
```

Demo setup creates one admin account, prints a randomly generated password once, and imports the bundled synthetic
images. It refuses to run in production. Re-running it does not reset an existing account/password. Store the generated
password securely, or provision a separate account as below.

Start Expo on port 8087, open the login screen, enter `http://localhost:8090`, and use the account
printed by setup. Existing local demo labels remain separate and are restored on returning to demo.

On a physical phone, localhost refers to the phone. Set CHARTER_HOST to 0.0.0.0, CHARTER_CLIENT_ORIGIN to the exact web
origin served to the phone, and use your computer's LAN IP for both Expo and the API. HTTP is for local development
only. Production clients require HTTPS.

## Accounts

Security/session policy lives in `server/src/config/security.ts`; shared input limits live in
`src/config/account-policy.ts`. New passwords use an explicit OWASP-listed scrypt cost profile. Hashes contain
cost parameters and a random salt. Legacy hashes are upgraded on successful login. Keep old profiles when adding
a stronger profile. Hashing work has bounded concurrency and a bounded queue.

SQLite stores password hashes, never plaintext passwords. Account-list responses omit hashes. The server stores
only SHA-256 digests of random session tokens. Native clients use SecureStore; browsers use an HttpOnly,
SameSite cookie (Secure in production). The app remembers only the email for its matching server origin.
OS/browser password managers control their own save/autofill prompts; the app provides appropriate field hints
and web form submission. Production web/native credential sharing will need the final app/domain association.

The app does not encrypt the entire SQLite file. Restrict access to the data directory and backups. HTTPS is
essential for network login: development HTTP does not encrypt credentials in transit. Use disposable test
credentials until HTTPS is configured. Users should change any initial password assigned by an administrator.

Administrators can provision and revoke team accounts in Settings → Manage account. There is no public registration.
The same operations are available from the server machine. In PowerShell:

```powershell
$env:CHARTER_ACCOUNT_PASSWORD = 'choose-a-unique-long-password'
npm run server:manage -- account person@example.org labeler
Remove-Item Env:CHARTER_ACCOUNT_PASSWORD
```

Use `admin` instead of `labeler` for team export access. Passwords are salted and scrypt-hashed. Access is revoked with:

```sh
npm run server:manage -- revoke person@example.org
```

Revocation immediately invalidates that account's sessions. Existing labels remain available to an administrator's team
export.

Every signed-in person can change their own password after entering the current one. The current session remains
active and all other sessions for that account are revoked atomically. Password-change attempts are rate limited.
An administrator cannot revoke their own account in the app. Forgotten-password recovery is not implemented yet.

On launch the client validates its stored session before showing private routes. Expired/revoked sessions return to
login. Sign-out returns to login and keeps confirmed labels. Use local demo bypasses login for the current app session;
it never creates a research account or changes server labels.

## ChartPF import

Download the [ChartPF snapshot](https://huggingface.co/datasets/KaiMBlum/ChartPF/tree/16c3bace910e8c4a54b365cfe3feec427b9f313e)
on the server machine using the [Hugging Face CLI](https://huggingface.co/docs/huggingface_hub/en/guides/cli).
This commit contains 5,806 images and takes about 637 MiB to download. The server also stores a private copy of the
originals. Run both commands from the repository root with the same full commit SHA.

```sh
hf download KaiMBlum/ChartPF --repo-type dataset --revision 16c3bace910e8c4a54b365cfe3feec427b9f313e --local-dir .charter-server/chartpf/16c3bace910e8c4a54b365cfe3feec427b9f313e --max-workers 16
npm run server:manage -- import-chartpf .charter-server/chartpf/16c3bace910e8c4a54b365cfe3feec427b9f313e 16c3bace910e8c4a54b365cfe3feec427b9f313e
npm run server:manage -- status
```

If you already have this snapshot, skip the download and pass its folder to `import-chartpf`. The folder must contain
`manifest.jsonl` and `images/`.

ChartPF is public and can be downloaded without signing in. Keep the snapshot and its manifest for attribution and
export assembly. If a download is interrupted, rerun the same `hf download` command to reuse completed files.

The importer reads `manifest.jsonl` in order and uses each row's `id` to derive the stable server image ID for this
revision. It keeps the exact `file_name` for export and detects the served media type from the original bytes.
Each account starts with the full pool open. A duplicate or malformed manifest entry, missing file, or unrecognized
image signature prevents activation and reports the offending entries. Reimporting the same snapshot preserves
existing labels and image IDs. A successful import makes ChartPF the active dataset for all accounts on that server.

## Import from an image directory

```sh
npm run server:manage -- import /path/to/images source-identifier revision-001 "Research test set"
```

The importer recursively reads PNG, JPEG, WebP, GIF, and AVIF files, checks signatures, reports invalid files, skips symlinks,
copies originals to private server storage, and registers stable IDs derived from source/revision/path. It does not move
or alter the source files. Storage must be outside the source folder.

Repeating the same source/revision preserves image IDs and all labels. Changed contents or an image count change require
a new revision. Import atomically changes the active dataset. Older datasets and labels remain in the database. Original
files are currently also the display images.

## Configuration

| Variable              | Default               | Purpose                                                    |
| --------------------- | --------------------- | ---------------------------------------------------------- |
| CHARTER_DATA_DIR      | .charter-server       | Database and private image storage                         |
| CHARTER_HOST          | 127.0.0.1             | Listening interface                                        |
| CHARTER_PORT          | 8090                  | API port                                                   |
| CHARTER_CLIENT_ORIGIN | http://localhost:8087 | Exact allowed browser origin                               |
| NODE_ENV              | development           | Production enables Secure cookies                          |
| EXPO_PUBLIC_API_URL   | unset                 | Optional client default server origin; contains no secrets |

The app can also remember the server entered on its sign-in screen. Deploy web and API on the same site (preferably
route `/api` through the web origin) so the HttpOnly SameSite session cookie is available to private images. Native
clients store a bearer session in Expo SecureStore. Native sessions are not stored in AsyncStorage; web bearer tokens
are never stored in localStorage.

## API and consistency

| Method | Path                       | Access                                                              |
| ------ | -------------------------- | ------------------------------------------------------------------- |
| GET    | /health                    | Public health check                                                 |
| POST   | /api/login                 | Personal email/password                                             |
| POST   | /api/logout                | Current session                                                     |
| GET    | /api/accounts              | Administrator; account list without secrets                         |
| POST   | /api/accounts/create       | Administrator; provision account                                    |
| POST   | /api/accounts/revoke       | Administrator; revoke another account                               |
| POST   | /api/account/password      | Current session; verifies current password                          |
| GET    | /api/workspace             | Current account, active dataset, catalogs, images, labels, revision |
| POST   | /api/datasets/:id/commands | Decision, undo, or taxonomy preference                              |
| GET    | /api/images/:id            | Authenticated original image                                        |
| GET    | /api/export                | Current account's metadata.jsonl                                    |
| GET    | /api/team-export           | Administrator's team-metadata.jsonl                                 |

Each command carries a unique operation_id and expected_revision. Commands and the operation ledger are committed in one
database transaction. An identical retry does not reapply the command; different payloads reusing an ID are rejected.
Undo retries cannot delete additional labels, and replaying an old decision cannot resurrect an undone label.

The client also sends its expected account ID as a consistency guard. The authenticated session remains authoritative:
changing a shared browser cookie in another tab cannot silently send a stale screen's decision to a different account.

Different accounts independently label the same images. A stale command from a second device on the same account
receives 409 and the current snapshot. The app requires Reload/Retry to load that state before the user decides again.
Server timestamps and session-derived account IDs are authoritative. Personal exports contain one current row per
labeled image; team exports preserve conflicting account rows.

### Load an export as ImageFolder

Download your personal `metadata.jsonl` in Settings. In a new directory, place it alongside the original `images/`
tree from the same ChartPF revision. You can copy just the originals referenced in `file_name` or the whole tree.
For a directory import, copy the original imported directory's contents under `images/`. Preserve the exact relative
paths from the export. Keep the ChartPF source manifest and dataset card for provenance.

With [Hugging Face Datasets and its vision dependencies](https://huggingface.co/docs/datasets/en/image_dataset) installed:

```python
from datasets import load_dataset

reviews = load_dataset("imagefolder", data_dir="/path/to/review-export", split="train")
print(reviews.column_names)
```

Private images and exports use no-store responses. Cookie mutations require the configured browser Origin; native
clients explicitly authenticate with a bearer token. Sessions expire after seven days. Login attempts are limited in
memory per address/email. Production operation should add perimeter rate limiting, monitoring, request-size limits at
the reverse proxy, and HTTPS termination.

## Architecture

- src/domain (app): platform-independent workspace contracts and validation.
- src/application/workspace-gateway.ts (app): the UI's workspace port.
- src/infrastructure (app): local and HTTP adapters plus platform-specific session storage.
- src/providers/labeling-provider.tsx (app): workflow coordination and pending-command retries, without direct storage
  writes.
- server/src/workspace.ts: mutation service and transactional repository boundary, independent of the database driver.
- server/src/sqlite-workspace.ts: SQLite persistence adapter for that boundary.
- server/src/auth.ts: password verification, session issuance/revocation.
- server/src/http.ts: HTTP, authentication boundary, CORS/Origin enforcement, private file delivery.
- server/migrations: versioned database schema.

Server snapshots include the 76-term Lan & Liu catalog and the 74-term Lo et al. catalog. See the
[catalog sources and versioning](../README.md#pitfall-taxonomies).

## Backup and restore

```sh
npm run server:manage -- backup /secure/path/charter-backup.sqlite
```

This uses SQLite's online backup API, including committed WAL data. Back up the private images folder separately.
Protect database backups as private data: they contain password hashes, session hashes, and account labels.

To restore: stop the API, retain the current data directory as a rollback copy, create a clean data directory, copy the
backup into it as charter.sqlite, restore the corresponding images directory, set CHARTER_DATA_DIR to that directory,
and start the API. Do not copy stale -wal/-shm files over the restored database. Verify sign-in, an original image,
progress, and export before switching traffic. Session data is included; revoke accounts/sessions if a backup has been
exposed. A restore to a second temporary database is covered by the integration test.

## Validation and remaining work

```sh
npm run typecheck
npm run lint
npm test
npm run test:server
```

With Expo running, the optional real-browser server test uses temporary accounts, images, and a temporary SQLite
database:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:workspace
```

Still pending: the hosting choice, optimized private previews,
forgotten-password recovery, deployment automation/HTTPS, production backup scheduling, and physical Pixel acceptance.
The local SQL repository is deliberately replaceable; multi-instance production hosting should use a shared
transactional database adapter instead of separate SQLite files.
