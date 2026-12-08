# Charter continuation checklist

The demo and authenticated local workspace are functional. Accounts can be provisioned and tested without importing images.
The current work separates page composition, forms, state hooks, motion, styles, and localized copy. Lint enforces function
size and complexity limits in every TSX file. No deployment has been performed.

## Next work that does not need the dataset

1. Add an in-app account recovery flow. Server operators can already
   [reset an administrator password](../server/README.md#reset-an-admin-password). Agree whether an
   administrator issues a temporary reset link or
   users request one through verified email. Store only a hash of a short-lived, single-use reset token, rate-limit the
   endpoints, avoid exposing account existence, and revoke old sessions when the password changes. Test expiration,
   replay, wrong-token, revoked-account, and successful recovery cases. Current password change requires the old password.
2. Review the two published catalogs (76/74 entries) with the team against their source publications.
3. Select a hosting owner, HTTPS domain, and persistent storage. Deploy the API behind HTTPS; serve the web client and
   `/api` on the same site. Set production environment variables outside Git, configure trusted origins and perimeter
   request limits, and verify secure cookies and native sessions. Local HTTP credentials are not encrypted in transit.
4. Agree labeling instructions, especially the definition of High Quality, and run a small consistency exercise with
   several team members before collecting publication annotations.

## Once a representative dataset is available

1. Agree source, permissions, size, formats, and revision identity. Import a small representative subset using
   `npm run server:manage -- import <image-folder> <source-id> <revision> <name>`. Use a separate source folder and private
   server data directory; the importer copies originals. Test automatic discovery with accounts already signed in.
2. Test original resolution, aspect ratios, failed images, download, speed, and memory on the target phone. Add private
   resized previews if measurements justify them; keep original downloads intact. Add a pinned Hugging Face source
   adapter only if that is the chosen input source.
3. Run a multi-user pilot: independent labels, concurrent edits, interrupted saves/retries, undo, password changes,
   revocation, personal export, and administrator team export. Validate ImageFolder relative paths against originals.
   JSONL remains one complete JSON record per line; multiline pretty-printing would break that format.
4. Configure scheduled protected backups of both SQLite and private images, monitoring, and a documented restore drill
   on the selected host. The repository already includes an online database backup command and integration restore test.
5. [Run Charter on your LAN](../server/README.md#phone-over-wi-fi) and verify on physical devices:
   safe areas and keyboard, red sign-out confirmation, native transitions, haptics, pinch /
   pan / 90-degree rotation, image save and JSONL download, password-manager prompts, background/resume, and slow/offline
   connections. Browser tests and native bundling do not replace these checks.
6. Build/distribute with EAS when native delivery is selected. For installed web delivery, use HTTPS and test installation
   on the target phone. A web service worker, server offline queue, public registration, and direct Hugging Face upload
   are not implemented; add them only if the agreed product scope requires them.

## Files to keep out of Git

- Real `.env` files, passwords, bootstrap output, reset links, API keys, certificates/private keys, signing keys/profiles.
- `.charter-server/`, SQLite files and WAL/SHM sidecars, database dumps, private image storage, and backups. Passwords
  are salted hashes, but the database also contains private accounts, sessions, and labels and must remain protected.
- Real source datasets, personal/team `metadata.jsonl` exports, and logs/screenshots containing credentials or real data.
- Generated folders such as `node_modules/`, `.expo/`, `dist/`, and generated native directories; local editor/assistant
  state. Local handover documents are not part of the requested commit set.

The ignore rules cover the known local storage and common secret file patterns. Do not put secrets in `EXPO_PUBLIC_*`:
those values are bundled into the client. Sanitized `.env.example` files, source configuration, SQL queries/migrations,
synthetic sample assets, and test-only fixture credentials may be versioned. An ignore rule cannot remove an already
tracked file or make an embedded secret safe; review staged diffs before committing. The current tracked-file audit found
no matching environment, database, private-key/signing-key, or metadata-export filenames; this is not a full history scan.

## Validation

Use Node 24 and npm. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run test:server`.
With Expo web on port 8087, set `PLAYWRIGHT_CHANNEL=msedge` on Windows and run `npm run test:web` and
`npm run test:workspace`. Verify bundles with `npx expo export --platform all`.
