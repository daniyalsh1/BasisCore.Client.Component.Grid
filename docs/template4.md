# Template 4

This document describes `1.6.0-rc.9`, the additive Guide candidate now on
`master`, prepared on `basisfly/template4-guide`. Core `1.5.0-rc.1` is preserved
on `basisfly/template4-core`.
See [release versions](releases.md).

Activate with `culture.template: 'template4'`; no existing template is replaced.
The existing BasisCore component, data sources, refresh/selected source callbacks,
process managers, sorting and pagination remain in use.

## Presentation

`presentation.view` accepts `table` (default), `list`, `grid` and `mobile`.
Mobile is a presentation of Template 4, not a registered Template 5. Set it
explicitly; `culture.deviceId: 2` alone does not select this presentation.
`density` accepts `comfortable` or `compact`.

The optional `titleKey`, `subtitleKey`, `imageKey` and `badgeKey` map columns to
card/list content. Mobile renders remaining columns vertically. A column named
`operation` uses its original trusted `cellMaker` HTML in the top action group;
it is not repeated in the body. No details button or inferred date footer is added.
`rowActions`/`onRowAction` supply the optional built-in action if no operation
column exists. Interactive trusted `operation.title` HTML supplies mobile bulk
actions; otherwise the selected-row bar shows count and clear only.

## Language

For English/LTR desktop and mobile configuration, see the
[English sample and complete label dictionary](template4-english.md).
The existing `direction` and `culture.labels` options remain the contract;
changing direction alone does not translate column titles or application HTML.

## Filtering

- `filter: 'none'`: no global search or column filters by default.
- `filter: 'simple'`: global search, no column filters (also the default mode).
- `filter: 'row'`: inline desktop column filters, no global search or advanced panel.
- `filter: 'advanced'`: an expandable desktop panel, no global search or inline inputs.

Since `1.6.0-rc.2`, global search follows `filter: 'simple'` by default, matching
templates 1-3. Legacy `filter: false` also hides it. An explicit
`presentation.search: true` enables it in any mode; `false` hides it even in
simple mode. The studio deliberately sets this override for its search toggle;
widgets without the override need no configuration changes. The `kbd` decoration
is inside the search field, so hiding search hides the entire field and badge.
The component itself does not register a keyboard shortcut for that badge.

`presentation.filterMode: 'header'` replaces titles with inputs in desktop row
mode. Otherwise titles and inputs occupy separate aligned rows.
`presentation.showHeaderFilters` hides/shows the filter row without clearing
active values or sending a request. `true` explicitly opts into separate rows.

In mobile, row and advanced both use the same expandable typed column-filter
panel; the stored desktop options are not changed. Select inputs use
`filterData.fixValues` or current source values. `filterData.inputType` supports
`search`, `number` and `date`. Remote autocomplete is not implemented by Template 4.
For server/mixed processing, the backend still needs to implement its existing
filter/sort/page contract; callback payload tests are not live backend tests.
Remote row-filter selects currently send plain lowercase values rather than the
legacy remote `{id, value}` objects. Global query is sent for simple mode, not
combined with a remote row-filter object. Do not migrate remote select/autocomplete
or combined-search widgets without adapting/testing that contract first.

Paged grids with server-side search (`server` or `mix` with server search) send
text filters after a 300 ms pause; Enter applies pending text immediately.
Select, date and client-side filters still apply immediately. Incoming results
do not replace the filter panel's text inputs.

## Refresh

With `refresh: true`, Template 4 retains `div[data-bc-refresh-container]` and its
descendant `span`. Existing widget code such as
`document.querySelector('[data-bc-refresh-container]').querySelector('span').click()`
still uses the same native refresh callback and payload. The visible button is a
form-safe keyboard-accessible `button`; clicking either target fires once.
`refresh: false` omits the control. No widget/config migration is needed for this
refresh selector; other DOM/migration limitations still apply.

## Refresh Loading

Since RC.4, the existing `tryLoadData()` / `setSource()` lifecycle drives loading
in table, list, card and mobile presentations. No new widget settings are needed:
the default `loader: true` dims existing rows, shows the original bundled loading
animation and marks content/refresh as busy until the next source arrives.
`culture.labels.loading` overrides the status text (RTL/LTR fallbacks exist).
The native controls stay usable; loading does not interrupt server-filter typing
or change refresh callback count, payloads or retry behavior.

Existing loader options remain supported:

```js
loader: true,                         // Default bundled animation.
loader: false,                        // No visual loading state.
loader: '/assets/loading.gif',        // Custom image URL.
loader: () => '<strong>Loading...</strong>', // Trusted application HTML.
```

Use one `loader` entry in a configuration, not all four. A callback is invoked
once per request, just like the legacy hook. Its HTML has the same trust boundary
as `cellMaker`; do not return unescaped user content. Custom image URLs are set
through the DOM image API. Empty responses also clear loading; disposal/reset
clears state and custom markup. Synchronous refresh/loader errors clear only the
new template's busy state and rethrow the original error. Async network failures
without a replacement source are not automatically observable by the grid;
the host still owns error reporting, retries and reset. No artificial completion
timer is used by the component. Reduced-motion settings stop the bundled motion.

Open [the native loading sample](../wwwroot/component/configuration/mobileDesign/loading.html)
at `/component/configuration/mobileDesign/loading.html`. Its 1.8-second mock
response is demo-only; desktop/mobile and all four loader choices are available.

## HTML Operation Menus

Existing `.iconsOperations` / `.iconsDetail` HTML and the `.show` toggle remain
supported; do not replace application handlers or rewrite each widget. With the
native Popover API, Template 4 shows the original menu node in the top layer.
Since RC.3, the adapter owns its viewport geometry using inline important layout
properties, so legacy `left: 100% !important`, absolute positioning, transforms,
insets, margins and transitions cannot detach it from the trigger. Custom width,
content and action handlers remain intact; oversized menus are constrained to
the viewport with scrollable contents. No global panel stylesheet is changed.

