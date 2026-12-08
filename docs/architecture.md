# Code organization

Charter shares one UI across native and web. CSS is appropriate for web-only documents;
shared screens use typed React Native styles so they also work on Android and iOS.

## Ownership

| Directory              | Responsibility                                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| `src/app`              | Expo Router entry points and root navigation only                                                              |
| `src/features`         | Screens and the hooks that coordinate each user workflow                                                       |
| `src/components`       | Rendering grouped by role: `image-card`, `image-viewer`, `pitfalls`, `labeling`, `feedback`, `forms`, `layout` |
| `src/ui`               | Shared spacing, sizing, typography, motion, and memoized themed styles                                         |
| `src/content`          | Product labels, accessibility copy, and download messages                                                      |
| `src/config`           | Client configuration, storage keys, navigation destinations                                                    |
| `src/domain`           | Platform-independent label invariants, contracts, validation, export schema                                    |
| `src/application`      | Workspace/account ports and display DTOs; no dependency on demo fixtures                                       |
| `src/infrastructure`   | `workspace` (HTTP/local gateways), `session` (tokens, remembered login), `images`                              |
| `src/lib`              | `downloads` (platform save/export) and `gestures` (tested swipe/viewer geometry)                               |
| `src/providers`        | React context bridges and cross-cutting appearance/notifications                                               |
| `server/src`           | Entry points (`main`, `cli`), HTTP composition, config                                                         |
| `server/src/auth`      | Accounts, sessions, password hashing                                                                           |
| `server/src/workspace` | Labeling rules and the SQLite repository                                                                       |
| `server/src/import`    | Dataset and ChartPF importers                                                                                  |
| `server/src/http`      | Request parsing, credentials, rate limiting, image streaming                                                   |

## Adding or changing behavior

- SQL statements live in `server/sql/queries.sql`, accessed through the typed statement loader in
  `server/src/persistence/sql.ts`. Schema changes still belong in versioned migrations. ESLint rejects inline SQL
  literals in server prepare/exec calls. Product copy lives in `src/content`; server/CLI copy lives in
  `server/src/content`. Account/auth JSX literals are also checked by lint.
- Shared password/email limits live in `src/config/account-policy.ts`; hash costs, supported historic profiles,
  session lifetime, and request limits live in `server/src/config/security.ts`. CLI defaults live in
  `server/src/config/cli.ts`. Shared HTTP endpoint names live in `src/domain/api-paths.ts`.
- Dataset discovery intervals live in `src/config/app.ts`. Foreground polling is serialized and backs off on
  failures; it stops after dataset discovery and never replaces an unconfirmed labeling operation.
- Passwords are never cached by the app. Only origin-matched email is remembered. Browser/native password managers
  own credential storage; the login form supplies standard autofill metadata and web form submission semantics.
- Put label invariants in `domain`, never in a button handler. Server and demo adapters
  use the same invariants. Preserve the operation ID when retrying a save.
- Keep TSX functions below 100 nonblank/noncomment lines and cyclomatic complexity at or below 12. ESLint
  enforces both across `src/**/*.tsx`. These are upper bounds, not targets: name components and helpers after
  the responsibility they own, and prefer short screen compositions.
- `PageShell` owns the common safe-area, keyboard, scroll, heading, and transition layout. Account overview,
  password, team directory, and account creation are separate protected routes. `SignOutAction` owns the
  shared destructive action; `ConfirmationDialog` handles confirmation, busy locking, and inline errors.
- Image-card content and visual feedback, pitfall content and panel motion, fullscreen content and download
  state, and toast rendering and motion have separate owners. Preserve existing event handlers, test IDs,
  gesture boundaries, and accessibility behavior when extracting components.
- Dataset discovery feedback always occupies a reserved slot below the manual check button. Avoid inserting
  or removing flow content during polling; empty workspaces do not display labeling controls or 0/0 progress.
- Keep routes declarative. Put a new screen in its feature directory and export it from
  a route. Keep network/storage operations out of rendering components.
- Keep styles beside their owner in `*.styles.ts`; reuse `FormField` and the tokens in
  `ui/tokens.ts`. `useThemedStyles` caches palette-dependent styles. Inline styles are
  reserved for values calculated at runtime, such as animation transforms and gesture positions.
- Use `Icon` with a semantic name. It maps to explicit Lucide SVG imports so the bundle
  does not load the whole icon catalog. Do not add handwritten SVG path strings to views.
- Put reusable product copy in `content`; keep data labels in the versioned catalog.
  Protocol values such as `chart`, role names, schema keys, and accessibility roles are
  contracts, not translatable product copy.
- Downloads resolve the source, fetch bytes, materialize a native file, and present
  the platform save UI through separate functions. Browser downloads share object-URL cleanup.
- Do not split a cohesive function merely to reduce line counts or add indirection for
  one expression. Extract a component/hook when it owns a distinct responsibility or is reused.

## Validation

Run `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, and
`npm run test:server`. With Expo running on port 8087, run `npm run test:web` and
`npm run test:workspace`. Set `PLAYWRIGHT_CHANNEL=msedge` to use Edge on Windows.
Use `npx expo export --platform all` to verify native and web bundling.

The domain ESLint rule prevents accidental dependencies on UI or storage. Browser
tests cover the save/error/retry flow, gestures, session restoration, account isolation,
exports, and layout stability. Actual haptics and native file dialogs still need device testing.

Existing local storage keys, server endpoints, database migrations, taxonomy versions,
and JSONL schemas are preserved by the cleanup. No data reset is required.
