# Analytics and the dashboard

## Purpose

Records how the libraries are used — each **use** of a part, an insert into
Onshape, SOLIDWORKS or Fusion, or a STEP download, and each launch from Onshape —
how often people report problems, and who uses each of the app's features, and shows it on a public dashboard: totals and trends, per-library health,
which parts and configuration options are used, and which aren't. Aster has a dashboard of its own. It exists so
the library team can see what to maintain and what to cut.

It records nothing a user sees back about themselves, and reports only
aggregates.

## Invariants

- Tracking never fails or delays the request it records.
- Analytics routes are public: they never call `getUserId()` or
  `getOnshapeApi()`, and never return anything about one user.
- Every rollup is derivable from the event log alone, so the rollups can be
  rebuilt by replaying it.
- The log never holds an event the rollups don't count.
- Besides `daily_feature_users`, which every event that is a use of an
  `AppFeature` writes, an event without a library writes one rollup and no
  other: `daily_app_opens` for an open, `daily_version_metrics` for a version
  run, an Auto Assembly run its four `daily_assembly_*` tables, a check of
  its picks `daily_assembly_check_problems`, and a
  FeatureScript add its two, `daily_featurescript_metrics` and
  `daily_featurescript_users`. An event of Aster's writes `daily_aster_users`, and one about an
  article `daily_article_users` too. A report writes `daily_report_metrics` alone,
  with a library or without, and a saved configuration nothing else. Every
  other rollup is keyed by library.
- `featuresOf` is the one place that says which events are a use of which
  feature.
- Everybody a rollup names has a record in `users`, dated no later than the
  first day it names them.
- **What's recorded of Aster is that something was done, and by whom, and never what was asked, designed or
  found.** An article of Aster's own is named, and a team's is only counted as one of any team's.
- Every nudge toward a feature is in `NUDGES`, added in the change that ships
  it, and its withdrawal where the chart should show one. Every release since tracking began is in `RELEASES`, the
  same way.
- An event's columns are decided in `logged-event.ts`; a new column fails to
  compile until each kind of event says what it holds.
- Values are compared and counted canonically, never by configuration key.
- `UseSource.UNKNOWN` is written only by the import: a request's `source` is
  one of `CLIENT_USE_SOURCES`.
- Changing what a column means bumps `EVENT_SCHEMA_VERSION`.
- A use is one of `USE_EVENT_TYPES`, and writes every rollup any use writes;
  only its `UseTarget` and the insert-only flags tell the kinds apart. A count
  labelled "uses" sums them all; "inserts" means the uses that went into
  Onshape.
- A use is one part, inserted or downloaded. An action that places several
  parts — an insert and fasten to several picked edges, an Auto Assembly run —
  records one use per part, and every count of uses sums them, the headline
  numbers included.
- A share of a choice only a person makes divides by the uses that choice was
  open to, not by every use.
- Every new or major feature records its use here, in the same change.

## Decisions

- **A version run has no library.** It acts on whatever document Onshape
  launched the app from. Attributing it to the library the person happened to
  have open would say more about their last tab than about anything real, so
  `library_id` is null and the run rolls up into a table of its own.
- **FeatureScript parts are Auto Assembly on the dashboard.** Placing them is
  one of the things Auto Assembly does, not another way people use the app.
  The log and `daily_source_metrics` keep the two sources apart, and the Auto
  Assembly dashboard's **Where parts came from** shows the split.
- **A FeatureScript add is not a use.** A feature is no library's part, so
  it counts toward no library's uses, users or parts, and rolls up into tables
  of its own; the owner reads them in each feature's card
  (`GET /api/featurescripts/stats`), and the overview's FeatureScripts section
  all time.
- **A person's record is created by their first event.** It dates everybody,
  standalone users included, which allows new users and growth in users over
  time. Working first days out from the rollups on each request reads every
  person's days and holds D1 for seconds.
- **Times used are counted from `0017_feature_times.sql` on.** Rows from
  before hold `times` null. Filling them means replaying the event log, which
  outlasts D1's 30-second limit, so it waits until a feature needs it. A
  partial index holds the null rows, so finding where counting begins skips
  the rest.
- **An Auto Assembly run's uses are Auto Assembly's alone.** A run's planner
  fastens the parts it places. Counting those toward Insert and fasten would
  credit a choice nobody made.
