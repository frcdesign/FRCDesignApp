# Performance queries

Timings go to the Workers Analytics Engine dataset `frc_design_app_performance`,
kept three months, from staging, production and Previews. `src/backend/lib/telemetry.ts`
writes them. They hold no user or document ids.

`/dashboard/performance` shows the main ones to the app's admins. To chart another: the Worker's **Metrics** tab, **Edit**, **Add panel**, **Build panel**,
and paste a query from here.

| Column    | Holds                                                             |
| --------- | ----------------------------------------------------------------- |
| `blob1`   | Kind: `onshape`, `route` or `client` (timed in the browser)       |
| `blob2`   | Environment                                                       |
| `blob3`   | Feature                                                           |
| `blob4`   | Runner: `route`, `workflow`, `client`, or `ci` (GitHub's `fs`)    |
| `blob5`   | The route or workflow that ran it                                 |
| `blob6`   | Method                                                            |
| `blob7`   | Onshape endpoint, route or wait                                   |
| `blob8`   | HTTP status, `timeout` or `failed`; a wait's outcome              |
| `double1` | Milliseconds; a batch's mean                                      |
| `double2` | Requests the point stands for: a big reload writes its in batches |

Count with `SUM(double2)`, never `COUNT()`.
