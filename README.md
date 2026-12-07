# Charter

Swipe app for labeling charts: right = Chart, left = No Chart, up = Pitfalls, double-tap = High Quality.
Expo SDK 58 / React Native web app with a Node + SQLite server. Built for Chrome on a Pixel.

## Run it

Needs Node 24.13+. Run `npm ci` once.

```sh
npm run server:manage -- demo     # first run only: admin + 8 sample images
npm run server                    # terminal 1: API on :8090
npx expo start --port 8087        # terminal 2: app; press w to open the browser
```

Open `http://localhost:8087`, set **Server URL** to `http://localhost:8090`, sign in.
Keep port 8087: the API only accepts that browser origin.
For real data use `setup admin@example.org` instead of `demo`, then
[import ChartPF](server/README.md#import-images).

## Test on a phone

**USB** (the build you will actually test):

```powershell
adb reverse tcp:8087 tcp:8087
adb reverse tcp:8090 tcp:8090
npx expo start --web --no-dev --minify --port 8087
```

Open `http://localhost:8087` on the phone. Server URL: `http://localhost:8090`.

**Wi-Fi:** see [server/README.md](server/README.md#phone-over-wi-fi).

## Restart

Stop both terminals with `Ctrl+C` and start them again. If a port stays busy:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 8090, 8087 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

## Checks

```sh
npm run lint && npm run typecheck && npm test && npm run test:server
npm run test:web      # needs the web app on :8087; on Windows set PLAYWRIGHT_CHANNEL=msedge
```

## Pitfall catalogs

Lan & Liu (76 terms, `lan-liu` v2025) and Lo et al. (74 terms, `lo` v2022). Both are CC BY 4.0 sources.

- Lan & Liu, [paper](https://doi.org/10.1109/TVCG.2024.3456341), [FlawViz](https://flawviz.github.io/)
- Lo et al., [paper](https://doi.org/10.1111/cgf.14559), [coding data](https://osf.io/download/q9n8m/)

## Export

Settings → Export gives `metadata.jsonl`, one line per labeled image:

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

Pitfall decisions are `chart`, `high_quality: false`, with the taxonomy and pitfall IDs filled in.
To load it as a Hugging Face dataset, see [server/README.md](server/README.md#export-as-imagefolder).

## Not done yet

- HTTPS hosting and a hosting owner
- Real-Pixel acceptance test as an installed PWA (there is no service worker; no offline mode)
- Resized image previews (the server sends originals)
- In-app password recovery (operators can [reset an admin](server/README.md#reset-an-admin-password))
- Team check that every catalog entry and category matches its paper (a people task, no code)

More: [docs/architecture.md](docs/architecture.md), [docs/continuation-checklist.md](docs/continuation-checklist.md).
