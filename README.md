# Charter

**A swipe-based labeling app for building a chart dataset.** Reviewers go through images one at a time and decide:
is it a chart, and if so, is it a good one and does it have visualization pitfalls?

|             Gesture | Decision                                                     |
| ------------------: | ------------------------------------------------------------ |
|         Swipe right | **Chart**                                                    |
|          Swipe left | **No Chart**                                                 |
|            Swipe up | Open the **Pitfalls** sheet (flawed chart)                   |
|          Double-tap | **High Quality** chart                                       |
| Undo / Skip buttons | Take back the last decision / skip an image for this session |

Every reviewer has their own account and labels independently, so several people can label the same images and the
labels can be compared later. Results export as `metadata.jsonl`, ready to load as a Hugging Face ImageFolder dataset.

Built with Expo (React Native + web) and a small Node + SQLite server. Primary target: Chrome on an Android phone.

## How it works

```mermaid
flowchart LR
    HF[(Hugging Face<br/>image dataset)] -- "one-time import (CLI)" --> API
    App["Charter app<br/>web / Android"] -- "HTTPS + JSON<br/>login, labels, images" --> API["Node API"]
    API --- DB[(SQLite<br/>accounts, sessions, labels)]
    API --- Img[(Private image<br/>storage)]
    API -- "JSONL export" --> Out["metadata.jsonl"]
```

- The server imports a **pinned revision** of a dataset once and keeps private copies of the originals. Apps load
  images from the server, never directly from Hugging Face.
- Sign-in is email + password. The web app keeps the session in an HttpOnly cookie, the native app uses a bearer
  token in secure storage. There is no public registration; admins create accounts.
- Saving is safe to retry: each decision carries a unique `operation_id` and the `expected_revision` of the
  workspace. A retried request never creates a second label, and a stale device gets `409` with the current state.

## Quick start

Requires **Node 24.13+**.

```sh
npm ci
npm run server:manage -- demo     # first run only: creates an admin and 8 synthetic sample images
npm run server                    # terminal 1: API on http://localhost:8090
npx expo start --port 8087        # terminal 2: app; press w to open the browser
```

Open `http://localhost:8087`, set **Server URL** to `http://localhost:8090` and sign in with the credentials the
`demo` command printed.

