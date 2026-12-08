# Charter server

Node 24.13+ HTTP API on SQLite. Data lives in `.charter-server/` (database + private images). Keep it out of Git.

## Accounts

```powershell
npm run server:manage -- status                    # list accounts and active dataset
npm run server:manage -- setup admin@example.org   # first admin; prints a password
$env:CHARTER_ACCOUNT_PASSWORD = 'long-unique-password'
npm run server:manage -- account person@example.org labeler   # or admin
Remove-Item Env:CHARTER_ACCOUNT_PASSWORD
npm run server:manage -- revoke person@example.org
```

Admins can also manage accounts in the app: Settings → Manage account.

### Reset an admin password

```sh
npm run server:manage -- reset-admin-password admin@example.org
```

Prints a new password and signs that account out everywhere. Labels are kept. The API can keep running.

**"Email or password is incorrect"?** Accounts belong to one data directory. Check `status` runs against the same
`CHARTER_DATA_DIR` as the API you are signing in to.

## Import images

ChartPF (5,806 images, ~637 MiB), pinned to one revision:

```sh
hf download KaiMBlum/ChartPF --repo-type dataset --revision 16c3bace910e8c4a54b365cfe3feec427b9f313e --local-dir .charter-server/chartpf/16c3bace910e8c4a54b365cfe3feec427b9f313e --max-workers 16
npm run server:manage -- import-chartpf .charter-server/chartpf/16c3bace910e8c4a54b365cfe3feec427b9f313e 16c3bace910e8c4a54b365cfe3feec427b9f313e
```

Any folder of images:

```sh
npm run server:manage -- import /path/to/images source-id revision-001 "Dataset name"
```

Re-importing the same source and revision keeps image IDs and labels. A new revision becomes the active dataset.
Invalid or missing files stop the import and are listed.

## Phone over Wi-Fi

For USB, see the [root README](../README.md#test-on-a-phone). For Wi-Fi, use your PC's IPv4 (`ipconfig`), the same
network, and disposable passwords (plain HTTP).

```powershell
$ip = '192.168.178.23'
$env:CHARTER_HOST = $ip
$env:CHARTER_CLIENT_ORIGIN = "http://${ip}:8087"
npm run server
```

In a second terminal: `npm run web -- --lan --port 8087`. On the phone open `http://<ip>:8087` and set Server URL
to `http://<ip>:8090`. If it times out, allow inbound TCP 8087 and 8090 in Windows Firewall (Private profile).

## Configuration

| Variable                | Default                 | Purpose                                                                                     |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------- |
| `CHARTER_DATA_DIR`      | `.charter-server`       | Database and images                                                                         |
| `CHARTER_HOST`          | `127.0.0.1`             | Listening address                                                                           |
| `CHARTER_PORT`          | `8090`                  | API port                                                                                    |
| `CHARTER_CLIENT_ORIGIN` | `http://localhost:8087` | Browser origin allowed (must match); outside production any localhost port is also accepted |
| `NODE_ENV`              | `development`           | `production` makes session cookies Secure                                                   |

For production, serve the app and `/api` from the same HTTPS site.

## Export as ImageFolder

Download `metadata.jsonl` in Settings. Put it next to the original `images/` folder, keeping the exact paths from
`file_name`. Then:

```python
from datasets import load_dataset
ds = load_dataset("imagefolder", data_dir="/path/to/export", split="train")
```

Admins can download a team export (one line per account and image) from the API at `/api/team-export`.

## Backup and restore

```sh
npm run server:manage -- backup /secure/path/charter-backup.sqlite
```

Back up `.charter-server/images/` separately. Backups contain password hashes and labels: keep them private.

Restore: stop the API, keep the old data directory, create a clean one, copy the backup in as `charter.sqlite`,
restore `images/`, point `CHARTER_DATA_DIR` at it, start the API. Do not copy old `-wal`/`-shm` files. Then check
sign-in, an image, progress and export.

## How saving works

Each decision carries a unique `operation_id` and `expected_revision`. A retry with the same ID never creates a
second label. A stale device gets `409` plus the current state and must reload before deciding again. One current
label per account and image; accounts label the same image independently.

## Code

`server/src/`: `main.ts` and `cli.ts` (entry points), `http.ts` + `http/` (routes), `auth/` (accounts and
sessions), `workspace/` (rules and SQLite storage), `import/` (dataset importers). Schema: `server/migrations/`.
