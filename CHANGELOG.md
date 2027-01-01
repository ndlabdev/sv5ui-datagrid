# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- **Editing.** A paste, a fill, a replace all and an undo write the data once
  instead of once per row. Pasting 1,000 rows into 100,000 went from 25.7 s to
  26 ms, and undoing it from 25.5 s to 29 ms, measured in Node. (#60)

- **Drawing.** Moving the focus, selecting a row and resizing a column redraw
  what they change, not the page. (#78)

- **Editing.** A committed edit redraws the row it wrote, not the page. (#79)

- **Sorting.** Pinning, hiding or folding a column no longer sorts the rows
  again, and folding a rail group keeps a sort by a column inside it. (#81)

- **State.** `getState()` writes the empty parts too: no sort, no filter, no
  format rule, no share, the standard density. Restoring a state, a saved view or
  a link can now turn those off, and a reader who cleared an `initial` sort no
  longer gets it back on the next load. A part that is absent is still left
  alone, so a state saved by an older version behaves as before. (#64)

### Fixed

- **Import.** Leaving a review no longer deletes rows of the grid. A staged row was
  taken out by its id, so a file that repeated an id the grid held took the
  original row with it, on cancel and on commit alike. Staged rows whose id is
  missing, repeated or taken now carry a stand-in id during the review, so every
  row can be told apart, and `onCommit` still gets the ids the file wrote. (#56)

- **Keyboard.** With focus on a pinned row, F2, Enter, typing, paste, Space,
  Shift+arrow and Alt+arrow acted on the body row of the same number, and paste
  on a header group wrote into the body. A pinned row draws no editor and takes
  no part in the selection, so there these keys now do nothing. (#57)

- **Editing.** Pasted text keeps the type of the column. `false` lands in a
  boolean column as `false`, `1,200` in a number column as `1200`, and a day in a
  column of `Date`s or timestamps as one. All three were written as text. A date
  column with its own `parse` or `schema` still gets the text. (#58)

- **Editing.** A cell copied from a spreadsheet with a line break in it stays one
  cell. It became two rows, and everything below it landed one row too low. (#58)

- **Editing.** A commit that waits for an async validator is written once however
  many times Enter is pressed, is dropped by Escape, and no longer closes an
  editor opened on another cell meanwhile. Row editing had the same three
  faults. (#59)

- **Filtering.** The set filter offers every value of the column. It stopped at
  the first 200 without saying so, and its search looked only through those. The
  panel draws the list as it is scrolled, and in the filter row a column with
  more than 200 values opens that panel. (#61)

- **Date columns.** A `dateFormat` that names its own parts, such as `year`,
  `month` or `hour`, draws those parts. It threw while the cell was drawn, which
  took the page down. (#107)

- **Grouping.** A group footer reads through `policy()` like the group header and
  the grand total do. It showed the real total of a masked column. (#62)

- **Server row model.** `fetchAll()` rejects when a batch fails. It resolved with
  the rows it had, so an export looked complete and was not. Every batch now asks
  with the sort and the filter the export started with, and turning the page
  meanwhile no longer cuts it short. (#63)

- **Filtering.** A date filter that uses "not equal" survives `setState`,
  `persistState` and a saved view. It was dropped on the way back. (#65)

- **`<DataGrid>`.** New `columns` leave the rows alone. They also assigned `data`
  again, which threw away every edit committed since. (#66)

- **Pagination.** A page set by the app stays while a cell on another page has
  focus. (#80)

- **Header.** The filter and menu buttons of a right-aligned column sit at the
  start of its header. They covered the title, and a click meant to sort opened
  the filter. (#108)

- **Import.** A workbook whose sheets were reordered gives the sheet that was
  asked for. (#83)

- **Import.** An empty row in a workbook no longer takes the row below with it.
  A malformed worksheet is read in one pass, and one with more columns than a
  spreadsheet has, or more than 4,000,000 cells, is refused. (#98)

- **Conditional formatting.** A rule restored from a snapshot or a share link
  styles the text, the colours and the borders of a cell, and drops any other
  declaration or class. A class the app uses in a rule of its own is kept. (#96)

- **Share links.** A link longer than the grid writes, or that unpacks to more
  than a state can hold, is not read. (#97)

- **Pivot with `policy()`.** The headers and ids of the columns a pivot crosses
  by are masked like the cells. (#99)

- **CSV.** A cell that starts with a full-width `=`, `+`, `-` or `@`, or with a
  line feed, is neutralized too. (#100)

## [2.1.1] - 2026-12-18

### Changed

- **Package.** The `sv5ui` peer range is `^2.7.0 || ^3.0.0-0`, so the grid
  installs next to sv5ui 3 and its release candidates without a peer conflict.
  The grid uses neither of the two things sv5ui 3.0.0 is set to remove, the
  `sv5ui/editor` subpath and the `mode-watcher` dependency.

## [2.1.0] - 2026-10-11

One type-level break, in a minor on purpose. `DataGridLabels` gains required
members, so an application that builds its own complete table and hands it to
`mergeLabels` as the base no longer compiles. Nothing at run time changes, and
`DataGridLabelsInput`, which is what a grid is normally given, stays a subset
and is unaffected. [MIGRATING.md](MIGRATING.md) has the two lines that fix it.

### Added

- **`pivot()`.** One field gathered down the page, another across it, a measure
  where they meet. The columns come from the data, one per distinct value, so a
  value the data has not held before arrives as a column with no code changed.
  Every total is measured from the rows rather than added up from the cells
  beside it, which for an average is the difference between right and wrong.
  `totalColumn`, `totalRow` and `columnSubtotal` close the crossing, the page
  and each nested group.

- **Reading a measure as something else.** `showAs` gives a share of its row,
  its column or the whole, a running total, a change from the crossing before
  it, that change as a percentage, or a rank. `per` divides one measure by
  another under the same reduction, which is how a margin is read.

- **Ordering and trimming the crossing.** `columnKeys` states the keys and
  their order, keys with no rows behind them included; `orderColumns` ranks each
  tier by what a measure makes of it. `maxColumns` refuses rather than
  truncates, and `setPivotMaxColumns()` moves that ceiling at run time.
  `keepRows` keeps the largest or smallest few rows, with `others` gathering the
  rest into one row measured from itself so the totals still cover everything.

- **`valuesOn: 'rows'`.** Stops the measures multiplying the column axis: each
  crossing becomes one column and every group opens into one row per measure,
  at every level, so a group folded shut still shows what it measures.

- **Driving a crossing.** `Grid.PivotPanel` builds one at run time and carries
  the settings that shape how it reads; the column menu offers the two axes and
  `grid.api` has the same moves, all of it kept in a saved view. `pivotRows()`,
  `pivotColumns()` and `pivotValues()` read the axes back, `expandAllPivotRows()`
  and `collapseAllPivotRows()` work the nested tiers, and `rowsBehind()` answers
  which rows a cell was measured from.

- **A crossing on `rowModel: 'server'`.** It rides on every request and the
  column axis comes back with the rows, because a table measured over the blocks
  a client happens to hold looks exactly like a correct one.

- **A formatting rule can name a pivot measure.** `conditionalFormatting()`
  aimed at `{ measure: 0 }` paints every crossing of that measure and scales it
  across the whole crossing. Generated column ids cannot be written into a rule;
  the measure's place in `values` can. The XLSX export carries it across.

- **`flashCells()`.** Marks a cell for a moment when its value moves, with a
  direction where both the old and the new value are numbers. Only the cells on
  screen are remembered, a batch of changes shares one timer, and a reader who
  asked for reduced motion gets no marks. Its `columns` option takes a predicate
  as well as a list of ids, which is the only way to narrow it to the columns a
  crossing generated. Rows must arrive as a new `data` array.

- **`stickyGroups`.** Keeps the group rows a reader is inside pinned under the
  header, one line per level. It needs `virtualization()`, the one thing that
  knows where a row sits against the scroll, and works the same under
  `grouping()`, `tree()` and `pivot()`. The lines are `inert`, so they add no tab
  stop and a screen reader hears each group once.

- **`headerHeight` and `groupHeaderHeight`.** Both in pixels, both following the
  row height when left off. The second counts per tier rather than for the lot,
  which is what a pivot's column axis reaches for. Neither goes into a snapshot.

- **`DataGridLabels` gains the strings a crossing needs, and the theme two
  slots.** The panel's own chrome, `pivotAggs` naming the nine reductions and
  `pivotShares` the seven readings, and `crossedRows` with
  `crossedFilteredRows` for the count beneath a crossed grid, all of it in
  twelve languages. The slots are `stickyGroupRows` and `stickyGroupRow`.

    `DataGridLabels` is the complete table, so this is the one type-level break
    noted at the top. `DataGridLabelsInput`, which is what a grid is normally
    handed, stays a subset and is unaffected. The two maps override one entry at
    a time, the way `textOps` does.

- **`GridFeature.columns`.** A feature can reshape the column definitions the
  grid draws, asked in registration order. This is the extension point that made
  a crossing reachable from outside at all, and a generated column is a column
  like any other: it filters, it exports, it takes part in a snapshot.

### Changed

- **A flash answers to its own clock, fades, and is yours to restyle.**
  `flashCells()` held one timer for every mark and restarted it on each batch,
  so under the stream it exists for, nothing let go: a cell that changed a
  second ago kept its outline for as long as any other cell kept moving, and a
  grid fed by a socket filled up with marks that no longer meant "just now".
  Each mark now carries the moment it was made and lets go on its own, still
  through one timer, which is set to the earliest expiry and sets itself again
  for the next.

    The mark also fades over that time rather than blinking out, so a change
    from half a second ago reads as older than one that has just landed. The
    fade is a keyframe in `@sv5ui/datagrid/theme.css` driven by
    `--dg-flash-ms`, so nothing re-renders for it, and a grid without that
    stylesheet still draws the mark.

    It is a translucent wash over the cell rather than a border, because a
    border is what this grid already says selection and focus with: a ring on
    the focused cell, an edge on a range, a dashed edge on a cut, all of them
    in the same primary tint a flash was using. The wash rides on the cell's
    box-shadow, a layer nothing else at cell level touches, so it sits over a
    colour scale's background and a data bar's gradient and lets both show
    through, and it leaves `::before` to the range and the cut.

    Three ways to say it differently, from the cheapest up: the `flashCell`
    theme slot, app-wide or per grid through `ui`; the `--dg-flash-tint` and
    `--dg-flash-ms` properties on the cell; and an `appearance` option handed
    what changed, what it was, and how long ago, which is how a mark can answer
    to the size of a move rather than only its direction. `FlashContext` names
    what that option is asked, and `FlashMark` what the feature holds, so a
    function written outside the options object can say what it takes instead
    of restating the shape.

    A reader who asked for reduced motion now gets the mark without the fade,
    rather than no mark at all. Leaving out the animation is the request;
    leaving out the information was not.

### Fixed

- **A pinned cell on a grand total row let the rows behind it show through.**
  The total was tinted with `bg-surface-container/60`, and a pinned cell is
  opaque only because of its own `bg-surface`: the two are both background
  classes on the same element, nothing merges them, so the translucent one won
  and the cell went 60 percent transparent. Scroll a wide grid sideways and the
  text of the cells sliding underneath read straight through the total's label.

    The tint is the same colour, written as the opaque mix it was rendering as,
    which leaves a row with nothing pinned looking exactly as it did and gives
    the pinned cell nothing to lose. `grouping()` and `pivot()` both carried it.

- **The count under a grid that refused to cross still called it a crossing.**
  Past `maxColumns` the grid draws its plain rows, but the count asked only
  whether a crossing was configured, so it read "0 crossings from 12 rows". The
  same zero was waiting in two more places a crossing is configured and not
  drawn: an axis or measure field naming no column, and `rowModel: 'server'`
  with no `serverRowModel()` to carry it. The count now asks whether a
  generated column is on screen, which is the result rather than a second copy
  of the four conditions that produce it.

- **The count under a crossed grid counted the total row, and counted nothing
  at all on a server grid.** Both came in with the count itself, in this branch.
  The grand total node sits at level zero like a gathered row, so a crossing of
  four regions with a `totalRow` read "5 crossings"; and a server grid's rows
  arrive carrying no level at all, so it read "0 crossings from 17 rows", where
  17 was the gathered rows and the rows behind them are a number only the
  server knows. Totals are left out of the count now, and a grid the server
  crossed says plainly how many rows it is showing rather than inventing a
  crossing count the client never made.

- **A server grid kept the answer to the crossing before.** `serverRowModel()`
  listened for a sort, a filter and a page, so changing the axes through
  `Grid.PivotPanel`, the column menu or `grid.api` moved the state and left the
  rows alone: the column axis came from the previous response and no longer
  matched what had been asked for. A crossing now emits `pivotChanged` when it
  changes anything a `PivotRequest` carries, and the server row model fetches on
  it the way it does on a filter. A reading that never travels, `showAs` among
  them, still asks for nothing.

- **A saved view could turn a crossing on but never off.** `serialize` wrote
  nothing while nothing was being crossed, so the slice was absent, and an
  absent slice is one `hydrate` is never asked about: loading a view saved with
  the pivot off left the pivot on. It is written every time now, the way
  `columnSubtotal` already is. `grouping()` was the same shape and is fixed with
  it.

- **A measure with no header of its own was labelled with a column id.** With
  two measures and no `header`, the leaves read `amount` rather than the header
  the column declares. The fallback now runs header, then id, which is what the
  axis chips and every other generated label already did.

- **The count under a crossed grid described rows nobody could see.** It read
  "12 rows" while four gathered rows were drawn, counting the rows the measures
  came from, which in a crossing are rows the innermost tier never opens onto.
  It now reads "4 crossings from 12 rows", and says both numbers under a filter
  too. `crossedRows` and `crossedFilteredRows` are the labels.

- **`stickyGroups` on the shorthand `<DataGrid>` did nothing and said nothing.**
  The shorthand registers no feature that gives a row a level, so there was
  never anything to pin. The prop is gone, which makes passing it a compile
  error rather than a silent no-op; `createDataGrid({ stickyGroups: true })`
  with `grouping()`, `tree()` or `pivot()` is where it works.

- **`expandAllGroups` kept the ids of groups the data no longer holds**, seeding
  itself from whatever was already open, so the set only grew for the life of the
  grid. Nothing drawn was wrong, a dead id matching no row.

- **The rule above a grand total was drawn twice** and so read heavier than every
  other one, the row's own hairline and a `border-top` of the same colour landing
  on adjacent pixels. Both `grouping()` and `pivot()` carried it.

- **A row pinned to the top hid behind a header of its own height.** The sticky
  offset was a multiple of the row height, which held only while every header row
  was a row tall. It is now added up from the three heights the header really
  draws with.

- **A pivot's `columnSubtotal` did not survive a saved view**, being the one
  panel setting the serializer never wrote.

- **`sv5ui ^2.5.0` was not a floor the grid could stand on.** The shipped header
  imports `usePointerDrag`, which arrived in 2.7.0, so the versions in between
  satisfied the declared range and gave back a grid whose columns would not
  resize. The range and the compatibility table now ask for 2.7.0.

- **A column menu never offered what a feature put on a column.** `menuItems`
  was asked by the row context menu alone, which hands it no column, so every
  column-scoped item `pivot()` and `grouping()` declared was unreachable. The
  column menu now asks as well; it is drawn by `columnOps()`.

    A feature of your own written against 2.0.0 is now asked from two places
    rather than one. The context menu hands it `{ grid, node }` and the column
    menu `{ grid, columnId }`, both optional on `MenuContext` as they always
    were, so an item returned without looking at the context now appears in
    every column's menu as well as the row's. Check for the one you meant.

- **A gathered row opened onto rows nothing could be read from**, a pivot having
  put away every column that would say what those rows are. The innermost row
  field no longer opens, and `rowsBehind` answers that question instead.

- **A header group a feature generated was invisible to the group machinery**,
  with no definition to find and no toggle to fold it, and a fold written into a
  saved view was thrown away. Features now hydrate before the column snapshot
  resolves.

- **A whole-column share divided by a total counted over data rows only**, so a
  column whose numbers live on gathered rows read blank.

- **An XLSX export of a crossed grid wrote an empty sheet**, the writer having
  taken only data rows, and a pivot draws none: every row it draws is a
  gathered one. A `grouping()` grid still holds its leaves, so it was never
  empty and is unchanged.

## [2.0.0] - 2026-09-11

The largest release the grid has had. Sixteen feature modules, nine parts to
draw them with, and a second entry point for writing spreadsheets. Everything
here is opt-in the way the nine before it were: a feature you do not register
is code your bundle never sees, and there is now a test that builds a real
entry to prove it.

[Upgrading from 1.x](MIGRATING.md) is three behaviour changes and one type; the
rest is additive.

### Added

- **Grouping.** `grouping()` groups by any number of columns and aggregates
  with eleven functions, `percentile` and `weightedAvg` among them, or one of
  your own. Group footers, a grand total, and a `Grid.GroupPanel` to drive it.
- **Show values as.** `showValuesAs()` reads a number as a share of the grand
  total, of its parent group, or of its row. It replaces the value, so sorting,
  copying and exporting all agree with what is on screen.
- **Tree data and master/detail.** `tree()` takes either nested children or a
  parent id, and lifts an orphan to the root rather than dropping it.
  `masterDetail()` opens a panel under any row.
- **Calculated columns.** `formula()` compiles an expression to a tree and
  walks it - no `eval` - with 31 functions and a dependency graph that refuses
  a cycle. The expression is a string, so it survives a saved view and a link.
- **A filter builder.** `advancedFilter()` holds a nested `(A AND B) OR C`,
  with the operators each column type can answer, and narrows what the column
  filters already narrowed rather than replacing them. `Grid.FilterBuilder`
  draws it.
- **Cell ranges.** `rangeSelection()` brings Excel-style ranges: several at
  once with Ctrl, a fill handle that reads a series out of numbers, dates or
  text, writing a whole range with `Ctrl+Enter`, cut and move, a clipboard that
  carries both plain text and HTML, and `Grid.RangeStatusBar`.
- **Find and replace.** `findReplace()` searches the rows a filter left,
  honours case and whole-cell, and counts what it can write apart from what it
  found.
- **Conditional formatting.** `conditionalFormatting()` paints colour scales,
  data bars, duplicates, top N and expression rules. Colours mix through
  `color-mix`, so a theme token works, and the rules export into a workbook as
  Excel's own.
- **An import wizard.** `dataImport()` reads CSV, TSV, XLSX and the clipboard,
  guesses types across locales, remembers a column mapping per grid, validates
  through each column's schema, and stages the rows in the grid itself so they
  can be fixed in place before they are committed.
- **Saved views and shareable links.** `savedViews()` keeps named views in
  `localStorage` or storage of your own, and packs a whole grid state into a
  URL.
- **Value masking.** `policy()` masks a column, a row or a cell with `hide`,
  `redact`, `last4`, `email`, `initials` or a function of your own, and applies
  it at render, export, clipboard, search, facet and edit.
- **A server row model.** `serverRowModel()` fetches in pages or in blocks as
  the viewport moves, with placeholders and a `fetchAll` for exporting the
  whole set.
- **A worker row model.** `workerDataSource()` loads a columnar copy into a
  worker, filters and sorts on indices, and falls back to the main thread for a
  column a worker cannot see.
- **A command palette.** `commandPalette()` gathers what the registered
  features offer behind `Ctrl/Cmd+K`.
- **XLSX, without a dependency.** `@sv5ui/datagrid/xlsx` writes a real workbook:
  several sheets, styles, Excel's own conditional formatting rules, formula
  cells, and 200k rows for 26 MB of heap because it writes in chunks.
- **`GridFeature.component`**, a component the grid mounts inside its root, for
  the work a feature can only do from inside the render tree: an effect, a
  listener on the grid's element, a layer over the rows. Nothing imports it, so
  a feature nobody registered is a component nobody bundles.
- **`GridState.status`**, which a feature that owns the rows sets so the body
  can draw a fetch in progress without naming the feature.
- `notEqual` on a date column, in `DateFilterOp` and in all twelve languages.
- `autoColumns`, which reads a `ColumnDef[]` off the data.
- `getGridContext` and `getGridElement` are exported, because
  `GridFeature.component` is mounted inside the grid and had no way to reach
  either the grid or its root element from outside the package. The doc comment
  on `component` named `getGridElement` while no barrel offered it.
- The named exports a feature brings besides its factory, each one documented
  in the README: `aggregate` and `totalsKindOf` with `grouping()`,
  `isDetailNode` with `masterDetail()`, `isLoadingRow` with `serverRowModel()`,
  `localStorageViews` and `ShareTooLongError` with `savedViews()`,
  `FormulaError`, `isFormulaError` and `FUNCTION_NAMES` with `formula()`, and
  `isDataRow` from the kernel. They are what your own code reaches for when it
  has to read back a row the grid drew, catch what a feature throws, or reuse a
  calculation it made.
- 147 more label keys (67 to 214) and 66 more slots (73 to 139), in all twelve
  languages, and eighteen demo routes.

### Changed

- **Breaking.** `DataGridLabels` gains 147 required members. An application
  passing its own complete table as `mergeLabels`' base no longer compiles;
  `DataGridLabelsInput`, which is what an application normally hands the grid,
  is unaffected.
- **Breaking.** `neq` on a number column now keeps a blank cell, the way
  `notEqual` on a text column always has. A cell with no number in it is not
  the number being excluded. The two disagreed because one guard was applied to
  every numeric comparator at once.
- A row of skeletons drawn while loading now gives its cells `role="gridcell"`.
  A `row` owning none is a row a screen reader cannot read. A test counting
  gridcells during a load will see them now.
- The footer's page range reads `1-25 of 300` in every language. It was an en
  dash, which is not a character a keyboard has.

### Fixed

Five of these are in code 1.3.1 already ships, so they land whether or not any
of the new modules interests you.

- The footer no longer runs one page number into the next. Its buttons were
  square at 2rem and five digits need more, so a grid of twenty thousand pages
  drew `199971999819999` with the current page clipped inside its own
  background. A button keeps its height and its 2rem minimum and now grows
  with what it holds.
- `gateReader` composes a column's readers once per pass rather than once per
  cell: 15,000 compositions became three over 5,000 rows and three columns.
- A boolean column no longer claims a value it does not have. The cell coerced
  whatever it held, so the strings `false` and `no` drew a green tick carrying
  `aria-label="true"`, the exact opposite of the data, and a screen reader was
  told so. Any non-empty word did the same. The tick is drawn only for a value
  that reads as a boolean now - a real one, a number, or a word the grid knows
  in twelve languages - and anything else draws its own text instead.
- A height given to `<DataGrid class="h-80" />` holds the rows inside it on a
  grid that has not registered `virtualization()`. The class was routed to the
  root, which stacks the toolbar, the grid and the footer and has no overflow
  of its own, while the element that scrolls is the viewport inside it.
  Measured at `h-40`: the rows painted 1,483px below the box and over whatever
  followed on the page. The viewport takes the class in both cases now, so
  registering a feature no longer moves where your class lands.
- A typed column no longer swallows text it cannot parse. `notanumber` in a
  `type: 'number'` column, or `1234-56-78` in a `type: 'date'` one, drew an
  empty cell: the value was in the row, the editor opened on it, and the screen
  said nothing was there. The formatter now declines rather than answering the
  empty string, and the cell falls back to the raw text. A blank cell is still
  blank, and still draws `emptyText`.

The rest are defects found in the modules this release adds. No grid running
1.3.1 met them, and they are written down because somebody deciding whether to
trust new code deserves to see what it has been held to.

- A server grid no longer says "no data" while its first request is still out.
- A snapshot carrying a `Date` survives a share link. The canonical form
  rebuilt every object from its entries, which turns a `Date` into `{}`, so a
  link and `localStorage` disagreed about the same slice.
- `autoColumns` no longer reads a column of `1234-56-78` part numbers as dates,
  which typed the column `date` and then drew every cell blank.
- Aggregating `min` or `max` walks the column instead of spreading it into an
  argument list, which has an engine limit a grid this size can reach.
- Replacing without regard to case no longer corrupts text around a character
  that changes length when lowercased.
- A date condition in the filter builder compared the wrong day. The target was
  written with `toISOString`, which names the day before anywhere west of
  Greenwich, while the cell it is measured against is read as a local day. An
  epoch number fared worse: it was stringified into something no date parser
  reads, so the condition matched nothing. Both are written from local parts.
- The filter builder inferred a column's kind from the single row it was asked
  about, so the same condition answered differently depending on which row it
  landed on, and a blank cell made its column text, which quietly turned `gt`
  into a condition that filters nothing. It samples the grid's rows instead.
- That sample read the first fifty rows rather than the first fifty values, so
  a column whose early rows are blank was called text for the same reason. It
  now walks up to a thousand rows to find fifty values.
- A column that reads its field through an `accessor` shows what a feature
  computed for it. `grouping()`, `showValuesAs()` and `formula()` all write a
  result onto the row keyed by column id, and the accessor ran first and
  unconditionally, so the column read its own field back instead. Three views
  of one salary column showed the same sum three times, a share read as the
  number underneath it, and a calculated column showed what it was calculated
  from. Since a second view of one field needs an `accessor` to hold a distinct
  id, this made a common grouping layout impossible to express.
- `showValuesAs()` no longer measures a share against the rows the client
  happens to hold. On `rowModel: 'server'` a `percentOfGrandTotal` divided by
  the loaded blocks, so one row read 10% with ten rows in and 2.5% with forty,
  and moved as the user scrolled. The two whole-column shares are skipped there
  now, with one warning and a `skippedColumns` list, the way
  `conditionalFormatting()` already treats its rank rules; `percentOfRow` still
  runs because it reads one row at a time.
- Select all on a server grid selects the rows that have arrived and none of the
  placeholders. With ten of forty rows loaded it selected forty, thirty of them
  empty rows standing in for a block still on its way, and `getSelectedRows()`
  handed all thirty back.
- A hierarchy the server sends is drawn inside a `treegrid`. `tree()`,
  `grouping()` and `masterDetail()` all turn expansion on, and
  `serverRowModel({ getRowMeta })` did not, so rows carrying `aria-level` and
  `aria-expanded` sat inside a plain `grid`, where those attributes are
  undefined. A screen reader was told five flat rows where there were five
  groups. A server grid with no hierarchy is unaffected.
- Applying a saved view, a share link or any snapshot asks a server row model
  once rather than once per slice it hydrates. `setState` hydrates each feature
  in turn and each hydration announced itself, so a view carrying both a sort
  and a filter cost two requests where a header click costs one, and the answer
  to the first was drawn until the second arrived. The refetch coalesces to the
  end of the tick; an explicit `refreshServerRows()` still fetches at once.
- `advancedFilter()` no longer reports itself broken on a server that answers
  it. `serverRowModel()` puts the tree on every request as
  `request.advancedFilter`, and a backend reading it filters correctly, while
  `isApplied` returned `false` and the console said the feature does not work
  here. Both now account for the server: the warning is skipped when
  `serverRowModel()` is registered, and reworded to say the grid does not
  filter locally rather than that nothing does. Without a server row model the
  warning stands, because then it is the application that has to send the tree.
- A cell that covers the whole row says how many columns it covers. A detail
  panel, the row that says there is no data and the row that reports a failed
  fetch all draw one cell across every column, and all three declared
  `aria-colindex="1"` and nothing else, which ARIA reads as a span of one. A
  screen reader on a detail panel was told column 1 of 5. They carry
  `aria-colspan` now, counted from the visible columns so it follows a column
  being hidden the way `aria-colcount` already did. A spanning data cell and a
  spanning header cell had been declaring theirs all along.
- Find's next match brings the match into view on a grid that scrolls.
  `ensureVisible` was registered by `virtualization()` alone, so on a plain
  grid the call behind the panel's Next button did nothing: the counter
  advanced, the highlight moved, and a match 682px down a 384px box stayed
  where it was. A paged grid already turned to the right page; only the
  ordinary scrolling grid fell through. The viewport supplies `ensureVisible`
  when no virtualizer does, so the feature's primary gesture works on any grid.
- A screen reader is told the same number the status bar shows. The
  announcement after a filter read `grid.totalRows`, which is the drawn list, so
  a grouped grid said `9 rows` where the bar said `6 of 24`: six data rows plus
  a group header, a footer and the grand total. It also moved when a group was
  folded, telling a reader the result set had changed because they closed a
  disclosure. Both now read `grid.filteredRowCount`, and `GridFeature` gains a
  `rowCount` hook so a feature holding rows off the pipeline, as a nested tree
  does, answers for its own shape rather than being counted wrong.
- The status bar counts the rows a filter left, not the rows that happen to be
  open. It read from the drawn list, which does not hold a row inside a
  collapsed group or tree node, so a grouped grid with everything shut reported
  `0 of 60 rows` under five group rows accounting for all sixty, and a tree read
  `7 of 17` collapsed and `17 rows` open. `N of M` is the string for a filter,
  and there was no filter. It counts one stage earlier now, before anything
  folds a row away, through the new `grid.filteredNodes`.
- The status bar counts rows rather than the furniture around them. A group
  header, a group footer and the grand total were counted in the filtered
  number but not in the total, so a grid of sixty rows in five groups reported
  `65 of 60 rows`. It now counts with `isDataRow`, and takes a nested tree's
  total from the whole hierarchy instead of from the roots in `data`, which had
  a seventeen-row tree reporting a total of two.
- The filter builder reads a column of `Date` objects as dates. The number test
  ran first and accepts a `Date`, because a `Date` coerces to its epoch
  milliseconds, so the column was offered `gt` and `lt` with a number field
  asking for a timestamp instead of `before` and `after` with a date picker. A
  column of plain numbers is still a number column.
- `showValuesAs({ percentOfParent })` says so once when the column has no
  aggregation on a grouped grid, instead of drawing a blank column in silence.
  The group row it divides by holds a number only for a column `grouping()`
  aggregates, so without one there is no denominator.

## [1.3.1] - 2026-09-03

### Fixed

- A malformed filter snapshot no longer brings the grid down. `filtering`'s
  `hydrate` cast the slice straight to `FilterModel`, so an operator that
  belonged to another kind, a `set` whose `values` was not a list, or a
  condition missing the value its operator needs all threw while the pipeline
  was reading them - a throw inside a `$derived` costs the render pass, not one
  column. Six of the seven shapes measured against 1.3.0 threw. The slice is
  now sanitized at the boundary: what cannot be read is dropped, and a column
  left with nothing stops filtering, which shows more rows rather than none.
- The filter predicates no longer assume the condition handed to them is well
  formed. An unknown operator, a missing value, a `set` whose values are not a
  list and a kind nothing knows now pass every row instead of throwing. This is
  the layer that covers `applyFilterModel`, which an app can call with a model
  it read back from its own storage.
- `sorting`'s `hydrate` checked `Array.isArray` and then cast, so a null entry
  in the array threw on `columnId`. Entries that do not name a column and a
  direction are now dropped.
- A column width that the layout cannot draw no longer destroys the grid. A
  `NaN` or `Infinity` width reached the CSS custom property as `NaNpx`, which
  makes `grid-template-columns` invalid at computed-value time: the browser
  dropped the declaration, every column folded into one track and the cells
  stacked down the page, with nothing thrown and nothing logged. Such a width
  is now refused where it becomes CSS, so no route reaches the property: a
  container measured as `NaN`, a definition written with `width: NaN` or
  `flex: NaN`, a snapshot carrying one, and `setWidth`/`setWidths`, where
  `clamp` and `Math.round` had been passing `NaN` straight through. A track
  that cannot be drawn falls back to the column's minimum.
- Two rows sharing an id no longer fail silently. The row index keeps the last
  row for a repeated id, so an edit addressed to the row the user opened was
  written to the other one and nothing said so. A development build now names
  the ids that collided. Production pays one integer comparison for the check
  and nothing more; working out which ids repeated happens only in a build that
  will print it.
- `setState` no longer throws on a corrupt `columns` slice. An `order` that was
  not an array reached `.filter` and threw inside the caller's own call. Values
  are now read as carefully as keys already were: only string ids order the
  columns, only real booleans hide a column or fold a group, and a `columns`
  slice that is not an object is taken as nothing at all.

## [1.3.0] - 2026-08-24

### Added

- `CellDecoration.style` - a feature decorating a cell can now write CSS
  declarations onto it, not only class names. A class can say _which_ of a
  fixed set of looks a cell takes; it cannot say a value computed per cell,
  which is what a colour scale, a data bar or a per-user cursor tint is. The
  hook takes a record keyed by CSS property, custom properties included
  (`{ '--dg-bar': '42%' }` is how a feature reaches a pseudo-element), and
  several features decorating the same cell merge per property with the later
  one winning, the way classes already concatenated.

    The grid writes its own layout - the grid column, the pinned offsets, the
    editor's padding - as style _directives_, which outrank the attribute a
    decoration lands in. So a decoration cannot move a cell out of its column,
    unpin it, or escape the row: it can only paint. A value is also cut at the
    first `;`, so one entry stays one declaration and a colour read out of row
    data cannot open a second.

- `GridFeature.cellValue`: a feature can now stand between a cell's value and
  every way that value leaves the grid. Until now the only per-cell hook was
  `cellDecoration`, which paints: a feature could grey a cell out and the
  value behind it still went to the clipboard, to the CSV, and into the text a
  quick filter searches. The new hook covers six exits at once, named by a
  `purpose`: `render`, `export`, `clipboard`, `search`, `facet` (the list a set
  filter offers) and `edit`.

    It is asked per column rather than per value. The passes that read a whole
    column at a time ask once and then loop over the rows, so a feature that
    hides one column of thirty-nine costs the other thirty-eight nothing, and
    a grid whose features do not define the hook does no extra work at all. A
    reader hands the value back by reference when it is leaving a cell alone,
    and the grid uses that identity to decide one more thing: a cell whose
    value was substituted cannot be edited, because an editor opened on it
    would seed the substitute and commit it over the real data.

    Two exits stay on the raw value on purpose. Sorting reads a column n log n
    times, and a gate there would undo the single-pass comparators of 1.2.0, so
    a masked column can still be ordered by what it hides. A filter predicate
    decides which rows survive, which cannot be decided on a substitute, so
    narrowing a masked column and reading the row count still says something
    about what is behind it. Take `sortable` and `filter` off a column you
    mask. The row object also still reaches an app's own `cell` snippet: this
    gates the grid's own output, and is not a security boundary.

    `rowsToMatrix` takes an optional `read` in its options bag for the same
    reason; `exportCsv` and the clipboard always pass it. Called bare, as a
    pure function outside the grid, it reads values as the data holds them.

- A filter row under the header. `filtering({ floatingRow: true })` draws one
  field per column, and `<DataGrid floatingFilters />` is the same for a grid
  it builds itself. The field filters in the operator the column already uses,
  so an operator chosen in the panel survives the next thing typed in the row,
  as does a Match case it turned on. A percent column is written in the unit it
  draws, the way the panel writes it.

    One condition is what a field holds, and the row does not pretend
    otherwise. A set of discrete values, two conditions joined, a `between`
    range, and `blank` or `notBlank` all stay with the panel: the row shows
    what they contain in the words the chips use and a button that opens the
    panel on it. Nothing is flattened to fit, so no filter is quietly narrowed
    by a row that could not express it.

    It is a row of the grid rather than a strip above it. `FILTER_ROW` is a
    second navigable line: arrow down from the header lands in the field, arrow
    down again is the first body row, arrow up comes back, and the rows below
    are numbered under it in `aria-rowindex` while `aria-rowcount` counts it.
    A field owns the left and right arrows, which is what a caret is for. The
    row follows the column window, the pinned columns and the group dividers,
    so it stays with its header when the grid scrolls sideways.

    `Grid.FilterRow` is the part for a hand-assembled grid, and the flag is
    live: turning it off mid-session takes the row out of the keyboard grid and
    out of the row numbering with it.

    Each field is the sv5ui component for what it filters: `Input` for text,
    `InputNumber` for a number with the steppers out of the way, `DatePicker`
    for a date next to a clear button since a picker has none of its own,
    `Select` for a boolean, and a searchable multi-select for a set, which
    reads the column's values only when it is first opened rather than
    scanning every row to draw a row nobody has touched. The number and date
    fields follow the grid's language, so a Vietnamese grid writes the day
    before the month.

    All of them wait the same 200ms before the model hears them. A segmented
    date field reports every keystroke, so typing 01/05/2026 walks the year
    through 2, 20 and 202: un-debounced that was three filters over the whole
    set, on years nobody asked for. The clear button beside the picker is the
    exception and applies at once, being a finished gesture rather than a
    value half typed.

- `DataGridLabels.anyValue` and `DataGridLabels.filterRowValue`, in all twelve
  languages. The first is the choice that filters nothing on a boolean column,
  which had been borrowing "Clear" and reading as an action. The second names
  the field in the filter row apart from the panel's own trigger, which had
  left two controls on one column answering to the same name.

- Header groups fold. A child says what it is for and the group above it
  learns to collapse: `columnGroupShow: 'open'` marks the detail a closed
  group puts away, `'closed'` the summary it folds down to, and a child that
  says neither is drawn either way. A group can start folded with
  `collapsed: true`. Nesting reads the way it should: a nested group's own
  children answer to that group rather than to the one above it, and folding
  the outer one takes the whole nested group with it.

    Folding is not hiding, and the two are kept in separate records. A column
    the Column chooser put away is still put away when its group opens; a
    column a group folded away is still ticked in the chooser, because the
    user did not put it there. The fold travels in a snapshot, keyed by group
    id rather than by column, and a snapshot written before this reads as
    nothing folded.

    A group is offered a toggle only when the state it would switch to leaves
    a column of it on screen. One whose children are all `'open'` would fold
    its own header cell away with them, and nothing would be left to click to
    bring it back; so would one whose summary column the user has already put
    away. Both cases are worked out by simulation rather than guessed at.

    The toggle sits at the trailing edge of the group's header cell with
    `aria-expanded`, and the header levels join the roving focus to reach it:
    `ArrowUp` from a leaf header walks up through the groups over that column,
    `ArrowLeft` and `ArrowRight` step between the groups of a level, `Enter`
    and `Space` fold the one under the caret, `ArrowDown` comes back out. A
    column with no group above it has nowhere to go, rather than landing on a
    placeholder that names nothing. Group cells keep their own descriptor,
    `data-dg-header-cell="level:column"`, because a cell that spans columns
    cannot be named by a column index. The same action is in the column menu
    of every column in the group, and from code it is `grid.api.toggleGroup`
    and `grid.api.setGroupCollapsed`; every route goes through one door, so
    each emits `columnGroupToggled` and is announced in all twelve languages
    rather than each caller remembering to.

    `headerGroupCell` draws a group header the way `headerCell` draws a leaf
    one. The snippet is handed the group cell - id, label, span, whether it is
    folded - and a `toggle`, and the grid's own control stays beside what it
    draws, so a badge or a count up there costs nothing. It draws into a box
    of its own that shrinks and clips: a group is at its narrowest exactly
    when it is folded, and what an app drew for the open state has to give way
    there rather than spill over the group beside it. The group cell clips too,
    which the leaf header always did and this one did not.

    Clicking the toggle leaves the caret on the group's cell rather than on the
    button inside it, the way clicking a body cell does. A control that keeps
    focus after a click leaves a ring sitting in the header and leaves the
    arrow keys with nothing to move.

- A header group can fold to a rail instead of to a summary column.
  `collapseMode: 'rail'` takes the whole group away, header and cells alike,
  and leaves a narrow drawer in its place carrying the group's name down its
  length, turned to read up it. The name starts at the top of the header,
  where a group's name goes, and stays there however far the rows scroll. Nothing has to declare `columnGroupShow` for it: the strip is
  what folds the group back open, so a group with no summary column can fold
  too, which the summary mode has to refuse.

    It reads as a closed drawer rather than as a gap: one band the whole
    height of the grid, header included. The header draws the head of it,
    over its own cells and over the rules it draws between them, so the band
    is not cut into pieces by lines that belong to the header rather than to
    the drawer; the strip draws over the row lines below for the same reason,
    and the name is not struck through by every row it passes. The drawer draws both of
    its own edges, head and length alike, and the cell before it gives up the
    one it would have drawn: framed the same on both sides wherever it
    stands, including in the middle of a group, where the grid draws no line
    of its own. The one edge it leaves to something else is an edge the
    grid's own border is standing on, and only while the columns reach that
    border: a grid whose columns come up short of its width leaves its last
    column in open ground, and a drawer left open there has one side. Its own
    cells carry those edges as well, for the rows the strip does not reach:
    a row pinned above or below the body stands outside it, and without them
    the lines down the drawer break at exactly those rows. Those cells also
    give up the raise a pinned cell takes over the row lines, because raised
    they cover the drawer standing on them and its edges go with it. Two drawers side by side are told apart by one line, drawn once,
    the whole way down rather than only across the header. The cell
    the head covers keeps no room for a toggle it no longer has: 44px of
    column cannot hold 44px of padding, and a cell that tried stood a pixel
    wide of its own column and laid a second line beside the drawer's.

    The drawer is also the whole of the control: no toggle sits in the header
    over it, because a folded group is 44px wide and a button in there is a
    box inside a box. Clicking anywhere down its length opens the group
    again, and an arrow over the name says so. The cell the head covers keeps
    its place in the accessibility tree and on the keyboard path, named and
    marked collapsed. The caret it would have shown is shown by the drawer
    instead, as a bar down the leading edge and a wash over the surface
    rather than a ring: the drawer is two elements meeting, and a box around
    each of them is two boxes rather than one drawer. The strip is a column the grid draws for itself, like the
    checkbox and the drag grip, so `isSyntheticColumn` covers it and nothing
    exports, copies or filters on it. It stands exactly where the group's columns stood and takes
    their pin side, and it holds that pin the way the cells do: an overlay
    over every row cannot be `sticky`, so it hangs off the same offset and
    the scroll distance the viewport writes down as it goes, and like them it
    travels no further than it has to, which is not at all while the grid has
    nothing to scroll. It is drawn from
    the first frame, on estimated widths until the grid has been measured,
    rather than leaving a blank column where a group opened folded. Its name is in the accessible
    tree where a group's name goes, on the group's own cell and on the column
    under it, rather than shown in a header cell too narrow to hold it.

### Changed

- A date condition in the filter panel is the sv5ui `DatePicker` rather than
  the browser's own date input, which is what the filter row draws and what
  the date cell editor already drew.

### Fixed

- A date typed one segment at a time is the date that was typed. Two places
  wrote a year without padding it, and a segmented field reports a year on its
  way to 2026 as 2, then 20, then 202. `fromDateValue` turned those into
  `2-01-05`, which `toDateValue` could not read back, so the field was handed
  nothing and cleared itself: typing a date into the filter panel ended with
  no filter at all, and a cell editor left the same broken string on the row.
  Both ends pad to four digits now.

- `toDate` stops reading a year under a hundred as nineteen-hundred-and-it.
  `new Date(y, m, d)` maps 0-99 onto 1900, so `0002-01-05` came back as 1902
  and a date field being typed into jumped there.

- Focus stands where the grid still draws. The active position was clamped
  only when something moved it, so putting the focused column away through the
  Column chooser left the position pointing past the last column: no cell
  claimed the roving tabindex, and a grid whose one tab stop it was could not
  be tabbed into at all. It is read against the columns and rows on screen
  now, which a folding group made easy to hit and the chooser could always do.

## [1.2.0] - 2026-08-18

### Changed

- Sorting reads each column once per row rather than twice per comparison, and
  compares through the branch a single pass over the keys says it needs. A
  column of numbers without blanks can only ever have reached the subtraction
  and one of non-empty strings only the collator, so the ordering is what it
  was. On the bench at 100k rows, best of ten: sorting by number went from
  73ms to 18ms, by string from 386ms to 265ms, and a two-column sort from
  364ms to 264ms. What is left of the string case is mostly `Intl.Collator`,
  which is what puts `Item 2` before `Item 10`.

- The server request carries what a backend cannot guess. `SortRequestEntry`
  gains `nulls`, written as the side blanks actually land on rather than the
  side the option names: a blank sorts as the smallest value here, so `first`
  becomes last once the direction is descending, while SQL's `NULLS FIRST`
  does not move. `FilterRequest` gains `quickFields`, naming the columns a
  bare query string applies to, which the filter model never carried and a
  backend had nothing to work out from. `toSortRequest` takes the nulls
  placement as a third argument, defaulting to the `first` the grid itself
  defaults to; `toFilterRequest` takes the fields as a second, defaulting to
  none, since it cannot see the grid to know which columns are visible. An
  existing call still compiles, and a call that leaves `quickFields` out sends
  an empty list, which a backend should read as a quick filter it has not been
  told how to run. Pass `grid.columns.visible.map((column) => column.id)`.

### Fixed

- A column-virtualized grid stops rendering every column on its first paint.
  Column widths resolve against a container the first paint has not measured
  yet, and with no widths there were no offsets to window by, so the window was
  skipped and every column of every rendered row was drawn until the measure
  landed. On 40 columns that is invisible. Measured in a browser at 100 rows:
  500 columns mounted in 609ms, 2000 in 2.3s, and both drew every cell they
  had. They now mount in 28ms and 37ms, drawing 420 cells either way, and
  20,000 columns mounts in 304ms. `initialColumns` bounds that first paint, the
  way `initialRows` already bounded the row axis, and defaults to 20.

- `<DataGrid toolbar />` takes `onExportAll`, which until now reached the export
  menu only through `Grid.ExportMenu` and the compound parts.

- The column window is searched rather than walked. Finding it stepped from the
  first column every time, so a grid scrolled far to the right paid the whole
  column list on every frame.

- Committing an edit no longer turns the page. `Enter` commits and moves down,
  and on the last row of a page that crossed into the next one: the row just
  edited left the screen and the caret landed somewhere the reader was not
  looking, in answer to a keystroke that meant save. The move now stops at the
  page it started on. Arrow keys still cross it, being a request to go
  somewhere rather than the tail of one to write something, and a virtualized
  grid is untouched, since the row below is there either way.

- A cell editor is not painted over by the line under its own row. The editor
  fills its cell, and the row's separator sits at a layer above it, so one grey
  pixel landed along the bottom of the ring: three edges of one weight and a
  fourth of another. The editor sits above the separator now, and still below
  the pinned columns, which have to stay over anything scrolling beneath them
  whether or not it is being edited.

- Row edit mode draws one line per edge. The row outlines itself, which is
  what it is for, and every field inside outlined itself as well: along the
  seam the two shared that came to four pixels of primary, and on a column
  editing through a `Select` or a date picker it was a third line in the same
  corner, since those draw their own border and their own focus state. A field
  marks focus with a tint and a rule along its lower edge now, which is the
  one edge the row's outline does not already occupy, and a widget editor is
  left to mark its own.

- The export menu stops calling a page all rows. Under `rowModel: 'server'`
  the grid holds one page, and "All rows" wrote that page out under a name
  that promised the whole set: on a grid reporting a million rows it produced
  a file of twenty-five. The item is named "Loaded rows" there now, in all
  twelve languages, and `Grid.ExportMenu` takes an `onExportAll` for the set
  the grid does not hold, which for the row counts a server model exists for
  means an endpoint that streams the file rather than a browser building it.
  A client row model is unchanged: it holds every row the filter left, so
  "All rows" was always true there.

- A `date` column orders its rows as dates whatever form each one arrived in.
  Values were compared like with like, so as soon as one row held a `Date` and
  the next an ISO string the column fell through to comparing text, and June
  came before January. An API makes the mixture easy: some rows through a JSON
  reviver, the rest still strings.

- A set filter matches a column of `Date` objects, and survives a snapshot.
  The value list keyed its entries with `String(value)` while the predicate
  compared entries against cells by identity, so the two never met and the
  filter selected nothing at all. Both sides now key through one function, and
  it keys a `Date` by its instant rather than by `String(date)`, which carried
  the reader's timezone into a persisted filter and stopped matching in
  another one.

- A date filter finds rows in a column of epoch numbers, which `Date.parse`
  reads as no date at all.

- A date editor opens on the date its cell is showing. It read the value as
  `String(value).slice(0, 10)`, which is `2024-01-10` for a stored ISO string
  and `Wed Jan 10` for a `Date` object, so a column holding real dates opened
  an empty picker and committing it wrote the emptiness back. Epoch numbers
  were as blank. All four forms are read now.

- A column with a `type` stores what that type says, without needing `parse`.
  Text arrives from places that carry no types, the clipboard chief among
  them, so pasting `42` into a number column left the row holding the string
  and every neighbour holding a number. A column declaring `number`, `currency`
  or `percent` now parses text into a number when it is one, and leaves it
  alone for validation to refuse when it is not. A `parse` of your own still
  wins, and an editor that already hands back a number is unaffected.

- The quick filter searches what the cells draw. It compared the value behind
  the cell, so no column with a `type` could be found by what was on screen: a
  cell reading `1,234.5` answered only to `1234.5`, one reading `5%` only to
  `0.05`, and one holding a `Date` answered to nothing anybody would type, its
  value being `Wed Jan 10 2024 00:00:00 GMT+0700 (Indochina Time)`. Both forms
  now match, so a search that worked before still works.

    It also got faster. The text a row is searched by is built once and held
    against the row object, which an edit replaces rather than writes through,
    so nothing has to invalidate it. On the bench at 100k rows it went from
    29ms per keystroke to 6ms; at a million rows the first keystroke costs
    about 2.5s and each one after about 180ms, for roughly 7MB of held text
    per 100k rows.

- An export writes a date as a date. A cell holding a `Date` was written with
  `toISOString`, which is the UTC instant and so the previous day wherever the
  clock is ahead of Greenwich, and a column holding epoch numbers left as
  numbers. Both are now written in the calendar the cell was drawn in:
  `2024-01-10` for a `date` column and `2024-01-10T09:30:00` for a `datetime`
  one. This applies to the unformatted export and to clipboard copy; passing
  `formatted` or a `formatValue` of your own is unchanged.

- A `date` column is filtered by the day it draws. Two things had pulled apart
  from what the cell shows, and both of them only outside UTC, which is why the
  suite never saw either. A cell holding a `Date` object was compared by its
  instant rather than its day, so anywhere the clock runs ahead of Greenwich a
  row reading 10 January went unfound by a filter asking for 10 January. And a
  cell holding a plain `2026-03-14` was read as UTC midnight and drawn in local
  time, so from New York it drew 13 March, a day the value does not say.

    Both now resolve to the calendar day the cell is drawn on, and a plain date
    is taken as the day it spells wherever it is read. A timestamp is filtered
    by its local day, so one late enough to have turned over belongs to the day
    the grid shows it on. An app running in UTC sees no change at all. Dates
    that cannot mean a day, `2026-02-30` among them, are refused rather than
    rolled forward into March.

- A `percent` column can be filtered by the percentage it draws. The renderer
  holds a ratio and multiplies by 100 to draw it, so a cell reading `5%` holds
  `0.05`, and the number filter was compiled against the row: typing the 5 that
  was on screen matched nothing, and nothing in the panel said why. The panel
  now collects and reads back percentages, the value list and the chips are
  written the way the cells are, and `%` sits in the inputs so the unit is not
  something to work out.

    What is stored is unchanged: the filter model, snapshots and the request
    `toFilterRequest` builds stay in the units the rows are in, so a filter
    written by an older version still means what it meant. A column setting
    `wholePercent` already held what it drew and is untouched, as is every
    other column type.

## [1.1.0] - 2026-08-13

### Fixed

- `toSortRequest` finds a column that lives under a header group. The lookup was
  a flat `find` over the defs it was handed, and a grid with header groups keeps
  groups at the top level and the real columns in their `children`, so every
  entry matched nothing and was dropped. A server-model grid built the way the
  README shows - `toSortRequest(getSorting(grid)!.sort, grid.columns.defs)` -
  sent an empty sort: the header arrow moved, `sortChanged` fired, the request
  went out, and the rows came back in the order they left, with no error or
  warning to say why.

    The builder flattens now, so passing `columns.defs` works with or without
    groups and the caller cannot get it wrong. A sort naming a column the grid
    genuinely does not have is still dropped, as documented.

- `ui.headerCell` typography reaches a sortable column's label. The classes were
  on the cell - `uppercase` and `text-primary` both in its class list - but a
  sortable column wraps its label in the `<button>` that toggles the sort, and a
  button refuses `text-transform` and `text-align` from its parent by user-agent
  rule. Tailwind's preflight resets `color` and `letter-spacing` on form
  elements and not those two, so a themed header came out the right colour and
  spacing in the wrong case, which read as `ui` half working.

    The sort button is transparent to both now. The test that covered this
    asserted the class was in the class list, which it always was; the new one
    reads the computed style of the label.

### Removed

- Twenty-eight symbols leave the package entry. Nothing in this repository -
  no demo, no line of the README, no test importing through the package
  entry - reached for any of them, and a 1.0 surface should carry what an app
  does with the grid rather than what happens to exist inside it. They are
  still there internally; only the public door closed.

    Gone: `datagridVariants`, `getGridContext`, `setGridContext`,
    `GridCellValue`, `DEFAULT_EMPTY_TEXT`, `DEFAULT_CSV_DELIMITER`,
    `HEADER_ROW`, `ROW_HANDLE_COLUMN_ID`, `isSyntheticColumn`, `dataColumns`,
    `downloadCsv`, `neutralizeFormula`, `documentLocale`, `resolveLocale`,
    `defaultAnnouncerStrings`, `filterConditions`, `isFilterGroup`,
    `normalizeFilterEntry`, `DATE_OPS`, `NUMBER_OPS`, `TEXT_OPS`, and the
    `DataGridVariantProps` type.

    What each was for, if you were using one: `typeOptions.emptyText` and the
    `emptyText` prop cover the empty-cell text; `toCsv` takes its delimiter as
    an argument and neutralizes formulas itself; `Grid.Root` sets the context
    that `getGridContext` read; theming goes through the `ui` prop and
    `defineDataGridConfig`, which is what `datagridVariants` bypassed.

    The formatters go with them - `formatCurrency`, `formatDate`,
    `formatNumber`, `formatPercent`, `toDate`, `toNumber`, `isBlank` and
    `FormatOptions` - now that a snippet is handed the formatted text instead
    of the tools to rebuild it. See `formatted` below.

### Changed

- `tooltip: true` shows what the cell shows, through sv5ui's `Tooltip`. It
  returned the raw value behind the cell - a currency column reading
  `$204,000.00` had a tooltip saying `204000`, a date reading `Aug 11, 2026`
  said `2026-08-11` - and it went out as a native `title`, which the design
  system cannot style. A `tooltip` function is unchanged apart from receiving
  `formatted` alongside the raw `value`.

    The trigger wraps the cell so a hover anywhere in it opens the tooltip, and
    it is taken out of the tab order: bits-ui hands its trigger a `tabindex` of
    0, and the grid is one tab stop. The `tooltipTrigger` slot is new and
    themeable. Mounting 50 rows of two tooltip columns measures 30.9ms against
    11.2ms without, which is the price of a component per cell - `tooltip` is
    opt-in per column, so only the columns asking for one pay it.

    The automatic tooltip for clipped text is untouched: it stays a `title`,
    measured on hover, because it can fire on any cell in the grid.

### Added

- `formatted` on `exportCsv` and `copySelection`: writes what the grid is
  showing rather than the value behind it. A user looking at `$204,000.00` and
  `Aug 11, 2026` copied `204000` and `2026-08-11`, and asking for the other one
  meant passing a `formatValue` callback that rebuilt formatting the grid had
  already done.

    Off by default, and deliberately so - a spreadsheet wants a number it can
    sum and a date it can sort. An explicit `formatValue` still wins, and a
    column whose `type` draws a widget has no text of its own, so the raw value
    stands in rather than an empty column.

- A `cell` snippet receives `formatted`: the text the built-in renderer would
  have printed for that value. Declaring `type` and `cell` together is now how
  a column keeps its formatting and decorates around it, rather than the
  snippet restating the column's own `typeOptions` - which is the shape AG Grid
  (`valueFormatted`) and MUI (`formattedValue`) both settled on. It is
  `undefined` where the built-in rendering is a widget rather than text, since
  no string stands for one, and it is computed only if the snippet reads it.
- Every cell callback receives `column`: `cell`, `cellClass`, `tooltip`,
  `colSpan` and `rowSpan`. A renderer that needs its own `def`, alignment or id
  had no way to reach them.
- `src/tests/public-api.test.ts` pins the runtime export list, so the surface
  grows or shrinks by decision rather than by accident. The blanket
  `export type *` over `core/types` had been publishing every type added there
  without anyone choosing to.

### Changed

- The entry file is three lines. Each area names its own exports -
  `core/index.ts`, `components/index.ts`, `features/index.ts` - one by one
  rather than re-exporting modules wholesale, so nothing reaches an app
  because it happened to be added to a folder. Nothing moved for a consumer:
  the same names come from `@sv5ui/datagrid` as before.

### Fixed

- A row pinned to the bottom draws its separator on the edge facing the rows,
  not on the one facing the grid's own border. Both pinned sections shared a
  rule that put the hairline under every row, which suits the top section -
  where the body is below - and left the bottom section with nothing between it
  and the rows above, plus a rule under its last row sitting on the viewport's
  bottom edge, where it read as a doubled line. The edge is now a `pinSide`
  variant of the `pinnedRow` slot; a `ui.pinnedRow` override still applies to
  both sections.

## [1.0.0] - 2026-08-10

### Added

- `rowCountChanged` on the event bus, emitted by `setRowCount` under
  `rowModel: 'server'` when the total it is given differs from the one before.
  It is the moment a server model learns how many rows it has, and the
  announcer now says the count there rather than counting the page.
- `registerDataGridIcons` and `datagridIcons` are exported. Nothing needs to
  call the registrar now that the import covers it, except a grid behind a
  dynamic `import()` whose module may load after the app's own icons render.
  It is idempotent.

### Changed

- Select-all adds the rows in view to the selection instead of replacing the
  selection with them, and clearing it takes those rows back out rather than
  emptying the lot. The header checkbox already reported on the rows the grid
  holds, so under `rowModel: 'server'` pressing it on page 2 dropped everything
  chosen on page 1, and under a filter it dropped the rows the filter hid.
  `clear()` still empties the selection, and `selectAll()` on an unfiltered
  client grid still selects every row.

### Fixed

- `setQuickFilter` from app code survives the toolbar. The quick filter box
  owned both directions of the sync in one effect: a call from outside woke it
  on `filtering.quick`, and it wrote the box's own value back over the call in
  the same flush, so a saved view, a deep link or a "clear all" button was a
  silent no-op wherever `<DataGrid toolbar />` was used. The box now pushes
  only what it produced, and mirrors a filter set from code instead of fighting
  it - so the text in it matches the filter in force, which it did not before.
- A grid on `rowModel: 'server'` stays on the page it is showing. Focusing a
  body cell turned to the page the focused row sits on, arithmetic that only
  holds when the grid holds the whole dataset - a server model holds one page,
  so its rows are indexed 0..n whichever page they came from and every click
  past page 1 snapped back to page 1 and fetched it. Selecting, editing,
  opening a cell menu and arrowing down off the page were all caught by it.
  Filtering and sorting already stood aside for a server model; paging now does
  too.
- A server model numbers its rows from the page it holds. The row index in a
  cell descriptor was offset by the page, so past page 1 every lookup into
  `preWindowNodes` pointed past the end of an array holding one page: `Space`
  selected the last row of the page rather than the focused one, `Ctrl+C` and
  type-to-edit reached nothing, and `aria-rowindex` ran past the
  `aria-rowcount` the grid reports. A client model, which holds the whole set,
  still offsets by the page.
- A server model tells a screen reader where in the whole set the page sits.
  `aria-rowcount` counted the rows the grid held - one page - and
  `aria-rowindex` counted from 1 within it, so every page read as "row 1 of
  10". The count is now the server's total and the index is offset by the
  page, which is what a client grid with pagination already reported.
- The announcer no longer counts the page after a filter under a server model.
  It said "10 rows" for a filter the server answered with 46, and said it
  before the request had even gone out; it now speaks on `rowCountChanged`.
- A click anywhere in the selection column toggles its row. The checkbox is
  18x18 inside a 44x40 cell, so 18% of the column was live and the rest looked
  identical and did nothing; the whole cell is now the target, in the header
  select-all as well as the rows. Shift still extends a range from the cell,
  and a row `isRowSelectable` rules out stays inert wherever it is clicked.
- The bundled icons register when the grid is imported rather than when a grid
  mounts. `Grid.Root` registered them from its instance script, so anything the
  app drew first - its own button carrying `lucide:copy`, an icon the grid
  already ships - found an empty store and fetched it, and the icon flickered
  in when the response landed. The call moves to the component's module script,
  which runs at import, before any render. This is where sv5ui registers its
  own bundle, for the same reason.

    Reproduced against a fresh SvelteKit app with the published tarball, built
    and served: the page asked for `?icons=copy,rocket` before, and only
    `rocket` after - an icon of the app's own that the grid never bundles.

## [0.3.0] - 2026-08-09

### Fixed

- `editing({ mode: 'row' })` now decides what a gesture opens. The option was
  stored and never read, so a double-click, `Enter` and `F2` opened a single
  cell whatever it said, and a row edit could only be reached from app code
  through `startRowEdit`. They all route through the new `beginEdit`, which
  honours the mode; `startEdit` and `startRowEdit` still ask for one shape by
  name and ignore it.
- A click on a field inside a row edit reaches that field. The cell carries a
  roving tabindex and the focus model pulled focus back onto it, so the
  keystrokes went nowhere and only `Tab` could get into a field.
- Opening a row edit puts the caret in its first editable field. Every editor
  mounts at once, and the last one to run used to keep the focus - the eye
  started at the first field while the caret sat in the last.
- A row edit no longer drops every select list open at once, which buried the
  rows beneath it. A cell edit still opens its list, which is what it is for.
- The announcer counts in the singular where the language has one. It said
  "1 rows selected", "1 rows copied" and "1 rows" after a filter. The same
  fault was in German, Spanish, French and Brazilian Portuguese, and the last
  three inflect the participle too, so "1 filas seleccionadas" needed the whole
  phrase rather than the noun alone. Forms come from `Intl.PluralRules`, not a
  `count === 1` branch: French and Portuguese read zero as singular, and
  Russian - already correct - needs three forms. The languages with no
  grammatical number are unchanged.
- The bundled icon set no longer guesses which fallbacks sv5ui needs from it.
  A hand-written list had named `loader-2`, which nothing renders, while sv5ui
  asks for `loader-circle`; it also restated three pagination chevrons sv5ui
  already ships. sv5ui registers its own defaults before the grid renders, so
  the generator now takes only what sv5ui leaves uncovered - today nothing.
  35 icons ship instead of 39, and none of them is dead.

### Changed

- A row edit draws one ring around the row rather than one per field. Each
  editor used to draw its own inset ring, so every seam between two fields read
  as a single doubled rule and the cells holding a widget editor drew no box at
  all - a row of loose boxes rather than one surface. Fields are now separated
  by a hairline, and a field shows a ring of its own only while it has focus.
  The `rowEditing`, `cellEditorInRow` and `cellEditorInRowDivider` slots are new
  and themeable.

## [0.2.0] - 2026-08-08

Six issues found while writing the documentation pages against 0.1.0. Two of
them change behaviour, so this is a minor rather than a patch.

### Fixed

- A setter no longer subscribes its caller to the state it reads on the way
  out. Called from an `$effect`, `setPageSize` used to reset the page the user
  had just turned to, and `toggleSort`, `setColumnFilter` and the column ops
  looped until Svelte stopped them. All seventeen writers now go through
  `mutator`.
- A `rowSpan` on the first visible column no longer draws a start edge over the
  viewport's own border, which read as a doubled rule down the grid's left side.
- A column that declares no `type` now shows the empty text for a blank, like
  every other column. It used to print the raw value, so a hole rendered as
  nothing at all and `typeOptions.emptyText` was never consulted.

### Changed

- `grid.api` has a type. It was `Record<string, unknown>`, so every member read
  back as `unknown` and calling one was an error - including the README's own
  server row model example. It is now `GridApi`: the kernel's `getState` and
  `setState` are always there, and each feature declares its own methods by
  augmenting the interface from its module, which is what a feature you write
  now does too. Contributed methods are optional, so calls through the flat bag
  need `?.`; `getPagination(grid)` and friends stay the typed path.
- Blank means null, undefined or the empty string everywhere. Sorting used to
  collate `''` among the values while the renderers and the `blank` filter
  operator called it empty, so `nulls: 'last'` did nothing for a column whose
  holes were empty strings. Set filters likewise fold `''` into the single null
  entry rather than offering a second, identical-looking one.

    A column that means something by `''` and relied on it sorting as a value
    needs a `sortFn` to keep the old order.

## [0.1.0] - 2026-08-07

The first release. Everything below is new, so it is grouped by area rather
than listed as a diff against a version nobody has.

### Kernel

- Feature-module system. A feature is a plain object plugging into
  `pipelineStage`, `createState`, `createApi`, `keybindings`, `menuItems`,
  `cellDecoration`, `serialize` and `hydrate` - the same hooks the built-in
  features use, so nothing the package ships needs privileged access.
- Row pipeline of pure transforms over `RowNode[]`, ordered by declaration so a
  stage never has to know what else is registered.
- `ColumnModel` with a px / flex / min-max sizing engine driven by CSS
  variables, and `FocusModel` with full keyboard navigation.
- Div-based ARIA `grid`, or `treegrid` once rows nest.

### Rows and columns

- Row and column virtualization: fixed heights on a fast path, per-row heights
  and `'auto'` on a Fenwick-tree offset cache. An `'auto'` row is measured back
  into the scroll offsets, keyed by row id so the measurement survives sorting.
- `scrollToRow` and `ensureVisible`.
- A list taller than the browser will render still reaches its last row.
  Engines clamp an element's height, so at 40px a million rows want 40M px and
  the last 160k used to be unreachable by scrolling; past the limit the spacer
  is scaled and scroll positions map through it. A list the browser can render
  at full height takes the same path it always did.
- Column resize (drag, double-click autosize, keyboard), reorder (drag and
  keyboard), three-section pinning, a visibility chooser and nested header
  groups.
- Cell spanning through `colSpan(ctx)` and `rowSpan(ctx)`. Covered cells are not
  rendered, the merged cell carries `aria-colspan` / `aria-rowspan`, and it is
  the single tab stop for the block. Row spans resolve against the whole row
  list, so scrolling into the middle of one still draws it; they are sized from
  the rows they cover and want uniform row heights rather than `'auto'`.
- `headerCell` draws the header label while `header` stays the plain text every
  non-visual surface reuses. `resizable` freezes a column's width, `tooltip`
  overrides or silences the hover tooltip, and `meta` carries app data the grid
  never reads.
- Expansion model, row pinning to top and bottom, full-width rows.
- Row reorder: a grip column, `Alt`+`ArrowUp`/`ArrowDown`, `isRowDraggable`, an
  `onReorder` callback and a `rowMoved` event. Dragging lifts a copy of the row
  that follows the cursor and auto-scrolls at the edges - the grid's own
  scroller when it has one, the page otherwise - so a row can be moved past
  what is on screen. Reordering rewrites `data`, so it is meant for an unsorted
  grid.

### Data operations

- Multi-sort with priority badges, per-type comparators, configurable null
  ordering, custom `sortFn`, `sortField` for a column that orders by something
  other than what it shows, and a configurable header cycle.
- Quick filter plus text, number, date, set and boolean column filters, with a
  serializable model, filter chips and custom predicates. Each column takes up
  to two conditions joined with and / or, and the text filter carries the
  negated operators and an opt-in `caseSensitive`.
- Single and multi row selection with a checkbox column, select-all,
  Shift-range and `isRowSelectable`. TSV copy, and CSV export taking a
  `delimiter`, an explicit `columns` list that may name hidden columns, and a
  `formatValue` callback.
- Cell and row editing with the sv5ui editors, standard-schema validation,
  transactions, undo/redo and clipboard paste from the focused cell.
- Opening an editor hands it the keyboard: a select drops its list open, a
  date lands on its first segment, a text field selects what is there. Typing
  a printable key on a focused cell opens the editor on that character, for
  the editors that can hold one.
- `Enter` commits where the editor does not claim it, `Tab` commits and moves
  on, and `Ctrl`/`Cmd`+`Enter` commits without leaving the cell - the way out
  of a textarea or a tags field, which own `Enter` for a newline and a tag.
- Client pagination, plus the server hooks `rowModel: 'server'` and
  `setRowCount`.
- `toFilterRequest` and `toSortRequest` produce normalized wire shapes for a
  server row model, kept separate from the internal models so they can stay
  frozen while those grow.
- Versioned JSON state snapshots through `getState` / `setState`, with
  `persistState` mirroring column layout, sort, filter, page size and density
  into `localStorage` and a `migrate` hook for older snapshots.

### Presentation

- Thirteen built-in cell renderers selected by column `type`: `text`, `number`,
  `currency`, `percent`, `date`, `datetime`, `boolean`, `badge`, `user`,
  `progress`, `rating`, `link`, `actions`.
- Toolbar with a quick filter, active filter chips, an export menu, the column
  chooser and the density toggle. The export menu offers every row the filter
  left or just the selection; the chooser lists only the columns an app
  declared and scrolls once there are more of them than fit on screen.
- A divider per header column. The resize handle sits on that edge but only
  appears on hover, so the line is what says where a column ends and what can
  be dragged; the body keeps no vertical rules of its own.
- Theming through `defineDataGridConfig` for app-wide defaults, a per-instance
  `ui` prop for slot overrides, and `cellClass` / `rowClass` for data-driven
  styling.
- Loading, empty and error states as replaceable surfaces. The skeleton fills
  the grid rather than showing a fixed few rows, taking its count from what the
  viewport or the page size would have held; `loadingRows` overrides it.
- Icons bundled and registered into Iconify on mount, so a running grid never
  fetches them.

### Localization

- Twelve languages ship from `@sv5ui/datagrid/locales`: `en-US`, `vi-VN`,
  `zh-CN`, `ja-JP`, `ko-KR`, `fr-FR`, `de-DE`, `es-ES`, `pt-BR`, `ru-RU`,
  `id-ID`, `th-TH`. Only what an app imports is bundled.
- The grid picks one from the page's own language; `locale` forces a tag, and
  assigning `grid.locale` switches in place, keeping the sort, filter and
  selection on screen. A tag nobody answers for falls back to English, and `vi`
  is answered by `vi-VN`.
- The same tag drives `Intl`, so number, currency and date columns that name no
  locale of their own follow the grid and reformat with it.
- A pack is `{ tag, labels, announcer }` with every key typed, so a language
  missing one fails the build. Labels can be functions, so a language states
  its own grammar - Russian counts rows through `Intl.PluralRules`.
- `labels` and `announcer` override single strings on top of the chosen pack.

### Fixed

Bugs found and closed before the first release.

- **Security** - reject script-bearing `href`s in link cells; neutralize
  spreadsheet formulas in CSV export.
- **Keyboard** - the grid is one tab stop. Every row's selection checkbox used
  to be tabbable, so leaving a hundred-row grid took a hundred presses; `Space`
  on the header cell now toggles select-all.
- **Keyboard** - the density control is one tab stop answering the arrow keys,
  and reports itself as a radio group rather than three independent toggles.
- **Focus ring** - one treatment across header, body and full-width cells. The
  header's floating controls covered its top and bottom edges and the row
  separator washed out its bottom, so the same ring came out a different weight
  on each side.
- **Accessibility** - the filler above an ungrouped column no longer reports
  itself as an unlabelled column header; keep the header filter and menu
  triggers reachable on touch devices that cannot hover.
- **Header layout** - the filter and column-menu triggers float over the end of
  the header rather than sitting in its flow, where they reserved their width
  even while invisible and left a narrow column nothing to render its label in.
- **Filter panel** - renders into `<body>`, so it is no longer clipped by the
  header cell or trapped under the pinned headers; re-anchors to its trigger
  while the grid or page scrolls; sits one layer below the sv5ui popups, so it
  no longer covers its own operator list; and picking an operator no longer
  reads as a click outside and closes it.
- **Filtering** - blank cells no longer match a numeric `between` filter.
- **Autosize** - measures the whole header including its controls, rather than
  only its first child, which collapsed right-aligned columns to the minimum
  width. Repeating it is now a no-op: content that stretches to the cell is no
  longer measured as if it had that width, so autosizing twice stopped creeping
  the column wider.
- **Cell overflow** - cells clip their content, so a wide badge or avatar no
  longer paints over the next column. An open editor still overflows, for its
  validation message.
- **Header groups** - a restored snapshot can no longer interleave two groups
  and repeat their labels over unrelated columns.
- **Selection** - the checkbox is centred in its column; sv5ui reserves a label
  slot whether or not anything visible goes in it.
- **Persistence** - restores synchronously, so a client-rendered grid does not
  flash its default layout on reload.
- **Pagination** - show the active page size in the footer select; stack the
  controls cleanly on narrow viewports; a shrinking dataset no longer strands
  the page.
- **Editing** - report undo and redo as edits.
- **Columns** - a long header on a sortable column truncates with an ellipsis
  and gets the hover tooltip, as unsorted columns already did.
- **RTL** - indent tree and group rows from the inline start, so nesting reads
  correctly under `dir="rtl"`.

### Known limits

Measured rather than assumed, and stated here so nobody has to discover them
in production. Numbers are Chromium at 39 columns; see the README for the
full table.

- **Quick filter is O(rows x visible columns) on the main thread** - about two
  seconds at a million rows, which blocks the UI. Filter on fewer columns or
  use `rowModel: 'server'` until it is made incremental.
- **Scrolling holds 60fps to roughly half a million rows** and falls to about
  28fps at a million with this many columns.
- **Past the browser's maximum element height the scroll range is scaled**, so
  every row stays reachable but a pixel of scrolling covers more than a pixel
  of content.
- **`rowSpan` resolves against the whole row list**, one pass per spanning
  column on every sort or filter. Fine for the report-shaped data it is for,
  costly at a million rows.
- **`getRowHeight: 'auto'`** puts the virtualizer on its variable-height path;
  a fixed height is cheaper where the rows allow it.
- **Row reorder rewrites `data`**, so an active sort re-sorts it immediately:
  clear the sort before offering the grip.
- **Server row model covers filter, sort and paging.** Grouping, tree data and
  infinite scroll are not in this release.

### Development

- A playground route per feature (basic, columns, filters, selection, editing,
  renderers, rows, reorder, virtual, theming, persistence, headless, spans),
  plus five review routes: `qa` runs every feature in one grid with live state
  and loading / error / empty / RTL switches, `i18n` switches between the
  twelve languages in place, `export` shows the exact bytes a CSV export
  produces, `spans` exercises row and column spanning against a pinned column,
  `editors` puts all ten built-in editors next to the validation rule each
  column enforces, and `stress` loads up to a million rows across 39 columns
  and reports what each load cost.
- Performance budgets in CI as coarse regression ceilings, measured best-of-3
  so a loaded machine does not fail a build.

[2.1.1]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v2.1.1
[2.1.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v2.1.0
[2.0.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v2.0.0
[1.3.1]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v1.3.1
[1.3.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v1.3.0
[1.2.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v1.2.0
[1.1.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v1.1.0
[1.0.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v1.0.0
[0.3.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v0.3.0
[0.2.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v0.2.0
[0.1.0]: https://github.com/ndlabdev/sv5ui-datagrid/releases/tag/v0.1.0