Since RC.5, mobile row menus have their own sizing and layout, independent of
the legacy panel's table selectors. Direct `.iconItem` children appear in a
vertical list, each with its label and icon on the same row. The widget still
owns the markup, `.show` toggle and action handlers.

Menus are centered on the trigger, clamped to the viewport and flipped above
when there is insufficient room below. Grid scrolling, outer-page scrolling that
moves the trigger and window resize dismiss the menu; scrolling inside the menu
or queued outer scrolls that do not move the trigger do not. Escape and light-dismiss
remain native. The adapter removes its global listeners on disposal. Browsers
without Popover keep the widget's `.show` toggle; mobile fallback menus open
under the trigger and can be clipped by scrolling containers. Templates 1-3
never use this adapter. This does not standardize unrelated HTML menus.

## Selection

`selectable: 'multi'` uses checkboxes; `single` uses radios and ignores select-all;
`false`/`none` disables selection. Single selection replaces the previous selected
row even across pages. Events still flow through `selectedSourceId`.
`grid.getSelectedRows()` reads selection; `grid.setSelectedRows(rows)` is a new
Template-4-only helper and rejects legacy instances. In single mode it keeps only
the first supplied row. It matches row objects by identity, not an assumed key.

## Header

```js
headerMaker: element => '<h3>Passenger details</h3><p>Identity and age groups</p>',
```

Like `cellMaker`, `headerMaker` accepts trusted application HTML. It can also
populate the supplied element and return nothing. It runs once per instance
(again on reset), not during sort/filter/page redraws. Omission/empty output
creates no header. Escape untrusted values yourself; these callbacks are not an
HTML sanitizer or safe handlers for user-provided code.

## Custom Toolbar Actions

Set the optional `toolbarActions` array in a Template 4 grid's JavaScript options:

```js
toolbarActions: [
  {
    id: "add-route",
    label: "Add route",
    icon: "lni-plus",
    cssClass: ["route-action", "route-action-primary"],
    onClick: () => openRouteForm(companyId, "oneway"),
  },
  {
    id: "print-routes",
    label: "Print routes",
    icon: () => createPrintSvg(),
    onClick: ({ selectedRows }) => printRoutes(companyId, selectedRows),
  },
],
```

- Use unique IDs within each grid. Buttons follow array order and expose
  `data-grid-toolbar-action` for external selectors. Classes are added to
  the actual button; `cssClass` accepts a string or array of strings.
- Labels are plain text. Omit the icon, use a single `lni-*` class, or
  return a fresh detached SVG root or image from trusted application code.
  The grid does not parse icon HTML or sanitize the nodes returned by
  application code. Do not pass untrusted markup, URLs or SVG nodes to factories.
- The callback receives the native click event and the current
  `grid.getSelectedRows()` result. Use a closure for additional arguments.
  For server-paged grids this only includes rows held by the current grid.
- Actions are separate from row and bulk menus. On mobile, configuring actions
  enables a three-column toolbar with equally sized action, refresh and filter
  buttons. The grid's `direction` controls which side each row starts on.
  Buttons are not recreated by sorting, filtering or paging. The option is
  JavaScript-only; JSON strings do not become callback functions.

## Guide

Set root `guide: true` or a valid object to enable configured column/global
steps. Missing/false or no steps means no help button and no Guide instance.
The runtime/styles are included in this edition; activation remains opt-in.
Ordinary Core configurations work without new Guide settings.

`columns.<name>.guide` describes that column or supplies several `steps`.
`priority` orders column and global steps together (smaller numbers first).
Global `guide.steps` and `guideTargets` also support page controls outside the
grid. Metadata `id`, `lid`, `revision` are positive integers when supplied;
`schemaVersion` is 2. `lid` is metadata, not automatic text translation.

Desktop guidance includes the column header and first current row; mobile
highlights the corresponding label/value group. `optional: true` skips missing
targets; a required missing target shows a notice instead. No action executes.
Read the [JSON guide](guides/flight-routes.md), [HTML action contract](guides/actions.md)
and [English labels](template4-english.md) before authoring a tour. The
[complete guide reference](guides/grid-guide.md) documents the runtime contract,
configuration, target resolution and limitations.

## Styles And Lifecycle

`src/asset/template4.css` is the editable, scoped library stylesheet. It is loaded
only when a Template 4 instance is created. It uses the BasisPanel-hosted LineIcons
stylesheet and bundles the matching font locally. Provide Vazirmatn in the host page, or the
Tahoma/sans-serif fallback is used.

BasisCore reset/disposal closes popovers and active tours, removes observers and clears
Template 4 markers before reusing a host for a legacy template. Direct consumers
must call `grid.materialTemplate.dispose()` before removing/reusing their host.

## Migration Limits

Template 4 is not an automatic replacement for every legacy configuration.
Keep templates 1-3 for `editMode`, `widthCard`/legacy mode buttons
and remote autocomplete until those contracts are implemented/tested
for the new presentation. New views use `presentation`, not legacy mobile slot
`position` mappings. Changing only the template is not sufficient for these cases.
Explicit columns are required. Server/server-paged mixed sources require valid
`extra: {from, total}` metadata and paging enabled. Card view projects selected
fields rather than every column and does not expose the table's selection UI.
Source replacement clears selection; it is not persistent selection across
server pages. `information`/custom information-format strings are not mapped to
Template 4's footer UI. Legacy boolean/image/callback loaders are mapped to its
progress UI as of RC.4.
