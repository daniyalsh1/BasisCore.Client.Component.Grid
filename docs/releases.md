# Release Editions And Versioning

## Current Review Candidate

| Branch | Edition | Package version | State |
| --- | --- | --- | --- |
| `master` | Template 4 + opt-in Guide | `1.6.0-rc.9` | Server-filter focus/debounce fix; local review candidate |
| `basisfly/template4-core` | Template 4 core, without Guide | `1.5.0-rc.1` | Preserved at `30e0aae`; approved by the requester |
| `basisfly/template4-guide` | Template 4 + opt-in Guide | `1.6.0-rc.1` | Feature commit `573e16b`, based on `30e0aae` |
| `basisfly/template4-with-guide` | Full Template 4 + Guide snapshot | historical `1.4.2` | Backup at `ada5e1f`, not a publishable new release |
| `basisfly/template4-upstream` | Earlier full-feature PR preparation | historical `1.4.2` | Preserved, not used for the core PR |

The backup branch points to exactly the complete tracked state before the split.
It preserves Persian/English desktop/mobile, tutorials, docs, tests and served
studio assets. Untracked IDE files/old local asset snapshots are not releases
and are not added to any backup commit. No existing history is reset/rebased.

The preserved core change removes tutorial source/types/styles/examples, not merely its
button. HTML row/bulk operations, headers, filters, selection, language and mobile
features remain native. Public component production dependencies are unchanged.

The Guide candidate reintroduces only tutorial code/types/styles/examples on top
of Core. It retains Core's release tooling, editable studio, refresh fix and
native FA/EN desktop/mobile behavior. It does not merge the backup wholesale.
The guide runtime is bundled, but no help button or Guide instance is initialized
without a valid root opt-in and configured steps. Templates 1-3 are unchanged.

## Publication Policy

- `1.4.2` is the upstream baseline. Never publish a different artifact under it.
- `1.5.0-rc.1` identifies this core preview, not production approval. Any changed
  distributed candidate must get a new RC number instead of overwriting rc.1.
- After maintainer review/acceptance, the intended core stable version is 1.5.0.
  No stable tag, npm publication or deployment is performed here.
- `1.6.0-rc.1` identifies the separately prepared Guide candidate. It is not a
  stable release or a published package. Any changed distributed candidate
  needs a new RC. Never publish the backup's historical package.json.
- `1.6.0-rc.2` corrects global-search visibility without changing filter payloads
  or requiring widget edits. Use a new asset URL/version or invalidate caches
  when replacing an already served RC.1 bundle.
- `1.6.0-rc.3` protects managed operation menus against legacy layout rules and
  dismisses them on page scroll/resize. It includes the RC.2 search correction;
  the new distributed bytes must use a new asset version/cache identity.
- `1.6.0-rc.4` restores native refresh loading, including existing image/callback
  loader options. It includes RC.2/RC.3 and uses a new asset/cache identity.
- `1.6.0-rc.5` gives mobile row operation menus their own layout for widgets
  using legacy table-only CSS, without changing desktop or bulk menus.
- `1.6.0-rc.6` removes the rectangular fill behind hovered and selected table
  cells, preserving the existing rounded corners and state colors.
- `1.6.0-rc.7` scopes a row background override to Template 4 tables so the
  BasisPanel theme cannot reintroduce rectangular fills. Use a new asset URL
  rather than replacing the old JS at a long-cached URL.
- `1.6.0-rc.8` adds opt-in custom toolbar actions and equal three-column mobile
  toolbar buttons, preserving the grid's RTL/LTR direction.
- `1.6.0-rc.9` preserves server-filter inputs and focus when results arrive,
  and debounces remote text-filter requests by 300 ms; Enter submits immediately.
- Keep guides additive to the accepted core. Do not blindly merge the backup
  into master: it has the old package number, tutorial-dependent tests and the
  old compiled shell. Port only the feature delta, retaining core fixes,
  reproducible studio source, version metadata and original template isolation.

## Local Review

```sh
npm ci --legacy-peer-deps
npm --prefix demo/template4 ci
npm run build:demo
npm run dev -- --host 127.0.0.1 --port 18477 --no-open
# Second terminal, while the preview server is running:
npm run test:release
npm pack --dry-run --ignore-scripts
```

`test:release` leaves fresh production artifacts and types after comparison
builds. It requires local Git history containing the baseline and Chrome (or
Playwright Chromium via BROWSER_CHANNEL). Browser suites mock network data and
font assets; test success is not certification for every downstream widget.
The historical `rel` and `pub` scripts now both run the production build and
declaration emission; neither publishes to npm. Output cleanup is handled by
Webpack instead of Windows-only shell commands or a missing declaration tool.

The component options `culture.template` and `presentation.view` are not package
version selectors. `template4` remains opt-in; old templates remain available.
Guide removal does not fix the pre-existing Template 4 migration limitations:
remote filters, some old layout/edit options and external selector/lifecycle
contracts still need review before broad rollout. No PR/push until approval.

