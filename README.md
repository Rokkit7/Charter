# Charter

A mobile-first chart-labeling application built with Expo SDK 58, React Native, and Expo Router. It supports a local
demo and an authenticated workspace server with a ChartPF importer.

## Quick start with accounts

Use Node.js 24 LTS (24.13 or later) and npm. Run the commands from the repository root.

1. Install the locked dependencies.

   ```sh
   npm ci
   ```

2. Create the first admin, import eight bundled sample images, and start the API. Replace the example email if you
   like. Keep the generated admin password printed by the first command.

   ```sh
   npm run server:manage -- setup admin@example.org
   npm run server:manage -- import assets/samples charter-synthetic 1 "Synthetic samples"
   npm run server
   ```

   To label the real dataset, use [the ChartPF import command](server/README.md#chartpf-import) in place of the sample
   import. Point it at the downloaded snapshot on the server machine.

3. Keep the API running. In a second terminal, start the web app.

   ```sh
   npm run web -- --port 8087
   ```

4. Open `http://localhost:8087`. Sign in with the admin email and generated password. Use `http://localhost:8090`
   for **Server URL**.
5. Go to **Settings → Manage account → Team administration → Create account**. Enter a second email, set an initial
   password of at least 12 characters, choose **Labeler**, and click **Create account**.
6. Open a private browser window at `http://localhost:8087` and sign in as the labeler. Mark an image as **Chart**,
   reload to check that progress is saved, then use **Settings → Download metadata.jsonl** to export the label.
   The admin still has their own queue in the first window.

For a demo without accounts, run only the install and web commands, then choose **Use local demo**.

## Implemented

- Launch checks the saved server session before mounting private screens. A valid session opens the workspace;
  otherwise login offers an explicit Use local demo option. Demo progress remains saved, but demo access must be
  chosen again after a reload. Protected routes also handle expired/revoked sessions and sign-out.
- Settings â†’ Manage account provides password change and sign-out. Administrators can create labeler/admin accounts,
  inspect active/revoked accounts, and revoke access after confirmation. Changing a password invalidates other sessions.
- Right/left/up swipes for Chart, No Chart, and Pitfalls, with accessible icon controls and an Undo button. Export lives
  in Settings.
- Color overlays and directional icons follow swipes: X at the right edge for a left swipe, checkmark at the left for a
  right swipe, and pitfalls below center for an upward swipe. Crossing the commit threshold triggers a haptic pulse on
  supported devices, with a dead zone to avoid repeating on jitter. Confirmed gestures fly offscreen and new cards
  fade/slide in; short swipes spring back.
- Single taps ripple without saving. Double-tap or the star control shows a High Quality animation with sparks bursting
  from both stars, then saves a quality chart. Reduced-motion preferences are respected.
- Fullscreen image viewer with touch pinch, scroll zoom, two-finger rotation, panning, and original-image download.
  Rotation always snaps to the nearest 90Â° on release. Zoom and pan have elastic limits and spring back on release.
  Rotated portraits can shrink to fit. There are no zoom buttons; desktop keyboard users can use +, âˆ’, and 0 to fit.
  Native image downloads use the system save/share sheet.
- Main screen uses the available viewport without scrolling. Navigation uses a themed native crossfade and a small
  content shift on web over an opaque background. Navigator, screen, document, and native root backgrounds match.
  The settings gear comes from Lucide. Central sparks are anchored to an explicitly sized star container.
- Saving shows a spinner in a reserved slot beside Charter; successful saves never add an in-flow status panel.
  The progress bar and percentage interpolate to confirmed values, including undo, with reduced-motion support.
- Reusable bottom notifications are fixed above the safe area, auto-dismiss, and can be closed with X or swiped
  left/right. Chart, No Chart, and High Quality do not produce success toasts. Persistent save errors keep their
  explicit Retry action.
- Persistent System, Light, and Dark appearance options.
- Full proportional image display and two upcoming images rendered in a hidden image buffer.
- Local progress and taxonomy preferences persist across reloads. The queue advances only after a successful local
  write.
- Undo reopens the last image and removes its label, quality flag, and pitfalls from subsequent exports.
- Searchable pitfall selection with collapsible categories, disabled empty submit, and cancellation without saving. The
  current image sits above the panel and scales proportionally as dragging changes the available space. Drag upward to
  expand or downward to collapse/dismiss.
- Save errors retain the image and selection. Retry uses the same pending operation ID.
- Image errors offer Retry and session-only Skip. Skipped images remain unlabeled and can be revisited.
- Completion state, statistics, and UTF-8 metadata.jsonl download: direct browser download, Android folder picker, and
  iOS app Documents (Files access enabled through the config plugin in a native build). No share sheet is used for
  manifest export.
- App icons, home-screen web manifest, and static web export. HTTPS hosting and physical Pixel installation testing
  remain. No service worker or offline caching policy is provided.

Local demo progress uses AsyncStorage under the existing key charter:demo:v1; clearing app/site data removes it. The
gateway refactor preserves that format and its existing labels. In server mode, images, progress, taxonomy preference,
undo, and exports belong to the signed-in account and persist across devices. Two accounts can independently label the
same image. Same-account concurrent edits receive a revision conflict and require reloading before another decision.
Retries reuse durable operation IDs. Web uses HttpOnly session cookies; native tokens use origin-scoped Expo
SecureStore.

The server includes admin-managed accounts/revocation, private image delivery, idempotent revision-based image import,
personal and admin-only team JSONL export, schema migration, and backup/restore tooling. The appâ€™s sign-in screen
accepts a configurable team server URL; the demo remains independently accessible. This server has been tested locally,
not deployed to a public service.

## Pitfall taxonomies

Select **Lan & Liu** with **76 published terms** or **Lo et al.** with **74 published terms** in Settings. The
Pitfalls picker starts with categories collapsed. Search by category to show all its entries, or search by label to
show matching entries. **Expand all** and **Collapse all** apply to the visible groups. Selections stay checked
when you filter or collapse a category.

Charter records Lan & Liu decisions as `lan-liu`, version `2025`, with pitfall IDs based on the authors' card numbers.
Xingyu Lan and Yu Liu (2025), *“I Came Across a Junk”: Understanding Design Flaws of Data Visualization from the
Public's Perspective*. The term names follow the authors' FlawViz catalog. The groups and subcategory names follow
Figure 1 of the CC BY 4.0 author manuscript. Card 59 reads “Overuse of visual channels” in FlawViz and the paper
text. Figure 1 omits “of.” The figure spells the third group “Unsociability.”
[Published paper](https://doi.org/10.1109/TVCG.2024.3456341) ·
[Author manuscript, Figure 1](https://arxiv.org/pdf/2407.11497v3#page=4) ·
[FlawViz](https://flawviz.github.io/) ·
[Pinned catalog data](https://github.com/flawviz/flawviz.github.io/blob/f9cf1fb98ca35e97522834d9db753743f74aad79/assets/json/anicard_dataset.json)

Charter records Lo et al. decisions as `lo`, version `2022`, with pitfall IDs based on Figure 1's row order.
Leo Yu-Ho Lo et al. (2022), *Misinformed by Visualization: What Do We Learn From Misinformative Visualizations?*
The 74 tags follow the wording in Figure 1 of the CC BY 4.0 author manuscript. The picker shows each tag's original
stage and category. The coding CSV uses “data in different magnitudes” and the figure uses “Data of Different Magnitudes.”
[Published paper](https://doi.org/10.1111/cgf.14559) ·
[Author manuscript, Figure 1](https://arxiv.org/pdf/2204.09548v1#page=5) ·
[Coding data](https://osf.io/download/q9n8m/)

Only the published catalogs are available for labeling. Upgrading from a test build switches preview
preferences to their published counterparts and discards decisions made with the preview catalogs.

## Export

One line per currently reviewed image. Unlabeled/skipped images are absent. Ordinary decisions have null taxonomy fields
and an empty pitfall list. Pitfall decisions are charts with high_quality false and retain their original taxonomy
version.

```json
{
    "file_name": "images/sales-by-region.png",
    "label": "chart",
    "high_quality": true,
    "taxonomy_id": null,
    "taxonomy_version": null,
    "pitfall_ids": []
}
```

To assemble a sample ImageFolder dataset, place metadata.jsonl at the dataset root and copy the PNG originals from
assets/samples/ into an images/ subdirectory. For the real 5,806-image pool, see the
[revision-pinned ChartPF import](server/README.md#chartpf-import) and
[ImageFolder export instructions](server/README.md#load-an-export-as-imagefolder).

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run test:server
npx expo export --platform all
```

The domain tests check quality/pitfall invariants, idempotency, one current label per image, persistence validation,
skipping, historical taxonomy versions, export contents, undo, focal-point pinch geometry, elastic limits, gesture
handoff, and swipe thresholds.

The browser regression scripts cover directional icon fades and haptic requests, desktop and mobile touch gestures (
including pinch-to-pan, canceled touches, and snap-back), export download, persistence, simulated storage failure/retry,
and unavailable images. Actual vibration still needs a physical device with haptics enabled. With the development server
running on port 8087:

```sh
npx playwright install chromium
npm run test:web
```

Set CHARTER_URL to use another server URL. On Windows, an installed Edge browser can be used instead of downloading
Chromium: set PLAYWRIGHT_CHANNEL to msedge (PowerShell: $env:PLAYWRIGHT_CHANNEL = 'msedge'). Browser checks use isolated
contexts and do not change your normal browser's saved labels.

Acceptance should cover tap feedback, double-tap, all swipe directions, a short swipe, icon actions, panel dragging,
pitfall selection/cancel/submit, undo, reload, appearance/vocabulary changes, fullscreen pinch/pan/zoom/download,
completion, and the exported manifest. Simulate a storage-write failure to verify selection retention and Retry. Block
an image request to test Retry/Skip. Repeat on a physical Pixel in Chrome, including installation over HTTPS; native
gestures and file sharing need device testing too.

## Code map

- src/app/: Router screens and web document.
- src/components/: gesture card, pitfall sheet, controls.
- src/domain/: shared workspace/catalog contracts and validation, independent of React Native.
- src/application/workspace-gateway.ts: persistence/network boundary used by the workflow.
- src/infrastructure/: local and HTTP workspace adapters and platform session storage.
- src/providers/labeling-provider.tsx: workflow coordination, pending operations, and session/workspace transitions.
- src/lib/labeling.ts: decisions, validation, queue, undo, and export schema.
- src/data/: bundled image manifest and pitfall taxonomies.
- assets/samples/: synthetic PNG images and SVG originals.
- scripts/generate-samples.py: optional deterministic sample/icon generation; requires Python pymupdf.
- server/: HTTP/auth boundary, mutation service, transactional repository, migrations, importer, operations CLI, and
  integration tests.

## Next milestones

1. **Team integration:** pilot the ChartPF import with the team and agree on hosting ownership and high-quality
   criteria. Measure image load times and memory usage on the target Pixel to guide preview optimization.
2. **Research catalogs:** review both catalogs with the team against their original publications.
3. **Production operation and acceptance:** HTTPS deployment, perimeter rate limiting and monitoring, password
   forgotten-password recovery workflow, scheduled backups, physical Pixel testing, and a restore in the chosen hosting
   environment.
   No external hosting resources have been created or deployed.

Server-mode queues and exports derive from server-confirmed state. The local demo is not an offline queue for the server
service.

## Maintenance

See [architecture and contribution conventions](docs/architecture.md) for ownership, styling, copy, icons, session adapters, and validation. Route files now export feature screens; reusable fields and typed styles serve native and web.
