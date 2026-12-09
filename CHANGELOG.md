# Changelog

All notable changes to Charter are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

Add a line under **Unreleased** as each change lands. When releasing, rename that heading to the
new version and date, bump `version` in `package.json` and `app.json`, and tag the commit.

## [Unreleased]

## [1.1.0] - 2026-12-10

A UI overhaul with a re-review workflow.

### Added

- **Review labels** page (Settings → Review labels) showing exactly what an export will contain,
  with outcome filters that can be combined, sorting by image order (either direction) or outcome,
  and a quick-scroll handle for long lists.
- **Revert decision**: open any of your decisions to send the chart back to a re-review queue.
  Reverted charts get their own queue and progress on the main page.
- **Bulk revert**: select several decisions (Select button, or long-press a row) and revert them
  together after a confirmation.
- Admins can switch to **Team labels** to compare reviewers per image and spot disagreements.
- **Saved servers** on the sign-in page: servers you have used are remembered, checked live
  (online with response time, or not responding), and picked from a sheet instead of retyping
  addresses. Servers can be added or forgotten there.
- Show-password toggle on the sign-in form.
- Six accent colors on a dedicated **Appearance** page.
- Keyboard shortcuts on the web: ← No Chart, → Chart, ↑ Pitfalls, H High Quality, Z undo.
- Settings now shows which account is signed in.

### Changed

- Errors appear as dismissible notifications at the top of the screen instead of inline text, so
  pages no longer shift when something goes wrong. Failed saves keep a Retry action.
- Pitfall sheet: one **View (N)** button shows your selection; from there you can go back to
  editing or submit.
- Main page buttons are ordered Revert, No Chart, Chart, High Quality, Pitfalls.
- Settings, Account and Team accounts use stacked cards with tighter corners and no outlines.
  Section titles were removed from Settings, and the Settings and back buttons are icon-only.
- The team account list's refresh button is an icon.
- Downloading `metadata.jsonl` moved from Settings to Review labels.

### Upgrade notes

- The server adds the re-review queue to its database (migration `003`) automatically the next
  time it starts. No manual step is needed.

### Removed

- The separate counters and export section on the Settings page, replaced by Review labels.