## Core Verification: 2026-11-11

- `npm run test:release`: passed, including both type checks, studio units,
  production/type builds and version/artifact assertions.
- Legacy parity: 216 scenarios passed; 72 original files and 24 Grid methods
  matched the upstream baseline before execution.
- Nine core browser suites passed: edition/storage, English, filters, headers,
  lifecycle, mobile cards, mobile list, panel transfer and selection.
- Panel transfer includes 83 checks; filter modes cover 32 native combinations.
- FA/EN desktop and 320/390px mobile screenshots inspected. Tutorial UI absent;
  mobile grids had no horizontal overflow. Font/icon assets used cached fixtures.
- Backend services, physical phones, Safari/Firefox and universal old-widget
  migration compatibility were not tested. Existing migration limits remain.

## Guide Candidate And Storage

The Guide feature was prepared on `basisfly/template4-guide`, then fast-forwarded
onto local `master` at the requester's direction. The previous Core tip is kept
on `basisfly/template4-core`; `basisfly/template4-with-guide` remains untouched.
Compare against the Core branch for the additive feature, documentation/tests,
demo metadata and release identity. For a Guide-only upstream PR, the target
must already include the Core history; otherwise the PR also includes Core.

The editable Guide studio writes `basiscore-grid-template4-guide-datasets-v1`.
Archived `material-list-studio-datasets` data is a read-only import fallback;
only known unchanged built-in tours are upgraded in memory. Custom guide text,
rows and settings are preserved. Core's separate key is neither read nor
overwritten. This isolation concerns the demo only, not consumer grid data.

No fetch/push, PR creation, tag, deployment or package publication is performed.
The requester will push `master` after reviewing the local commits.

## Guide Verification: 2026-11-11

- Library/studio type checks and studio unit tests passed.
- All 216 legacy parity scenarios passed during the release pipeline; 72 original
  files and 24 Grid methods still matched the upstream baseline.
- Production bundles, declarations, demo generation and `npm test` passed with
  `1.6.0-rc.1` identity and Guide APIs/assets included.
- The combined `test:release` process received SIGTERM before the final browser
  suite completed. The entire `npm run test:template4` stage was rerun separately
  and exited successfully: all 15 suites passed, including the final studio
  action scenario and custom dataset IDs. The interrupted combined run is not
  reported as a successful end-to-end command.
- `npm pack --dry-run --ignore-scripts --json` verified the package layout and
  Guide declarations/docs, without publishing or bundling private demo dependencies.
- FA desktop/mobile spotlight screenshots inspected; EN/LTR guide bounds,
  320/390px views, touch, keyboard/focus and inert action previews tested.
- No changes to Core's processing managers, legacy templates, defaults or
  production dependencies. Guide opt-out initializes no tour; old Core/archive
  demo storage remains untouched.
- Live backends, physical devices and Safari/Firefox are untested. Existing
  Template 4 migration limits still apply; Guide does not repair those contracts.

## Search Visibility Correction: 2026-11-15

- `1.6.0-rc.2` fixes a Template 4 regression: an omitted `presentation.search`
  previously showed global search for every filter mode. Global search now
  defaults to visible only for `filter: 'simple'`, including the default mode.
  `row`, `advanced`, `none` and legacy `false` hide the entire field and badge.
- Explicit `presentation.search: true`/`false` still wins. The studio's search
  toggle intentionally uses this override. No consumer widget edits are needed;
  `Flight-Onewaylist.html` already sets `advanced` without a search override.
- The new regression assertion failed against RC.1 before the one-line fix.
  RC.2 passed `npm run test:release` end to end: both type checks, studio units,
  all 216 legacy comparisons, production/type/demo builds, artifact tests and
  all 15 Template 4 browser suites. Filter tests cover 48 native combinations
  and 144 search-visibility overrides/defaults on desktop/mobile.
- The production `dist/basiscore.grid.component.min.js` was separately loaded
  through native BasisCore and checked in 16 RTL/LTR desktop/mobile scenarios.
  Row/advanced filter controls remained available; no page errors occurred.
  Desktop and phone screenshots were inspected.
- Production component output: `dist/basiscore.grid.component.min.js` (or its
  unminified sibling). Deploy through the existing `grid.grid` repository URL;
  invalidate the old asset cache or use a versioned URL. The component still
  requires the host's BasisCore runtime; it is not the standalone `Grid` bundle.
- No commit, push, npm publication, panel upload or backend request was performed
  for this fix. Physical devices and Safari/Firefox remain untested; the other
  migration limits listed above are not addressed by this visibility correction.

## Operation Menu Correction: 2026-11-15

- `1.6.0-rc.3` includes RC.2 and fixes the conflict between legacy cell-relative
  menu CSS and Template 4's viewport-relative native popovers. Old positive and
  negative important offsets and more-specific absolute/transform rules were
  reproduced before the fix; no consumer widget/configuration is changed here.