For real data, run `npm run server:manage -- setup admin@example.org` instead of `demo` and
[import a dataset](server/README.md#import-images). The ChartPF dataset (5,806 images) has a ready-made importer.

> **Tip:** the API only accepts known browser origins because the session cookie would otherwise be usable by any
> website. Outside production it accepts the configured origin (`http://localhost:8087`) and any other localhost
> port.

## Features

- Swipe, tap and button controls with haptic thresholds, undo, and a per-session skip list
- Full-screen image viewer with pinch, pan, rotate and download of the original image
- Two published pitfall catalogs to choose from, searchable and grouped by category
    - Lan & Liu (76 terms, `lan-liu` v2025) — [paper](https://doi.org/10.1109/TVCG.2024.3456341), [FlawViz](https://flawviz.github.io/)
    - Lo et al. (74 terms, `lo` v2022) — [paper](https://doi.org/10.1111/cgf.14559), [coding data](https://osf.io/download/q9n8m/)
- Accounts with `admin` and `labeler` roles; admins manage the team in the app
- Personal export and an admin-only team export (one line per account and image)
- A sign-in page that remembers the servers you have used, checks each one's health live (online with response time, or not responding), and lets you add or forget servers instead of retyping addresses
- A Review labels page that shows exactly what an export will contain, with filters, downloads, and a per-chart **Revert decision** that sends a chart to a re-review queue (shown on the main page as its own queue and progress); admins can also compare reviewers per image and spot disagreements
- Automatic discovery of a dataset imported after sign-in
- Light and dark themes, six accent colors, reduced-motion support and screen-reader labels
- Keyboard shortcuts on the web: ← No Chart, → Chart, ↑ Pitfalls, H High Quality, Z undo
- A built-in demo mode with synthetic images, no server needed

## Project layout

```
src/
  app/              Expo Router routes (declarative entry points only)
  features/         Screens and the hooks behind each workflow: labeling, auth, accounts, settings, workspace
  components/       UI by role: image-card, image-viewer, pitfalls, labeling, feedback, forms, layout
  domain/           Platform-independent rules: labels, taxonomies, validation, export format
  application/      Gateway interfaces (workspace, accounts) the UI depends on
  infrastructure/   Gateway implementations: workspace (HTTP/local), session, images
  providers/        React context: labeling store, theme, toasts
  lib/ hooks/ ui/   Downloads, gesture geometry, shared hooks, design tokens
  content/ config/  Product copy and client configuration
server/
  src/              main + cli entry points, HTTP routes, auth, workspace rules + SQLite, dataset importers
  migrations/       Versioned SQL schema      sql/ named SQL statements
tests/ server/tests unit, API and Playwright browser tests
docs/               Architecture notes and the continuation checklist
```

More detail on ownership and conventions: [docs/architecture.md](docs/architecture.md).

## Running on a phone

**USB** (closest to the real build):

```powershell
adb reverse tcp:8087 tcp:8087
adb reverse tcp:8090 tcp:8090
npx expo start --web --no-dev --minify --port 8087
```

Open `http://localhost:8087` on the phone and use `http://localhost:8090` as Server URL.
Over Wi-Fi, see [server/README.md](server/README.md#phone-over-wi-fi).

An installable Android APK can be built with EAS: `npx eas-cli@latest build --profile preview --platform android`
(profile in `eas.json`).

## Exported data

**Settings → Review labels → Download** gives `metadata.jsonl`, one JSON object per labeled image:

```json
{
    "file_name": "images/a.png",
    "label": "chart",
    "high_quality": true,
    "taxonomy_id": null,
    "taxonomy_version": null,
    "pitfall_ids": []
}
```

A pitfall decision is `chart` with `high_quality: false` and the taxonomy and pitfall IDs filled in. To load the
export with `datasets`, see [server/README.md](server/README.md#export-as-imagefolder).

## Development

```sh
npm run lint && npm run typecheck && npm test && npm run test:server
npm run test:web          # Playwright; needs the web app on :8087
npm run test:workspace    # Playwright against a real temporary API
npx expo export --platform all   # verify native and web bundling
```

On Windows set `PLAYWRIGHT_CHANNEL=msedge` to run the browser tests in Edge. `npm run format` applies Prettier.

Project rules in short: product copy lives in `src/content`, SQL in `server/sql/queries.sql`, label invariants in
`src/domain`, and TSX functions stay small (lint enforces size and complexity limits).

## Troubleshooting

- **"Could not reach the server"** — the API is not running on the Server URL, or the browser origin is not allowed.
  Run the app on port 8087 or restart the API so it accepts your port.
- **Sign-in works but you land on "Sign in to open your workspace"** — the browser is not keeping the login cookie.
  Brave's Shields block cookies between different `localhost` ports; turn Shields off for localhost.
- **A port stays busy** after stopping:
  `Get-NetTCPConnection -State Listen -LocalPort 8090, 8087 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`
- **"Email or password is incorrect"** with the right password — accounts belong to one data directory; check that
  `CHARTER_DATA_DIR` matches the one the API uses.

## Status and roadmap

Working: accounts, labeling, pitfall catalogs, export, backups, retries and conflict handling, tests.
No deployment has been done yet. Open work:

- Hosting owner, HTTPS domain and persistent storage for the API
- Scheduled export of the labels to a repository, and scheduled backups of the database and images
- In-app account recovery (operators can [reset an admin](server/README.md#reset-an-admin-password))
- Resized previews (the server sends originals) and an offline mode
- Team review of the pitfall catalogs against their papers, and written labeling guidelines (what counts as _High Quality_)
- Acceptance test on physical devices

See [docs/continuation-checklist.md](docs/continuation-checklist.md) for the detailed list.

## Documentation

- [server/README.md](server/README.md) — accounts, importing images, configuration, backup and restore
- [docs/architecture.md](docs/architecture.md) — code organization and conventions
- [docs/continuation-checklist.md](docs/continuation-checklist.md) — what is left and what must stay out of Git

## License

[MIT](LICENSE). Datasets keep their own licenses; check the terms of any dataset you import.