- **A saved configuration is not activity.** Updating one places nothing, so
  like a report it writes no library rollup; it counts only toward its
  feature's reach.
- **Reports are not activity.** Reporting a library's part is not using it, so
  a report writes no row to `daily_metrics`, `daily_user_activity` or
  `user_stats`, even when it names a library.
- **Version runs are not activity.** They write no row to `daily_user_activity`
  or `user_stats`, only to their own table and `daily_feature_users`: "active user" means somebody who used a part,
  and counting runs there would move the line under every historical
  figure. An open is activity, which is why it is unioned in.
- **A download is a use.** Somebody who downloads a part is using the library
  as much as somebody who inserts it, so a download feeds the same totals,
  users, part counts and configuration counts, and the dashboard says "uses"
  for them together. A separate set of download rollups would leave every part
  and option looking less used than it is. `UseTarget` keeps downloads apart
  where the split matters, without a column per kind.
- **Signed out is nobody.** A generated part downloads signed out, and the use
  counts toward the part and the library. One shared `signed-out` id would read
  as a single, very busy person, so it is left out of every count of people.
- **A copy of an add-in is a person.** Nobody signs in from SOLIDWORKS or
  Fusion, so an insert there is by the add-in's random id
  ([cad.md](./cad.md)). It joins the counts of people but no team's, and
  neither program is ranked between teams.
- **Whoever reads Aster signed out is counted, and isn't a person.** Its examples and articles need no account,
  so most readers have none. Their openings share one `signed-out` row a day, which counts toward times and never
  toward people. Telling them apart would take an id kept in the browser of somebody who never agreed to one.
- **An article is read once it's been on screen for 30 seconds**, counted by the page while its tab is showing,
  since an opening alone can't tell a reader from somebody who left at once.
- **Opening an article is a use of Aster.** Its front page, an article's reading and the viewer's tools aren't:
  they come with an opening that already counts, or are only looking in.
- **Uses count parts, not actions.** The headline numbers say how much of the
  library ends up in people's work, so a run that places 120 screws adds 120,
  and grows them as automation places more. A part's counts, its rank and its
  options' counts include automated parts the same way, with nothing to tell
  a person's pick from a planner's, and no event records which action placed
  it. A share that measures a person's choice keeps its own denominator
  instead, so automated parts can't dilute it.
- **A download is recorded when the export starts.** That is the request that
  carries the selection and source; the file route knows only the
  translation. An export Onshape later fails still counts, as an insert whose
  fasten fails still does.
- **The rollup columns keep their insert names.** `insert_count`,
  `first_inserted_at` and `last_inserted_at` count every use; renaming a column
  in D1 rebuilds its table for no reader's benefit, so the code's names say
  uses and the columns' say inserts.
- **The overview is one route per area.** One request computing everything
  failed whole when any query did, showed nothing until the slowest finished,
  and held D1 for all of it at once. Per area, a section fails or waits on its
  own, and its zero state says which.
- **Indexes for the dashboard's reads.** D1 runs one query at a time per
  database, so a slow read queues every other, the app's included, until D1
  refuses them. `saved_parts_insertable_idx` serves the parts table's saver
  counts, which otherwise scan every saved part per part, and
  `daily_app_opens_day_opens_idx` covers summing a range's opens, which the
  primary key's index can't. At a season's volume they take the overview
  page's reads from about 3 s to under 0.4 s.
- **A log plus rollups.** The log keeps everything for replay; rollups keep every
  dashboard read a small indexed query.
- **The log is in R2, not D1.** Nothing in the running app reads it, and it
  grows without bound. In D1 a scan of it held the database, which runs one
  query at a time, for seconds, and outlasted a migration's 30-second limit.
  In R2 it costs nothing to keep and a query of it runs elsewhere.
- **Keyed by element, not insertable.** An insertable row is replaced when a tab
  is removed and re-added; its element id is not.
- **Fastenable inserts are their own denominator.** Preselection and Auto
  Assembly only place parts that offer insert and fasten, into an assembly;
  measured against every insert they would read as rare however often they
  replace the alternative. Only events from schema version 3 carry
  `fastenable` and `preselected`, so the breakdown counts from then.
- **The module isn't called `events.ts`.** Ad blockers match an `events-<hash>.js`
  chunk, and the frontend imports its enums.