- `MaterialTemplate.ts` owns geometry only for its managed `.iconsOperations`
  / `.iconsDetail` popovers, retaining the original nodes, custom width and
  handlers. Menus are viewport-bounded, flip above bottom-edge triggers and
  retain native Escape/light-dismiss. Grid scroll, outer scroll that moves the
  trigger and resize dismiss them; internal menu scroll and queued outer scroll
  events with unchanged anchors do not. Global listeners are removed on disposal.
- `GridGuide.ts` removes live geometry only from the inert preview clone, so
  opening an action menu before starting its tutorial cannot detach the preview.
  `action-guide.browser.cjs` covers that sequence without executing real actions.
- `operation-menu.browser.cjs` covers 16 legacy-CSS/RTL/LTR/desktop/mobile
  fixtures and 64 row/bulk anchors, custom widths, original handlers/nodes,
  bottom-edge flipping, 320px oversized menus and scroll/resize behavior.
- Verification passed: library/studio type checks and units, 216 legacy
  comparisons (72 original files and 24 Grid methods unchanged), production
  bundles/declarations/demo generation, artifact assertions and the final
  `npm run test:template4` run with all 16 suites. The initial combined release
  command lost its local preview server before browser tests, so it is not
  reported as an end-to-end pass. Intermediate mobile/scroll regression failures
  were corrected and covered before the final successful complete browser run.
- The independent four-Visa-widget consumer test passed. The final minified
  component was also loaded through native BasisCore with all four Visa CSS
  variants restored to their original conflicting offsets in memory: 12 row/bulk
  position/handler checks passed, with no page errors. The four widget file hashes
  remained unchanged. Desktop/mobile screenshots were inspected.
- Production output: `dist/basiscore.grid.component.min.js`, 369786 bytes,
  SHA-256 `499a930439edd6bbfd1c270802aa894c90282b352ef97282d98183fbb6c79fa8`.
  Its local HTTP response was checked byte-for-byte against the built file,
  including the RC.3 banner and absence of dev-server code. Use a new asset URL
  or invalidate caches when uploading it to the panel.
- No commit, push, package publication or production deployment was performed.
  Live backend actions, physical devices and Safari/Firefox remain untested.
  Browsers without native Popover retain the old fallback; unrelated custom menu
  markup is not automatically standardized by this adapter.

## Refresh Loading: 2026-11-16

- `1.6.0-rc.4` connects the existing `showUIProgress()` / `hideUIProgress()` hooks
  to Template 4 instead of returning without UI feedback. The same refresh
  callbacks and source replacement drive start/completion; no widget edits,
  new configuration flags or artificial component delays are required.
- Default loading retains current rows at reduced opacity, reuses the original
  bundled animation and marks the data region/refresh button busy. The status is
  separate from the busy content for assistive technology. Existing controls
  remain usable, including ongoing server-filter typing and legacy refresh spans.
  The indicator is centered in the visible portion of long desktop/mobile lists;
  scroll/resize listeners exist only while loading and are removed on disposal.
- Legacy `loader: false`, image URLs and trusted HTML callbacks are supported.
  Callbacks run once per request. Empty responses, synchronous loader/refresh
  exceptions and reset/disposal clear state; the original exception is rethrown.
  Network failures without a replacement source remain the host's responsibility.
- The new native sample is `/component/configuration/mobileDesign/loading.html`.
  Its BasisCore refresh source receives a mock response after 1.8 seconds, only
  for presentation. It offers table/mobile and default/off/image/HTML settings;
  no backend data is requested or modified.
- The missing indicator was reproduced before implementation. The release
  pipeline passed library/studio checks, studio units, all 216 legacy comparisons,
  production bundles/declarations/demo generation, artifact checks and all 17
  Template 4 browser suites. After the visible-area refinement, production was
  rebuilt and all 17 browser suites were rerun successfully on the final bundle.
- Loading tests cover 60 processing/view/direction/loader configurations, refresh
  payload/encoding and retry preservation, view changes, empty responses, custom
  content, exceptions, disposal and uninterrupted remote filter focus/typing.
  The real native sample was checked at 1440/390/320px, including stable populated
  grid dimensions, visible indicators, delayed completion and reduced motion.
  Desktop/mobile loading screenshots were inspected.
- Source parity now protects 72 original files and 23 unchanged Grid methods.
  `tryLoadData()` joins the explicitly reviewed shared hooks solely for the
  Template-4-only error cleanup; legacy renderers, loaders and thrown errors
  retain their behavior. No existing template defaults or payload fields changed.
- Final minified component: 373706 bytes; SHA-256
  `edd5baa5a8d8b8704285681213ee666f98b28deb2e78579753b90a32a6fa958a`.
  Its local HTTP bytes/version were verified against the production file.
- No commit, push, npm publication or deployment was performed. Backend services,
  physical phones and Safari/Firefox remain untested; unrelated migration limits
  still apply. Existing Webpack/Vite deprecation/size warnings remain visible.
