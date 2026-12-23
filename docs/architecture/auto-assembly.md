# Auto Assembly

## Purpose

Assembling parts into an assembly automatically. It does two things:

- **Fasteners**: putting a screw, and a washer and nut where they're wanted,
  in each hole picked in an assembly. Each screw is sized to its hole, and long
  enough to go through everything on its axis. Or a rivet in each hole, its
  grip sized to what it holds together.
- **FeatureScript parts**: putting in the parts robot-code's FeatureScripts
  declared, such as Robot bearing's bearing and Robot bushing's bushing, each
  fastened on the connector its feature made for it. The **Assemble
  FeatureScript parts** button starts it, with nothing picked.

It acts on whatever assembly Onshape launched the app from, under the
caller's own Onshape permissions; the library's access levels have no say over
it.

It inserts only standard fasteners: the lengths and parts the catalog says each
vendor makes. It has no FTC fasteners yet.

Its screws, washers, nuts and rivets are FRCDesign's library fasteners: the same Part
Studios someone inserts from the library's Fasteners group. Each studio's
feature takes flat enums with no conditions, each wired to a configuration
input of the same options, and the configuration's visibility conditions show
only what's made.

The FeatureScripts own everything the catalog says:
`featurescripts/fasteners/fastenerTables.ts` generates the features'
FeatureScript data, the Part Studios' configurations, and the release record
posted with them. The fasteners are a
part set (`[parts.fasteners]`): `fs release fasteners` releases
them into FRCDesign's Fasteners library document, Part Studios and all, not to
its public frontend document. They're generated parts (see
[generated-parts.md](./generated-parts.md)): its release record holds the
catalog, its studios are placed in FRCDesignLib's Fasteners group, and Auto
Assembly reads both (`FastenerSet`; see [releases.md](./releases.md)). The hole scan is the app's own
(`src/backend/features/auto-assembly/hole-scan.fs`), beside the code that
parses its answer.

## Code map

Where to start reading, in the order a run goes: picking, the form, starting
a run, the run's steps, then reporting.

`src/frontend/lib/selection.ts` and `src/frontend/components/query-list.tsx`,
shared with insert and fasten

```ts
// Keeps a SELECTION message's entities, leaving out whole occurrences.
function parseSelections(data: unknown): OnshapeSelection[];
// The one focused list, and handing it how the window's selection changed.
const useOnshapeSelection: UseBoundStore<StoreApi<SelectionState>>;
function onPick(listId: string, handler: PickHandler): () => void;
// Says the app made the window show a selection, so its SELECTION messages aren't picks.
function expectSelection(selection: OnshapeSelection[]): void;
function expectCleared(): void;
// Onshape's query parameter, for entities picked in the Onshape window.
function QueryList(props: QueryListProps): ReactNode;

interface OnshapeSelection {
    entityType: string;
    /** Its deterministic id in the Part Studio it's from. */
    selectionId: string;
    /** The part occurrence it's on, from the assembly down. */
    occurrencePath: string[];
}

interface SelectionState {
    /** The query list taking picks; none takes them when absent. */
    focused?: string;
    /** What the Onshape window last said it has selected. */
    shown: OnshapeSelection[];
    /** A selection the app asked Onshape to show, until it arrives or a second passes. */
    awaited?: { keys: string; until: number };
    /** Takes a SELECTION message's whole selection. */
    receive: (selection: OnshapeSelection[]) => void;
    focus: (listId: string | undefined) => void;
}

interface SelectionChange {
    added: OnshapeSelection[];
    removed: OnshapeSelection[];
    /** Onshape cleared a highlight the app made, as a click in its window does. */
    isHighlightCleared: boolean;
    /** Someone deselected part of a highlight the app made, which the list keeps. */
    isDeselectRefused: boolean;
}

type PickHandler = (change: SelectionChange) => void;

interface QueryListProps {
    /** Unique on the page: which list takes picks. */
    id: string;
    label: string;
    entities: OnshapeSelection[];
    onChange: (entities: OnshapeSelection[]) => void;
    /** Which picks it takes; the rest are refused. */
    accepts: (entity: OnshapeSelection) => boolean;
    /** What the Onshape window lets be picked while it's focused. */
    filter: SelectionFilter;
    /** A row's name; its kind and number by default. */
    describe?: (entity: OnshapeSelection, index: number) => string;
    /** Beside a row's name: a status, say. */
    rowSection?: (entity: OnshapeSelection) => ReactNode;
    /** Takes picks whenever no list does, as a form's first list should. */
    autoFocus?: boolean;
    /** Red while it has no picks, as Onshape marks a required query. */
    required?: boolean;
    /** What's wrong with a row: shown under it, in its status's color. */
    problem?: (entity: OnshapeSelection) => RowProblem | undefined;
    /** Whether the rows' problems are being worked out, shown by a spinner beside Clear. */
    isChecking?: boolean;
    /** Takes picks from what the Onshape window has selected without limiting them, until clicked. */
    isPassive?: boolean;
}

/** Why a row won't do what it was picked for (an error), or what's off about how it will (a warning). */
interface RowProblem {
    message: string;
    status: Status.ERROR | Status.WARNING;
}
```

`src/frontend/features/auto-assembly/parameters.ts`,
`src/frontend/features/auto-assembly/options.ts` and
`src/frontend/features/auto-assembly/store.ts`

```ts
const FORM_PARAMETERS: ConfigurationParameter[];
// Sizing: Automatic (a length or grip per hole) or Manual (the screw's Length, or the rivet's Grip).
const SIZING_PARAMETER: EnumParameter;
// The choices as entered (kept) and the picks (not).
const useAutoAssemblyStore: UseBoundStore<StoreApi<AutoAssemblyState>>;
// Every studio's selection normalized, and each part into the screw's size.
function settleChoices(set: FastenerSet, choices: Choices): SettledChoices;
// The run's options, its quantities in metres, for the navbar's program; a rivet's alone, with no washers or nut.
function fastenerOptions(
    settled: SettledChoices,
    program: Program
): FastenerOptions;
// Select by. Its Existing screws option reads Existing rivets for a rivet.
function selectionMode(settled: SettledChoices): SelectionMode;

interface AutoAssemblyState extends Choices {
    targets: OnshapeSelection[];
    excluded: OnshapeSelection[];
    /**
     * The inputs set by hand since the panel opened or a run started
     * (`specifiedKey`), as Onshape's editing logic calls them specified: what's
     * picked, and the screw's vendor, set only the rest.
     */
    specified: string[];
    /** The panel opened: nothing is specified yet. */
    open: () => void;
    setForm: (id: FormInput, value: string) => void;
    setMode: (mode: FastenerMode) => void;
    setScrew: (id: string, value: string) => void;
    setRivet: (id: string, value: string) => void;
    /** The screw's inputs as the picks say, but those specified. */
    followScrew: (screw: Record<string, string>) => void;
    /** The rivet's inputs as the picks say, but those specified. */
    followRivet: (rivet: Record<string, string>) => void;
    /** Each washer and the nut added as the existing screw has it, configured as its own, but for what's specified. */
    followParts: (existing: ExistingScrew) => void;
    /** Updates this screw or rivet alone, with nothing specified, so everything follows it: how Edit parts hands one over. */
    updateFastener: (part: OnshapeSelection, fastener: FastenerType) => void;
    /** Picks cleared, and nothing specified, after a run starts. */
    finishRun: () => void;
    setPart: (part: Part, id: string, value: string) => void;
    setAdded: (part: Part, added: boolean) => void;
    setTargets: (targets: OnshapeSelection[]) => void;
    setExcluded: (excluded: OnshapeSelection[]) => void;
}

interface Choices {
    /** Auto Assembly's own parameters. */
    form: PartialSelection;
    mode: FastenerMode;
    screw: PartialSelection;
    rivet: PartialSelection;
    parts: Record<Part, PartialSelection>;
    added: Record<Part, boolean>;
}

interface SettledChoices {
    /** What they were settled onto. */
    set: FastenerSet;
    form: Selection;
    /** A rivet only where the library loaded rivets. */
    fastener: FastenerType;
    mode: FastenerMode;
    screw: ScrewChoice;
    /** Undefined where the library loaded no rivets. */
    rivet: RivetChoice | undefined;
    /** Undefined where nobody makes the part in the screw's size. */
    parts: Record<Part, PartChoice | undefined>;
    /** Which parts go in: added, made in the size, and allowed by the rest. */
    added: Record<Part, boolean>;
}

enum FormInput {
    SELECT_BY = "selectBy",
    FASTENER = "fastener",
    STOP = "stop",
    MAX_LENGTH = "maxLength",
    MAX_THREAD_DEPTH = "maxThreadDepth"
}

enum Part {
    SCREW_WASHER = "screwWasher",
    NUT = "nut",
    NUT_WASHER = "nutWasher"
}
```

`src/frontend/features/auto-assembly/components/auto-assembly-panel.tsx`,
`src/frontend/features/auto-assembly/components/fastener-options-form.tsx`,
`src/frontend/components/parameter-group.tsx` and
`src/frontend/components/parameter-input.tsx`

```ts
// The last run, the Selections group, the options, and Insert.
function AutoAssemblyPanel(props: AutoAssemblyPanelProps): ReactNode;
// The Fastener group; for a screw, the Length group and a group per washer and the nut.
function FastenerOptionsForm(props: FastenerOptionsFormProps): ReactNode;
// Onshape's parameter groups, as unstyled accordions: each folds from its title, and may be driven by a checkbox beside it.
function ParameterGroup(props: ParameterGroupProps): ReactNode;

interface AutoAssemblyPanelProps {
    assembly: ElementPath;
}

interface FastenerOptionsFormProps {
    settled: SettledChoices;
}

interface ParameterGroupProps {
    title: string;
    /** A checkbox in its header, as an Onshape feature's: unticked, its rows are gone. */
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    children?: ReactNode;
}
```

`src/frontend/features/auto-assembly/queries.ts`

```ts
// The fasteners FRCDesignLib loaded, at its cache version; null before it loads them.
function useFastenerSetQuery();
function useInsertMutation(assembly: ElementPath);
// Scans the assembly's Part Studios as the panel opens; nothing waits on it.
function usePrepareHoles(assembly: ElementPath): void;
function useAssemblyJobQuery(assembly: ElementPath | undefined);
```

`src/backend/features/auto-assembly/routes.ts`, `jobs.ts` and `contract.ts`

```text
GET  /api/auto-assembly/parts?v=  the fasteners the library loaded, or null, immutable under FRCDesignLib's cache version
POST /api/auto-assembly/prepare   scans the assembly's Part Studios, nothing picked, into the cache
POST /api/auto-assembly/insert    starts a run fastening the picked holes
GET  /api/auto-assembly/job?documentId=&instanceId=&elementId=    the run this assembly last started
```

```ts
async function reportJob(
    env: AppBindings,
    assembly: ElementPath,
    status: AssemblyJobStatus
): Promise<void>;
// A stored RUNNING is checked against its workflow run.
async function getJobStatus(
    env: AppBindings,
    assembly: ElementPath
): Promise<AssemblyJobStatus>;
function pendingTasks(): AssemblyTask[];

interface FastenerOptions {
    program: Program;
    /** A screw when absent. */
    fastener?: FastenerType;
    mode: FastenerMode;
    /** Its length is the preset's, and automatic picks one in its place. */
    screw: ScrewChoice;
    /** Under the head; none when absent. */
    screwWasher?: PartChoice;
    /** Where the screw comes out the far side; none when absent. */
    nut?: PartChoice;
    /** Under the nut; only with one. */
    nutWasher?: PartChoice;
    stop: StopCondition;
    /** Metres; the longest an automatic screw may be; with `StopCondition.MAX_LENGTH` only. */
    maxLength?: number;
    /** Metres; the farthest an automatic screw goes past where threads, or a blind hole, start. */
    maxThreadDepth: number;
    /** With `FastenerType.RIVET` only: its grip is the preset's, and automatic picks one in its place. */
    rivet?: RivetChoice;
}

/** What goes in each hole: a screw, with its washers and nut, or a rivet. */
enum FastenerType {
    SCREW = "screw",
    RIVET = "rivet"
}

enum FastenerMode {
    /** Long enough for each hole, from what it goes through. */
    AUTOMATIC = "automatic",
    /** One length, wherever it's put. */
    PRESET = "preset"
}

enum StopCondition {
    /** Through every hole on the axis, gaps and all. */
    ALL_HOLES = "all-holes",
    /** Within the maximum length (`maxLength`). */
    MAX_LENGTH = "max-length",
    /** At a planar face picked to stop at (`stopFace`), where each hole's axis meets it. */
    FACE = "face"
}

interface AssemblyJobStatus {
    state: AssemblyJobState;
    jobId?: string;
    tasks?: AssemblyTask[];
    /** Each screw the run puts in, once its parts are known. */
    screws?: RunScrew[];
    /** Each hole picked, and what it got or why it got nothing, once indexed. */
    holes?: PlannedHole[];
    /** Each pick, with its problem, once indexed. */
    picks?: RunPick[];
    result?: AssemblyJobResult;
    /** Why the whole run stopped, when it did. Written for the user. */
    error?: string;
    /** When it ended, in epoch milliseconds. */
    finishedAt?: number;
}

interface AssemblyTask {
    action: AssemblyTaskAction;
    state: AssemblyTaskState;
    /** Why it failed, written for the user. */
    reason?: string;
    /** What it left undone, though it finished, written for the user. */
    warning?: string;
}

/** A pick a run was given, with its problem, as the check would have marked it. */
interface RunPick {
    list: PickList;
    entity: SelectedEntity;
    problem?: Omit<AssemblyPickProblem, "key">;
}

/** Which of the form's lists a pick was made in. */
enum PickList {
    TARGETS = "targets",
    EXCLUDED = "excluded",
    REPLACED = "replaced",
    STOP_FACE = "stop-face"
}

interface PickProblem {
    /** The pick's part path, joined with "/", then "|" and its id. */
    key: string;
    message: string;
    severity: ProblemSeverity;
}

enum ProblemSeverity {
    /** It won't be fastened or replaced as asked. */
    ERROR = "error",
    /** It will be, but not as well as it should: a screw that doesn't fit, say. */
    WARNING = "warning"
}

/** Auto Assembly's, with what kind it is, as analytics counts them. */
interface AssemblyPickProblem extends PickProblem {
    kind: ProblemKind;
}

enum ProblemKind {
    /** A target that gave no circular edge. */
    NOT_A_HOLE = "not-a-hole",
    /** A face none of whose holes is made for the screw's size. */
    NO_HOLE_OF_SIZE = "no-hole-of-size",
    /** A hole that won't plan ready. */
    NO_FIT = "no-fit",
    /** A hole that plans ready, with a warning. */
    HOLE_WARNING = "hole-warning",
    /** A hole with a library screw in it already. */
    ALREADY_FASTENED = "already-fastened",
    /** An edge to exclude that isn't a hole in the faces picked. */
    NOT_IN_FACES = "not-in-faces",
    STOP_FACE = "stop-face",
    /** A screw to update that isn't one. */
    NOT_A_SCREW = "not-a-screw",
    /** A screw to update whose hole won't plan ready. */
    SCREW_NO_FIT = "screw-no-fit"
}

enum AssemblyJobState {
    /** No run has been started in this assembly, or the last one aged out. */
    NONE = "none",
    RUNNING = "running",
    COMPLETE = "complete",
    FAILED = "failed"
}

interface PlannedHole {
    /** The circular edge's occurrence path and edge id, joined. */
    key: string;
    status: HoleStatus;
    /** Why it can't be fastened, in words, when it can't. */
    reason?: string;
    /** The screw size, or on a rivet run the rivet size, the hole is made for, where it's one the catalog has. */
    madeFor?: string;
    /** Its circular edge is a countersink's rim: the hole is made for a flat head. */
    isCountersunk?: boolean;
    /** What's off about how it's fastened, in words: a screw that doesn't fit as it should, or no nut. */
    warning?: string;
    end?: HoleEnd;
    /** Metres, from the circular edge to where the stack ends. */
    depth?: number;
    screw?: ScrewChoice;
    screwWasher?: PartChoice;
    nut?: PartChoice;
    nutWasher?: PartChoice;
    /** In place of a screw and its parts, on a rivet run. */
    rivet?: RivetChoice;
}

interface AssemblyJobResult {
    /** Parts inserted. */
    inserted: number;
    /** Parts fastened to where they sit. */
    fastened: number;
    /** Screws updated: taken out, with their washers and nuts, for new ones. */
    replaced: number;
}

/** A screw a run puts in a hole, with the parts that go with it. */
interface RunScrew {
    /** The planned hole's key. */
    hole: string;
    /** Whether it updates a screw already there, which is deleted first. */
    isUpdate: boolean;
    parts: RunPart[];
}

/** A part a run inserts, as it goes. */
interface RunPart {
    role: RunPartRole;
    /** Its occurrence path in the assembly, once inserted. */
    path?: string[];
    /** Whether it's mated where it sits. */
    isFastened?: boolean;
}

enum RunPartRole {
    SCREW_WASHER = "screw-washer",
    SCREW = "screw",
    NUT_WASHER = "nut-washer",
    NUT = "nut",
    RIVET = "rivet"
}

enum AssemblyTaskAction {
    INDEX = "index",
    /** Skipped when no screw to update has a new plan. */
    REMOVE = "remove",
    INSERT = "insert",
    FASTEN = "fasten"
}

enum AssemblyTaskState {
    PENDING = "pending",
    RUNNING = "running",
    DONE = "done",
    FAILED = "failed",
    /** Not tried, since an earlier step failed or left it nothing to do. */
    SKIPPED = "skipped"
}

enum HoleStatus {
    READY = "ready",
    /** A library screw is already in it. */
    FASTENED = "fastened",
    /** Nothing in the catalog fits, or reaches far enough within the maximum length. */
    NO_FIT = "no-fit",
    /** A hole in a face picked, made for another size than the run's screw: left alone. */
    SKIPPED = "skipped"
}

enum HoleEnd {
    /** Out the far side, where a nut goes. */
    THROUGH = "through",
    /** In threads. */
    TAPPED = "tapped",
    /** At the bottom of a hole without threads. */
    BLIND = "blind"
}

interface AutoAssemblyIn {
    assembly: ElementPath;
    selectionMode: SelectionMode;
    /** Faces to fasten every hole in, or the holes' edges, by `selectionMode`. */
    targets: SelectedEntity[];
    /** The edges of holes in `targets` to leave out; faces only. */
    excluded: SelectedEntity[];
    /** Picks on library screws to take out, with their washers and nuts, and fasten again. */
    replaced: SelectedEntity[];
    /** The planar face `StopCondition.FACE` stops at; only with it. */
    stopFace?: SelectedEntity;
    /** Circular edges in `targets` fastened from the far end of their holes. */
    flipped?: SelectedEntity[];
    /** Every screw in `replaced` goes in from the other end of its holes. */
    flipScrews?: boolean;
    options: FastenerOptions;
}

enum SelectionMode {
    FACES = "faces",
    LOCATIONS = "locations",
    SCREWS = "screws"
}

interface SelectedEntity {
    occurrencePath: string[];
    /** Its deterministic id in the Part Studio it's from. */
    entityId: string;
    entityType: SelectedEntityType;
}

enum SelectedEntityType {
    EDGE = "EDGE",
    FACE = "FACE"
}

enum AssemblyJobOutcome {
    SUCCESS = "success",
    /** Some holes or parts weren't done, after something was. */
    PARTIAL = "partial",
    FAILED = "failed"
}
```

`src/backend/features/auto-assembly/workflow.ts`

```ts
// A run, step by step: index, insert, fasten, record its inserts, finish,
// record the run.
class AutoAssemblyWorkflow extends WorkflowEntrypoint<
    AppBindings,
    AssemblyJobParams
> {}

type AssemblyJobParams = {
    /** Whose Onshape session the run borrows; see the load workflow. */
    sessionId: string;
    /** Who started it, whom its inserts are recorded for. */
    userId: string;
} & (
    | { kind?: AssemblyRunKind.FASTENERS; request: AutoAssemblyIn }
    | { kind: AssemblyRunKind.DECLARED_PARTS; request: DeclaredPartsIn }
);
```

`src/backend/features/auto-assembly/index-declared.ts`,
`src/backend/features/auto-assembly/declared.ts`,
`src/backend/features/auto-assembly/part-scan.ts` and
`src/backend/features/auto-assembly/part-scan.fs`

```ts
// Reads the assembly, scans every Part Studio in it for declaring connectors, and plans each.
async function indexDeclared(
    client: OnshapeApi,
    kv: KVNamespace,
    db: Db,
    assembly: ElementPath,
    choices?: DeclaredChoices
): Promise<DeclaredPlan[]>;
// A Part Studio's declaring connectors, from KV where this edit was scanned before.
async function scanDeclaredParts(
    client: OnshapeApi,
    kv: KVNamespace,
    source: StudioSource
): Promise<ScannedConnector[]>;
function assemblyConnectors(
    occurrences: PartOccurrence[],
    scans: Map<string, ScannedConnector[]>
): AssemblyConnector[];
// Of a tab loaded more than once, the latest load.
async function findProducts(
    db: Db,
    declarations: Declaration[]
): Promise<Map<string, DeclaredProduct>>;
function planDeclared(
    connectors: AssemblyConnector[],
    products: Map<string, DeclaredProduct>,
    occurrences: PartOccurrence[],
    choices?: DeclaredChoices
): DeclaredPlan[];
// Each ready part, then its screw's nut.
function declaredInserts(plans: DeclaredPlan[]): DeclaredInsert[];
function declaredInsertGroups(inserts: DeclaredInsert[]): object[];
// Which parts a run places, and which flipped; every part, none flipped, by default.
interface DeclaredChoices {
    parts?: string[];
    flipped?: string[];
}
// The part's connector first, the host's second, so the host stays put.
function declaredMate(insert: DeclaredInsert, path: string[]): object;
```

`src/backend/features/auto-assembly/declared-screws.ts`

```ts
// Each ready declared screw planned as a picked hole is: its length and nut, or why not.
function planScrews(
    plans: DeclaredPlan[],
    context: ScrewContext
): DeclaredPlan[];

interface ScrewContext {
    catalog: Catalog;
    holes: AssemblyHole[];
    placed: PlacedScrew[];
    /** The declared nuts' studios, by `productKey`. */
    products: Map<string, DeclaredProduct>;
}

enum DeclaredPartStatus {
    READY = "ready",
    /** The part is already on its connector. */
    PLACED = "placed",
    /** The library has no such part, or it can't be fastened; `reason` says which. */
    UNPLACEABLE = "unplaceable"
}
```

`src/backend/features/auto-assembly/run-summary.ts`, a leaf module the
dashboard also imports: what analytics records of a finished run
(`summarizeRun`, `AssemblyRunSummary`) and of a check that answered problems
(`AssemblyCheckSummary`). Its enums and the dashboard that reads
them are in [analytics.md](./analytics.md).

`src/backend/features/auto-assembly/index-holes.ts`,
`src/backend/features/auto-assembly/assembly-read.ts`,
`src/backend/features/auto-assembly/assembly.ts`,
`src/backend/features/auto-assembly/scan.ts` and
`src/backend/features/auto-assembly/hole-scan.fs`

```ts
// Reads the assembly and scans every Part Studio its scope needs.
async function indexHoles(
    client: OnshapeApi,
    kv: KVNamespace,
    assembly: ElementPath,
    targets: SelectedEntity[],
    excluded: SelectedEntity[],
    fasteners: FastenerSet | undefined,
    replaced?: Replaced,
    stopFace?: SelectedEntity,
    flips?: Flips,
    scope?: IndexScope
): Promise<IndexedHoles>;
// The definition and its workspace's Part Studio microversions, from KV while the assembly tab is unchanged,
// or, given `holding`, at the last read that has every one of those occurrences.
async function readAssembly(
    client: OnshapeApi,
    kv: KVNamespace,
    assembly: ElementPath,
    holding?: string[][]
): Promise<AssemblyRead>;

enum IndexScope {
    /** Planning: every Part Studio's holes, at the assembly as it is now. */
    PLAN = "plan",
    /** The picks' circular edges alone, from the Part Studios picked in. */
    PICKS = "picks"
}

interface AssemblyRead {
    definition: OnshapeAssemblyDefinition;
    microversions: ElementMicroversions;
    /** False when the definition is from an earlier edit, served for `holding`. */
    isCurrent: boolean;
}
// Every part occurrence, through subassemblies, with the edit it's from.
function partOccurrences(
    definition: OnshapeAssemblyDefinition,
    assembly: ElementPath,
    microversions: ElementMicroversions
): PartOccurrence[];
// The cache key: what pins the Part Studio's geometry and configuration.
function toStudioSource(
    instance: OnshapeAssemblyInstance,
    assembly: ElementPath,
    microversions: ElementMicroversions
): StudioSource | undefined;
// hole-scan.fs's lambda, called with the picked entities as its queries.
function scanScript(selection: StudioSelection): string;
// The studio's holes and what each pick gave, evaluating only what isn't cached.
async function scanStudio(
    client: OnshapeApi,
    kv: KVNamespace,
    source: StudioSource,
    selection: StudioSelection
): Promise<StudioScan>;

interface IndexedHoles {
    circularEdges: AssemblyCircularEdge[];
    holes: AssemblyHole[];
    placed: PlacedScrew[];
    /** Each target that gave no circular edge, and each fastener to replace that can't be, and why. */
    unfound: PlannedHole[];
    /** The screws or rivets to replace, whose holes are among `circularEdges`. */
    replacements: Replacement[];
    /** The circular edges' keys each pick gave, by `pickKey`; none for one in `unfound`. */
    pickEdges: Record<string, string[]>;
    /** The plane of the face picked to stop at, in the assembly. */
    stopPlane?: AssemblyPlane;
    /** Why the face picked to stop at gave no plane. */
    stopFaceProblem?: string;
    firstScrew?: ExistingScrew;
    firstRivet?: Selection;
}

/** The library fasteners a run takes out and plans again: screws, with their stacks, or rivets. */
interface Replaced {
    kind: FastenerKind.SCREW | FastenerKind.RIVET;
    picks: SelectedEntity[];
}
// What a request's `replaced` picks are on: the fastener its options put in.
function replacedOf(request: {
    replaced: SelectedEntity[];
    options?: FastenerOptions;
}): Replaced;

/** A plane in the assembly: a point on it and its unit normal. */
interface AssemblyPlane {
    point: Vec3;
    normal: Vec3;
}

type ElementMicroversions = Map<string, string>;

interface PartOccurrence {
    path: string[];
    transform: number[];
    partId: string;
    documentId: string;
    elementId: string;
    isStandardContent: boolean;
    source: StudioSource;
}

interface StudioSource {
    /** A version, a document microversion, or a workspace with `elementMicroversionId`. */
    path: ElementPath;
    configuration?: string;
    elementMicroversionId?: string;
    /** What pins it: the same key is always the same geometry. */
    key: string;
}

interface StudioSelection {
    edges: string[];
    faces: string[];
    /** Planar faces to stop at, scanned for their planes. */
    planes: string[];
}

type StudioScan = z.infer<typeof scanSchema>;
```

`src/backend/features/auto-assembly/fastener-set.ts`,
`src/backend/features/auto-assembly/planner.ts`,
`src/backend/features/auto-assembly/catalog.ts` and
`src/backend/features/auto-assembly/studios.ts`

```ts
// The catalog of the set's release, else the one FRCDesignLib's last load
// stored, and each kind's studio; undefined until there are both, or when
// the catalog isn't one this reads.
async function getFastenerSet(
    db: Db,
    libraryId: LibraryId = FASTENER_LIBRARY
): Promise<FastenerSet | undefined>;
// The fastener for each hole; pure.
function planHoles(
    circularEdges: AssemblyCircularEdge[],
    holes: AssemblyHole[],
    placed: PlacedScrew[],
    options: FastenerOptions,
    catalog: Catalog,
    context?: PlanContext
): HolePlan[];
// The size a hole is made for: its threads, or the size it's a clearance or tap drill of.
function holeSize(
    hole: AssemblyHole,
    catalog: Catalog
): CatalogSize | undefined;
// The rivet size a hole is drilled for: from its diameter to a tenth over it.
function rivetHoleSize(
    hole: AssemblyHole,
    catalog: Catalog
): CatalogRivetSize | undefined;

interface PlanContext {
    /** The plane `StopCondition.FACE` stops at. */
    stopPlane?: AssemblyPlane;
}
function getLengths(
    catalog: Catalog,
    vendor: string,
    size: string,
    head: string,
    finish: string
): CatalogLength[];
// Each studio input settled onto what's made: hidden and fixed ones from the catalog.
function settleScrew(set: FastenerSet, choice: PartialSelection): ScrewChoice;
// The same for a rivet; undefined when the library loaded none.
function settleRivet(
    set: FastenerSet,
    choice: PartialSelection
): RivetChoice | undefined;
// Whether the library loaded rivets, so a run can put them in.
function hasRivets(set: FastenerSet): boolean;
// A kind's studio; throws for the rivet's where none was loaded.
function studioOf(set: FastenerSet, kind: FastenerKind): FastenerStudio;
// The screw's or rivet's head a hole asks for, where `head` doesn't suit it; undefined to leave it.
function headForHole(
    set: FastenerSet,
    head: string,
    isHoleCountersunk: boolean,
    kind?: FastenerKind.SCREW | FastenerKind.RIVET
): string | undefined;
// A part's overrides of its studio's defaults, as inserted.
function studioConfiguration(
    set: FastenerSet,
    kind: FastenerKind,
    choice: ScrewChoice | PartChoice | RivetChoice
): Selection;

interface ScrewChoice {
    vendor: string;
    size: string;
    head: string;
    finish: string;
    length: string;
    fullyThreaded: string;
}

interface PartChoice {
    vendor: string;
    size: string;
    type: string;
    finish?: string;
}

interface RivetChoice {
    vendor: string;
    size: string;
    head: string;
    material: string;
    grip: string;
}

interface AssemblyCircularEdge {
    key: string;
    occurrencePath: string[];
    edgeId: string;
    center: Vec3;
    /** Unit, out of the part: a fastener goes in against it. */
    normal: Vec3;
    radius: number;
    /** One of a face's circular edges, rather than one picked itself. */
    isFromFace?: boolean;
    /** Fastened from the far end of its holes: the head goes there, the nut here. */
    isFlipped?: boolean;
}

interface AssemblyHole {
    occurrencePath: string[];
    origin: Vec3;
    /** Unit. */
    direction: Vec3;
    radius: number;
    /** Along `direction` from `origin`. */
    start: number;
    end: number;
    closedAtStart: boolean;
    closedAtEnd: boolean;
    threaded: boolean;
    majorDiameter?: number;
    /** A Hole feature countersank it. */
    countersunk?: boolean;
    edges: { id: string; at: number }[];
}

interface PlacedScrew {
    origin: Vec3;
    axis: Vec3;
}

interface HolePlan {
    planned: PlannedHole;
    circularEdge: AssemblyCircularEdge;
    /** Where the nut seats, out the far side, and the edge it's fastened to. */
    exit?: { point: Vec3; edge: MateEdge; radius: number };
}

interface CatalogLength {
    id: string;
    name: string;
    length: number;
    /** Whether it's sold fully threaded as well as partly, so the studio asks which. */
    fullThreadChoice: boolean;
}

enum FastenerKind {
    SCREW = "screw",
    WASHER = "washer",
    NUT = "nut",
    RIVET = "rivet"
}

/** The kinds a screw's stack is made of, which every set has. */
type StackKind = Exclude<FastenerKind, FastenerKind.RIVET>;

interface MateEdge {
    occurrencePath: string[];
    edgeId: string;
}

interface FastenerSet {
    catalog: Catalog;
    /** A rivet's only once a release with rivets is loaded. */
    studios: Record<StackKind, FastenerStudio> &
        Partial<Record<FastenerKind.RIVET, FastenerStudio>>;
}

interface Catalog {
    vendors: CatalogVendor[];
    sizes: CatalogSize[];
    heads: CatalogHead[];
    screws: CatalogScrew[];
    nutTypes: { id: string; name: string }[];
    nuts: CatalogNut[];
    washers: CatalogWasher[];
    /** Empty in a release without rivets. */
    rivetSizes: CatalogRivetSize[];
    /** A dome and a countersunk head, each in every rivet size. */
    rivetHeads: CatalogHead[];
    rivets: CatalogRivet[];
}

/** Each grip range a vendor makes a size, head and material in, shortest first, in metres. */
interface CatalogRivet {
    vendor: string;
    size: string;
    head: string;
    material: string;
    grips: {
        id: string;
        name: string;
        minGrip: number;
        maxGrip: number;
        length: number;
    }[];
}

interface FastenerStudio {
    /** Its tab, loaded as an insertable, whose records name what it makes. */
    insertableId: string;
    parameters: ConfigurationParameter[];
    location: StudioLocation;
    /** What a fasten mate names its mate connector by, as the studio's load found it. */
    mateConnectorId?: string;
    /** What a fasten mate names the connector on its top by, where a screw or nut sits on a washer. */
    topMateConnectorId?: string;
}

interface CatalogVendor {
    id: string;
    name: string;
}

interface CatalogSize {
    id: string;
    name: string;
    majorDiameter: number;
    pitch: number;
    tapDrillDiameter: number;
    closeClearanceDiameter: number;
    freeClearanceDiameter: number;
}

interface CatalogHead {
    id: string;
    name: string;
    sizes: Record<
        string,
        { diameter: number; height: number; countersunk: boolean }
    >;
}

interface CatalogScrew {
    vendor: string;
    size: string;
    head: string;
    finish: string;
    lengths: CatalogLength[];
}

interface CatalogNut extends Stocked {
    vendor: string;
    size: string;
    type: string;
    acrossFlats: number;
    height: number;
}

interface CatalogWasher {
    vendor: string;
    size: string;
    type: string;
    name: string;
    innerDiameter: number;
    outerDiameter: number;
    thickness: number;
    /** The finishes it's made in, which don't change its size. */
    finishes: string[];
}

interface Stocked {
    partNumber?: string;
    url?: string;
}
```

`src/backend/features/auto-assembly/replace.ts` and
`src/backend/lib/onshape/endpoints/assemblies.ts`

```ts
// The hole edge a screw sits on: on its axis, at its head or a washer under it.
function seatEdge(
    screw: PlacedScrew,
    holes: AssemblyHole[],
    maxWasherThickness: number
): AssemblyCircularEdge | undefined;
// Its length from its configuration, or the studio's default.
function screwLength(
    set: FastenerSet,
    occurrence: PartOccurrence
): number | undefined;
// The library washers and nuts on its axis, from under its head to its tip.
function stackParts(
    screw: PartOccurrence,
    length: number,
    occurrences: PartOccurrence[],
    set: FastenerSet
): PartOccurrence[];
// Which of those is under the head, the nut, and under the nut.
function stackRoles(
    screw: PartOccurrence,
    stack: PartOccurrence[],
    set: FastenerSet
): StackRoles;
// The mates any of whose queries name a deleted instance.
function orphanedMates(
    features: OnshapeListedFeature[],
    deletedIds: string[]
): string[];
// POST .../modify, deleting instances by node id in one history entry.
function deleteAssemblyInstances(
    client: OnshapeApi,
    assemblyPath: ElementPath,
    nodeIds: string[],
    editDescription: string
): Promise<void>;
function getAssemblyFeatures(
    client: OnshapeApi,
    assemblyPath: ElementPath
): Promise<OnshapeAssemblyFeatureList>;
function deleteAssemblyFeature(
    client: OnshapeApi,
    assemblyPath: ElementPath,
    featureId: string
): Promise<void>;

interface Replacement {
    /** The hole's circular edge, as its plan is keyed. */
    key: string;
    /** The screw's and its washers' and nuts' instances, by node id. */
    instanceIds: string[];
}
```

`src/backend/features/auto-assembly/insert.ts`

```ts
// Each ready hole's parts, in two stacks, each part on the one under it.
function placements(set: FastenerSet, plans: HolePlan[]): PartPlacement[];
function insertGroups(
    set: FastenerSet,
    parts: PartPlacement[]
): { instances: object[]; transform: number[] }[];
// On a hole's edge, or a washer's top connector.
function partMate(
    part: PartPlacement,
    path: string[],
    connectorId: string,
    paths: (string[] | undefined)[],
    washerTopConnectorId: string
): object | undefined;

interface PartPlacement {
    kind: FastenerKind;
    /** The studio's overrides of its defaults. */
    configuration: Selection;
    transform: number[];
    seat: PartSeat;
    name: string;
}

type PartSeat = { edge: MateEdge } | { washer: number };
```

`src/backend/lib/onshape/objects/assembly-features.ts`, shared with insert and
fasten

```ts
function fastenMateToCircularEdge(
    name: string,
    query: object,
    edge: EdgeReference
): object;

type EdgeReference = EntityReference;

interface EntityReference {
    /** The id Onshape's selection reports, which is the entity's deterministic id. */
    deterministicId: string;
    path: string[];
}
```

`src/backend/features/auto-assembly/failures.ts`

```ts
// Why a step failed, in our words; Onshape's are for developers.
function describeStepFailure(
    error: unknown,
    action: AssemblyTaskAction,
    kind?: AssemblyRunKind
): string;
function runFailure(message: string): Error;
```

`src/frontend/features/auto-assembly/job-report.ts`,
`src/frontend/features/auto-assembly/components/last-run-callout.tsx`,
`src/frontend/features/auto-assembly/components/job-details.tsx` and
`src/frontend/features/auto-assembly/job-toasts.ts`

```ts
function runningHeadline(status: AssemblyJobStatus): string;
// "Indexing holes. You can keep working.", or whichever step is going.
function runningCallout(status: AssemblyJobStatus): string;
function jobHeadline(
    status: AssemblyJobStatus,
    outcome: AssemblyJobOutcome
): string;
function LastRunCallout(props: LastRunCalloutProps): ReactNode;
function JobDetails(props: JobDetailsProps): ReactNode;
// A toast as a run starts, which says how it finished, from anywhere in the app.
function useAssemblyJobToasts(): void;

interface LastRunCalloutProps {
    assembly: ElementPath;
}

interface JobDetailsProps {
    assembly: ElementPath;
}
```

`src/frontend/components/context-bar.tsx` holds the **Assemble FeatureScript
parts** button (`AutoAssemblyActions`), which opens
`src/frontend/features/auto-assembly/components/assemble-dialog.tsx`
(`openAssembleDialog`). The dialog reads the parts with
`useDeclaredPartsQuery` and starts a run with `useAssembleDeclaredMutation`.

`src/frontend/routes/app/auto-assembly.tsx` is the route, with a notice
outside an assembly. `src/backend/features/auto-assembly/geometry.ts` holds
vectors, Onshape's 4×4 transforms and `LINEAR_TOLERANCE`.

## Storage

- **HTTP cache** `GET /api/auto-assembly/parts?v=` — public and immutable for a
  year, by FRCDesignLib's cache version and the build.
- **D1** `releases` and `release_studios` (the `fasteners` set), and FRCDesignLib's
  insertables whose `part_set` is `fasteners` — the catalog and each kind's
  studio (its parameters and where it's released), by `studio_key`. Read,
  never written, here (see [generated-parts.md](./generated-parts.md) and
  [releases.md](./releases.md)).
- **KV** `auto-assembly-assembly:{pin}|{options}` — the assembly's
  definition, for a week (`definitions` in `assembly-read.ts`), with
  non-solids so the insert location reads it too. The pin is the
  version or microversion in the path, or for a workspace
  `{documentId}|e|{elementMicroversionId}|{elementId}`, the assembly tab's own
  microversion (`pinElement` in `src/backend/lib/onshape/pin.ts`). The options
  are those the definition was asked with.
- **KV** `auto-assembly-latest:{documentId}|w|{workspaceId}|{elementId}` —
  the `auto-assembly-assembly` id a workspace assembly was last read under,
  for a week (`latestReads`). Read by `IndexScope.PICKS` and by the insert
  location's `GET`. Adding an insert location deletes it
  (`forgetLatestRead`), so the next read has the marker.
- **KV** `auto-assembly-picks:v{n}|{key}` — what each entity picked in a Part
  Studio gave, by its id: circles for an edge or a face, a plane for a face to
  stop at, an empty list for one that gave nothing. For a month, under the
  same id as the studio's holes (`pickScans`).
- **KV** `auto-assembly-scan:v{n}|{key}` — a Part Studio's holes, by part id,
  for a month. `n` is the scan's version (`SCAN_VERSION`), bumped when what it
  answers changes. The key is what pins the Part Studio's geometry and its
  configuration (`toStudioSource`): `{documentId}|v|{versionId}|…` for a part
  from a version,
  `{documentId}|e|{elementMicroversionId}|…` for one from the assembly's own
  workspace, and `{documentId}|m|{documentMicroversionId}|…` otherwise.
- **KV** `auto-assembly-declared:v{n}|{key}` — a Part Studio's declaring
  connectors, for a month, under the same key as its holes
  (`declaredScans` in `part-scan.ts`).
- **KV** `assembly-job:{documentId}|{instanceId}|{elementId}` — the run an
  assembly last started (`AssemblyJobStatus`), for six hours: `RUNNING` with
  its workflow run id and each step's state, then how it ended, with each
  hole's plan once indexed.
- **Workflow** `AUTO_ASSEMBLY_WORKFLOW` (`AutoAssemblyWorkflow`) — one
  instance per run, given the caller's session id and the request.
- **localStorage** `autoAssembly` (version 1) — the choices as entered: the
  form's own values, the mode, each part's values and which are added. An
  earlier version's are dropped.
- **localStorage** `uiState.program` — FRC or FTC, from the navbar's program
  select (`ProgramSelect` in `src/frontend/components/app-navbar.tsx`).
- **Memory** — what's picked, only while the page is open.

## Flows

### Finding the page

The page picker lists Auto Assembly under Utilities everywhere. Standalone,
the page is a notice that it is only available inside Onshape. Inside Onshape
but outside an assembly, the notice says to open it from one. Signed out, it
is a notice with a sign-in button.

The page picker marks Auto Assembly with a dot and a **New** badge for somebody
who has an element to act on and has never opened the page
(`useIsAutoAssemblyNew`). Opening it records `Hint.OPENED_AUTO_ASSEMBLY`
against the user in KV (`useMarkHintSeen`, see [auth.md](./auth.md)), so the
dot stays gone on every computer they use.

The insert menu of one of the loaded fasteners' own parts (a studio's
`insertableId` in the `FastenerSet`), opened in an assembly, starts with a
callout saying screws, washers or nuts are also available via Auto Assembly
(`AutoAssemblyCallout`, in the style of the app's other callouts); its button
closes the menu and switches to the page.

**Edit** in Edit parts, on a library screw or rivet, switches to the page too
([edit-parts.md](./edit-parts.md)). Select by becomes Existing screws, or
Existing rivets, with that part the one to update (`updateFastener`). Nothing
is specified, so the screw, its washers and its nut, or the rivet, all follow
it.

### Picking

1. Once the app sends `applicationInit`, Onshape sends the window's whole
   selection each time it changes: in a `SELECTION` message, or, while a
   request is pending, in its answers instead (`REQUESTED_SELECTION`, and
   `REQUESTED_SELECTION_HIGHLIGHT` when one carries `selections`).
   `parseSelections` keeps its entities, and `receive` hands the focused list
   what was added and what was removed since the last. A
   highlight or a selection request changes the window's selection too, and
   Onshape reports that as an empty selection, then the new one, sometimes
   interleaved with an earlier highlight's; so the app says what it expects
   (`expectSelection`, `expectCleared`) and takes nothing until that arrives,
   or for a second at most. None of this is documented, so every message to
   and from Onshape is logged at debug level ("Sent to Onshape", "Received from
   Onshape"), and `window.sendToOnshape(message)` sends one by hand from the
   browser console, addressed to the launching element.
2. Clicking a `QueryList` focuses it (one at a time, `useOnshapeSelection`)
   and starts selecting with it, whatever it holds. A form's first list is
   `autoFocus`:
   focused on mount, and again whenever no list is, as when the focused list
   unmounts; here that's **Faces** or **Circular edges**. Once the person
   finishes selecting (below), no list is focused until one is clicked. A
   passive list (`isPassive`) listens without limiting picks until it's
   clicked (`activate`), and listens again once the person finishes. The focused list adds
   what's picked of the kind it takes, and drops what's deselected. No list
   sends Onshape a message for its bubble: the bubble falls out of step with the
   panel, since nothing clears it when the focused list changes. With no list
   focused, the selection is ignored. A list is named
   inside its box, as Onshape's query parameters are. While the background
   check works out its rows' problems, a spinner shows beside **Clear**
   (`isChecking`).
3. While focused, a list holds a `requestSelection` with its `filter`
   (`sendSelectionRequest`), which limits what the Onshape window lets be
   picked: `CIRCULAR_EDGES` (`entityTypeSpecifier: ["EDGE"]`,
   `selectionTypeSpecifier: ["GEOMETRY"]`, `geometryTypeSpecifier: ["CIRCLE"]`),
   `PLANAR_FACES` (`["FACE"]`, `["GEOMETRY"]`, `["PLANE"]`) or
   `SOLID_BODIES` (`["BODY"]` with `bodyTypeSpecifier: ["SOLID"]`). Onshape
   documents other field names, which it ignores. The request clears the
   window's selection, and Onshape shows what's picked under it, so nothing is
   sent as picks arrive. As a list is focused, as any list shows or hides
   (`bumpLayout`), and once its picks are cleared (by **Clear**, removing its
   last row, or the form), the focused list asks for the filter again, or,
   holding picks and not clicked, lights them up instead.
   Losing focus or unmounting sends
   `stopRequest`. Every stop names the request it ends by its `messageId`,
   which Onshape answers as `stoppedRequestId`.

    While a request is live (`filtering`), a bar in Mantine's `ActionBar`
    look names the list limiting picks (`SelectingBar`, `listLabel`). Its
    **Stop selecting** button unfocuses the list (`finishSelecting`), which
    stops the request. It sits in the page's flow, so the page scrolls clear
    of it and nothing beside it is covered:
    - On a page with a `PanelFooter`, it's in the footer, above its button.
    - Elsewhere it's stuck to the bottom of the panel (`SelectingActionBar`).

4. Hovering a row, in any list, lights its entity up alone
   (`requestSelectionHighlight`, which makes it what the Onshape window shows
   selected, each with its own message id). Moving between rows lights each
   alone. A highlight cancels a pending selection request in Onshape, so a
   hover pauses selecting without ending it: the action bar stays, and the
   list still takes picks. Leaving the rows lights the focused list's picks up
   (`showFocused`), and clicking the list limits picks again. Nothing lights up
   with no list focused. Removing a row lights the rest up.
5. While the window shows the app's highlight (`isHighlighted`), its
   selection messages never remove picks, and what the app highlighted since
   its last request (`highlightedKeys`) is never taken as a pick. Onshape can
   answer a fast mouse's highlights late and out of order, which would read
   as picks deselected and others picked. A click in its window that clears
   the highlight (`isHighlightCleared`) keeps the picks, takes any new one,
   and lights them all up again, until Onshape can resume a selection.
   Deselecting part of the highlight in Onshape is refused the same way
   (`isDeselectRefused`): the list keeps the pick, lights its picks up again,
   and a toast says why. It counts as a deselection only when some of the
   highlight left, nothing came, and the highlight is more than a second old,
   so Onshape's own late answers don't.

### The form

The panel first reads the fasteners the library loaded (`useFastenerSetQuery`,
`GET /api/auto-assembly/parts`). Until FRCDesignLib's Fasteners group has
loaded them it says so, centered on the page, and offers nothing to insert.

The request is pinned to FRCDesignLib's cache version (`?v=`, as
`/library-data` is), and its answer is immutable:

- A load that changes the library bumps the version, after it stores the set.
- A new version is a new url and query key (`fastenerSetQueryKey`), so it
  fetches. The last version's answer stays up meanwhile.
- The version comes from `getLibraryVersionQuery(FASTENER_LIBRARY)`, read out
  of `/versions`. A `LIBRARY` push sets it in FRCDesignLib's pages, and a
  reconnect refetches it. Elsewhere, `/versions` is asked again as the panel or
  callout opens, at most once a minute.

The panel is a `ParameterGrid` of the configuration dialog's own inputs
(`ParameterInput`), in groups (`ParameterGroup`), as an Onshape feature
dialog's are. A group is an unstyled accordion, like `AppSection`'s:

- Its title and chevron are one control across the group's width, which
  highlights on hover and folds the group. They line up with the rows' edges.
- A group driven by a checkbox has its title as the checkbox's label, so the
  title ticks it. Its chevron, at the far side, is a control of its own that
  fills the row from the checkbox. It shows while ticked.
- There's no line under a header.

The groups:

1. **Selections**, first, so the picks can decide the screw: _Select by_
   (Circular edges, the default, Faces, or Existing screws), and its query
   lists, the first focused.
2. **Fastener**: With the navbar's program on FTC, the group only says FTC
   fasteners aren't available yet, and the rest of the form is gone.
   Otherwise, _Fastener type_ (**Screw**, the default, or **Rivet**) comes
   first, shown only once the library loaded rivets (`settleRivet`).
    - A screw: the screw studio's Vendor, Size, Head and Finish. Then comes
      _Sizing_ in place of its Length: **Automatic** (the default) picks a
      length for each hole, and **Manual** shows the studio's Length, and,
      beside a length sold both ways, its Fully threaded.
    - A rivet: the rivet studio's Vendor, Size, Head and Material, then
      _Sizing_ in place of its Grip: **Automatic** picks a grip for each
      hole, and **Manual** shows the studio's Grip. The groups below are
      gone, and _Select by_ offers Existing rivets in place of Existing
      screws (`shownParameter`).
3. **Length**, only for a screw sized automatically: _Stop condition_ (**All holes**,
   the default; **Max length** with _Max length_; or **Face** with _Face to
   stop at_), then _Max thread depth_. _Face to stop at_ is a query list of one
   planar face, where a new pick takes the old one's place. It's required:
   red while empty.
4. **Add screw washer**, **Add nut** and **Add nut washer**, each a group its
   checkbox drives, whose rows are there only while ticked: the washer or nut studio's parameters but its Size, which is
   the screw's. A washer's Vendor offers those making it in that size; a nut
   has none, since one vendor makes them all. Like every studio input, a washer's Type and
   Finish show only where there's a choice, so a Generic washer, one in each
   size, shows its checkbox alone. The screw washer is gone under a countersunk
   head, and the nut washer without a nut.

Inputs follow one another, as an Onshape feature's editing logic sets one
input from another. An input set by hand is **specified** (`specified`), and
nothing sets it but the person. Opening the panel, coming back to it, and
clicking Insert each leave nothing specified (`open`, `finishRun`).

- The screw's vendor, set by hand or followed, sets each washer's and the
  nut's vendor that isn't specified, where it makes them (`withVendor`).
- Every part is in the screw's size, whatever is specified.

- The first hole picked made for a size sets the screw (`holeSize`,
  `isHoleCountersunk`). Size follows its size. Head follows its countersink
  where the head doesn't suit it (`headForHole`): a flat head in a countersink,
  the studio's default head out of one. A head that suits it stays, so a socket
  head over a plain hole stays a socket head.
- Later picks never change the screw. A hole picked for another screw than the
  one chosen gets a warning on its row and is fastened as asked (see the
  planner's last step, under `planHoles`).
- Every screw input follows the first existing screw picked (`existingScrew`).
- Each washer and the nut follow that screw too (`followParts`). One it has is
  added, configured as its own; one it doesn't have is unticked. A part's
  checkbox ticked by hand is specified, as its inputs are.
- What's picked sets only the screw inputs that aren't specified
  (`followScrew`).
- A rivet's Size follows the first hole picked made for a rivet size, unless
  it's specified (`followRivet`). Its Head follows that hole's countersink, as
  a screw's does: Countersunk in a countersink, else the studio's default
  (`headForHole` with `FastenerKind.RIVET`). Every rivet input follows the first
  existing rivet picked (`existingRivet`). Sizing is one choice, the screw's
  and the rivet's.
- Where that changes the screw's settled head or size, a toast says so
  ("Screw type updated", "Screw size updated", or both in one), each replacing
  the last (`followAndAnnounce`).

The studios' parameters are their configurations as Onshape answers them,
parsed by `parseOnshapeConfiguration`, so their options show as the Part
Studios show them. A studio shows an input only where it offers more than one
option, and leaves out one with a single option anywhere (the nut's Vendor).
What's stored is settled on every read (`settleChoices`): each studio's
selection through `normalizeSelection`, then each hidden or left-out input set
to the one value made there, from the catalog, as the feature resolves it
(`settle` in `studios.ts`); and each part into the screw's size from a vendor
making it (`settlePart`: the one chosen, else the screw's, else Generic, else
the first making it).

### Picking what to fasten

_Select by_ decides what the picks are:

- **Circular edges** — each picked circular edge is a hole to fasten; nothing
  is skipped.
- **Faces** — every circular edge of each planar face is a hole to fasten;
  _Edges to exclude_ takes the edges of holes in them to leave out.
- **Existing screws** — _Screws to update_ takes library screws already in the
  assembly, as whole solid parts (`SOLID_BODIES`), each row named "Screw {n}";
  the run decides which picks are screws.
- **Existing rivets**, on a rivet run — _Rivets to update_ takes library
  rivets the same way, each row named "Rivet {n}". Each is planned again, so
  its grip is sized to its hole as it is now.

Changing the fastener type clears the fasteners to update.

The form offers no flipping for now. The insert route and the planner still
take flipped holes (`flipped`, `flipScrews`), fastened from the far end of
their holes, but the panel sends none.

A run takes one kind: only the lists Select by shows are sent, and changing
Select by clears every pick. The button sits in a footer stuck to the bottom of
the panel (`PanelFooter`), so it's always in view, with the selecting bar
above it while a list limits picks. The button reads Replace for existing
screws or rivets and Insert otherwise. Clicking it stops selecting. It's disabled:

- with no hole or screw picked;
- once the last check marks every hole or screw picked with an error, since a
  run would fasten nothing (`isNothingToFasten`). While a check is waiting or
  going, it stays enabled; the run checks again;
- under the Face stop condition, without a face to stop at.

Manual sizing sends **All holes**, whatever the hidden stop condition says.

With no list focused, a pick in Onshape goes nowhere, which reads as
selection not working. So the panel listens for one (`onUnfocusedPick` in
`lib/selection.ts`, told what was added, the app's own highlight left out).
A pick the first list of the way of selecting takes (`firstList`: Circular
edges, Faces or Screws to update) brings a toast naming it: "To make
selections, activate the circular edges selection parameter." Its group need
not be open. Any other pick says nothing. One toast stands at a time.

`insertBody` in `routes.ts` refuses a body whose picks don't match its mode
(`isConsistentPick`: faces with edges to exclude, circular edges alone, or
screws alone), one with neither holes nor screws to update, one with a face
to stop at without the Face stop condition or the other way round
(`hasStopFace`), an edge to flip that isn't picked (`isFlipPicked`), and a
part its studio doesn't make (`isMade`) or not in the screw's size.

### Preparing — `POST /api/auto-assembly/prepare`

As the panel opens, it has the server index the assembly with nothing picked
(`usePrepareHoles`): the assembly read, and every Part Studio in it scanned.
Both are cached by what pins them, so the checks that follow read them from
KV. A check evaluates a Part Studio again only for picks in it never scanned
at that edit. Nothing waits on the answer, and it
isn't sent again for a minute (`PREPARE_STALE_MS`). It runs to the end even
if the panel closes (`finishEvenIfDisconnected`).

### Checking picks — `POST /api/auto-assembly/check`

Each list's rows are checked in the background (`usePickProblems`), 1.5 s
after the picks or options last changed (`PICK_CHECK_DELAY_MS`), so picking
edges one at a time checks once per pause. One check goes at a time: one
that settles while another is going waits for it to answer. The rows show checking from the
first change until the answer. A row that won't do what it was
picked for turns red with why under it, and one that will, but not as well as
it should, turns yellow (`QueryList`'s `problem`, from the problem's
`ProblemSeverity`). The route
indexes the picks as a run's first step does (`indexHoles`: the assembly read,
and each Part Studio holding a pick scanned), plans them with the form's
options (`planHoles`), and answers each pick's problem (`pickProblems` in
`check.ts`, keyed by `pickKey`, as the client keys its rows):

- a target that gave no circular edge: why, as a run reports it;
- a face none of whose holes is made for the screw's size, as an error. A
  face's holes of another size are left out of the rest;
- a hole that won't plan ready, as an error: its plan's reason; a face, how
  many of its holes won't, and the first reason;
- a hole that plans ready with a warning, as a warning; a face, how many of its
  holes have one, and the first, when none of its holes has an error;
- a hole with a library screw already in it, which the run leaves alone, as a
  warning, when nothing else is wrong; a face says some of its holes have one;
- a hole to skip that isn't a hole in the faces picked;
- a screw or rivet to update that isn't one, or whose hole won't plan ready;
- a face to stop at whose part is gone, or that isn't planar.

It also answers what the screw follows in the form:

- `holeSize` and `isHoleCountersunk`: the first hole picked made for a size,
  from the targets, then the screws to update (`pickedHole`).
- `existingScrew`: the first screw to update's configuration, and those of
  the washers and nut on it, each with its studio's defaults filled in
  (`firstScrew`). They're the parts a run would delete with it
  (`stackParts`). A washer facing the way the screw does is its screw washer;
  one facing back is its nut washer (`stackRoles`).
- `existingRivet`: on a rivet run, the first rivet to update's configuration,
  with its studio's defaults filled in (`firstRivet`).

Each problem has a `ProblemKind` beside its message, for analytics.

The form follows those answers, so a check's problems can be for a screw
about to change. The request carries `followed`: the screw's, or rivet's,
inputs not set by hand. Where following them would change it, as
`settleScrew` or `settleRivet` settles it, the check answers no problems and `isFollowing` (`isFollowing` in
`check.ts`). The form follows, and checks again with the screw it will run
with. So a row never shows an error the next check would clear.

A check with options that answers problems records them in the background
(`trackAssemblyCheck`): each kind and severity, on its pick keyed by the
assembly. A check that is following records nothing. See
[analytics.md](./analytics.md).

Nothing picked asks Onshape nothing. Otherwise a check lists the workspace's
tabs, and asks nothing else while the assembly hasn't changed and every pick
was scanned before (see
[Caching Onshape's answers](#caching-onshapes-answers)). FTC, or parts the
catalog doesn't make, is checked without planning. A check without options,
and with no screws to update or face to stop at, needs only the picks' own
edges. It indexes with `IndexScope.PICKS` (step 5 of the caching below). The
last check's marks stay while the next goes, and the same picks and options
are checked once. Insert and fasten's lists use
the same route without options (see [fasten.md](./fasten.md)).

### Caching Onshape's answers

Running out of Onshape calls locks the user out of that endpoint for about a
day ([ONSHAPE.md](../ONSHAPE.md#calling-the-api)), so every read on the
prepare, check, insert and run paths is served from KV while what it depends
on is unchanged:

1. **Pin.** `pinElement` names the assembly's content. A version or
   microversion path pins itself. In a workspace it lists the tabs
   (`getElements`, all types) and takes the assembly tab's own microversion,
   which moves when the assembly or a tab it depends on changes. That listing
   is the one call a check always makes, and it gives the Part Studios'
   microversions too.
2. **Assembly.** `readAssembly` reads the definition under that pin. An edit
   to a Part Studio the assembly references misses, since Onshape moves the
   assembly's microversion with it. An edit to an unrelated tab, such as a
   drawing, doesn't.
3. **Holes.** Each Part Studio's holes are cached under its own pin
   (`toStudioSource`), so an edit misses only for the studios it changed.
4. **Picks.** Each picked entity's answer is cached under the same pin, so a
   check evaluates a studio only for entities it never scanned there, and only
   those. A studio whose holes and picks are all cached isn't evaluated.
5. **Picks alone.** `IndexScope.PICKS` scans only the Part Studios picked
   in. It takes the last definition read of the assembly (`latestReads`)
   while that has every picked occurrence, however the assembly was edited
   since. An insert, a mate or a drag moves the assembly tab, but not which
   Part Studio a part is from. A pick on an occurrence it lacks reads the
   assembly afresh. So does a pick that gives no circular edge from an
   earlier read, as one on a part reconfigured since can.

A write that fails, as a second write to a key within a second does, leaves a
miss for later (`putQuietly`), not a failed request. The add-to-assembly
fasten path and a run's index step read through the same caches, so an insert
right after a check reads nothing from Onshape but the tab listing.

### Starting a run — `POST /api/auto-assembly/insert`

1. Answers 400 for FTC, 503 when no fasteners are loaded (`getFastenerSet`),
   400 for a part the loaded catalog doesn't make in the screw's size
   (`isMade`), and 409 while a run in the same assembly is still going
   (`getJobStatus`). It also answers 400 for a rivet that isn't made, a rivet
   without the Rivet type or the type without one.
2. Creates a `AutoAssemblyWorkflow` run with the caller's session id, stores
   it as `RUNNING` with every step pending, pushes, and answers that status.
   Picks are cleared on the page; the run goes on whether or not anyone stays.

### A run — `AutoAssemblyWorkflow`

Each step reports itself started (`report-{action}`), then makes its Onshape
calls, each in a Workflow step of its own. Each call is one Onshape answers at
once, so it's retried once, two seconds later (after `Retry-After` on a 429;
`ONSHAPE_STEP_RETRIES`), then fails. A read is retried when its failure is
transient (`isTransient`); a write only when Onshape refused it with 429 before
doing anything (`isRateLimited`), so a retry never inserts or mates twice. The app's own errors (`ApiError`), such as an inserted part with no mate
connector, are never retried, whatever status they carry. Each retry is logged
as a warning, and a step that fails for good is logged with Onshape's error,
recorded with why, and the steps after it are skipped.

0. Reads the loaded fasteners once (`fastener-set`), which the rest of the run
   uses even if the library reloads them meanwhile; with none, the run fails.
1. **Index holes** (`index`):
    1. Reads the assembly definition, and, when any part is from the assembly's
       own workspace, its Part Studios' microversions (one listing), from the
       cache when nothing in the document has changed (`readAssembly`).
    2. Walks each occurrence into subassemblies to its part instance, and pins
       its Part Studio (`partOccurrences`).
    3. Scans each distinct pinned Part Studio once, six at a time. Its holes
       and each pick come from the cache where scanned before. Otherwise it
       evaluates the hole scan, with the picks not yet cached (edges, faces,
       and the face to stop at) as `qTransient` queries.
       Fasteners of the catalog's own studios and standard content aren't
       scanned.
    4. Moves every part's holes, and the picked circular edges (an edge's own,
       or every circular edge of a face), into the assembly; drops the skipped
       ones. A pick that gives no circular edge is reported as a hole that
       can't be fastened, saying why (`IndexedHoles.unfound`). The face to
       stop at's plane is moved in too (`toAssemblyPlane`), or the reason it
       gave none kept (`stopFaceProblem`).
    5. Each screw to update, or rivet on a rivet run (`replacedOf`): its
       part must be a top-level instance of that studio. Its hole is the
       scanned hole edge it sits on (`seatEdge`), which joins the circular
       edges as if picked, and it no longer counts as placed there. A
       screw's stack is it and the library washers and nuts on its axis
       within its length (`stackParts`, `screwLength`); a rivet goes alone.
       A pick that isn't such a part, or one on no hole, is reported with
       why.
    6. `planHoles`, for each circular edge, with the chosen screw's size and
       head. A flipped edge (`isFlipped`) is first swapped for the edge at the
       far end of the holes it would go through, facing back (`farEnd`). Its
       plan keeps the pick's key. Holes that end blind or tapped, or with no
       edge at their far end, can't be flipped: **no fit**. Then:
        1. A library screw already on its axis, seated there: **fastened**.
        2. Every hole on the axis, nearest first. The first must start at the
           circular edge. Or, where a Hole feature countersank it in the same
           part (its attribute's `C_SINK`, `countersunk`), below it within the
           deepest flat head's countersink, whatever head is chosen: the edge is
           then the countersink's rim (`isCountersunk`). A hole below the edge
           otherwise is past a gap, and a countersink made by hand isn't one.
        3. The size the first hole is made for (`holeSize`): its threads'
           size, else the size it's a clearance of (from the major diameter to
           a little past free clearance), else the size it's a tap drill of.
           Every plan from here carries it (`madeFor`). A face's hole made for
           another size is **skipped**.
        4. The first hole must be at least the screw's major diameter across.
        5. Follow the holes (`followStack`): into a hole tapped for the size
           (threads, or a hole at its tap drill narrower than the screw), to the
           bottom of a blind hole, or out the far side, across any gap. **All
           holes** stops past the vendor's longest screw; **Max length** past
           the maximum length; **Face** takes the holes that start before where
           the axis meets the face's plane, no farther than the longest screw,
           and gives a hole whose axis meets it behind the circular edge, or
           never, no screw.
        6. Washers (`chooseWashers`): the screw washer chosen, never under a
           flat head; the nut washer only under a nut.
        7. Length (`pickScrew`), from the lengths the vendor makes the size
           and head in, in the finish chosen (`getLengths`; within the maximum
           length under **Max length**), partly threaded; preset, only the chosen
           length, fully threaded if chosen:
            - Out the far side, the shortest reaching through the stack, its
              washers and its nut, flush with the nut's far face or past it. When none does, the
              hole gets no screw, and its reason names the longest length and
              how far short it is.
            - Into threads or a blind hole, the longest reaching no farther
              than the maximum thread depth past where they start (automatic
              only), and a thread short of the bottom where the hole has one,
              that still engages a diameter of thread (or all there is, or the
              maximum thread depth). Threads with no bottom (a through-tapped
              hole) take the longest that stays inside them, else the
              shortest that comes out of them.
            - When no length fits there, the one that misses by least, with a
              warning naming its length and how it misses: too long, so it
              bottoms out; past the maximum thread depth; or too short, and how
              far it goes in. Lengths in messages are inches for FRC and
              millimetres for FTC (`formatDistance`).
        8. The nut chosen, only out the far side, with the far side's circular
           edge and its radius.
        9. A ready hole picked for another screw is fastened as asked, with a
           warning: made for another size (it's no thread, clearance or tap
           drill of the screw's, `isMadeFor`), a countersink under a head
           that isn't flat, or a flat head over no countersink.

        On a rivet run, `planRivetHole` plans each edge in place of all of that:
        1. A library screw or rivet already on its axis: **fastened**.
        2. The first hole must start at the circular edge, or below a Hole
           feature's countersink, as a screw's. The countersink's depth allows
           for the deepest countersunk rivet head too.
        3. The rivet size it's drilled for (`rivetHoleSize`): from the
           rivet's diameter to a tenth over it. Every plan from here carries
           it (`madeFor`). A face's hole made for another size is
           **skipped**.
        4. The first hole must be at least the rivet's diameter across.
        5. Follow the holes (`followRivetStack`): through the holes that
           touch, each through, stopping at a gap or past the longest grip. A
           blind hole, or one along the axis too small, is **no fit**.
        6. Grip: automatic takes the shortest whose range reaches the stack's
           thickness; manual takes the one chosen. Neither reaching it is
           **no fit**, saying how far short it is. A stack thinner than the
           grip's range is fastened with a warning, as is a hole made for
           another size, or loose for this one. So is a countersunk rivet over
           no countersink, or a dome rivet in one. A countersunk rivet seats at
           the countersink's rim, so its grip is measured from there.

    7. Stores each hole's plan with the status, and each pick with the problem
       the check would mark it with (`runPicks`, from `pickProblems`). With any
       pick's problem, the step finishes with a warning saying how many.

2. **Delete screws** (`remove`), skipped unless a screw or rivet to update
   has a ready plan; one whose hole doesn't keeps its parts. The edit is
   named "Auto Assembly: update screws", or "update rivets". Deletes every replaced
   stack's instances in one `modify` call (`remove-instances`), then each mate
   still naming one of them (`orphaned-mates`, `remove-mate-{n}`). The
   screws' new parts are inserted and fastened as any hole's.
3. **Insert parts** (`insert`): places each ready hole's parts (`placements`)
   in two stacks — the screw washer on the circular edge and the screw on it;
   the nut washer on the far side's edge and the nut on it, turned over; or a
   rivet alone on the circular edge, its head out (a countersunk head's top
   on the rim) — and
   inserts them all in one `transformedinstances` call, from each studio's
   released version, with its configuration. Skipped when no hole is ready.
   Each part is named as its studio's records name its configuration
   (`namePlacements`, `part-names`), which its mate takes. Before inserting,
   the run groups the parts by the hole they go in (`RunScrew`, each part with
   its `RunPartRole`), and records each part's occurrence path as Onshape
   answers it, then, once fastening ends, whether it was mated.
4. **Fasten parts**:
    1. Takes each studio's mate connector id from its placement
       (`FastenerStudio.mateConnectorId`, the insertable's fasten info), and
       the washer's top connector (`topMateConnectorId`, from the release record).
       With one missing, the step fails.
    2. Adds one fasten mate per part, one at a time (`mate-{n}`). A washer,
       or a screw or nut on no washer, is fastened to an implicit connector at
       the center of its hole's edge (`fastenMateToCircularEdge`, as insert and
       fasten mates). A screw or nut on a washer is fastened to the washer's
       top connector, connector to connector. The top connector points out of
       the washer's top face, as an edge's implicit connector does, so the
       part sits the same way up on either.
    3. With fewer parts fastened than inserted, the step finishes with a
       warning saying how many sit unmated.
5. **Record inserts** (`record-inserts`), once fastening has ended however it
   ended: each part inserted is recorded as an insert from its studio's
   library (`recordRunInserts`); see [analytics.md](./analytics.md). A
   failure to record is logged and nothing else.
6. **Finish** (`finish-job`): stores `COMPLETE` or `FAILED`, with how many parts
   were inserted and fastened and screws updated, and when.
7. **Record the run** (`record-run`), however it ended: `summarizeRun` reads
   the request and the finished status, and `trackAssemblyRun` records it.
   The summary holds:
    - how the holes were picked, faces split by whether edges were excluded;
    - how screws were sized, by stop condition or manual, with the max
      thread depth and max length in inches where they apply;
    - what was flipped: circular edges, the screws to update, or nothing;
    - how the run ended. One that completed with nothing inserted and no
      step failed had nothing to fasten: every pick had an error;
    - whether it put in screws or rivets;
    - each planned hole by what became of it. A ready hole counts by its
      end (through, tapped or blind), or as riveted, only once its screw or
      rivet went in;
    - each screw inserted, by the vendor of every part that went in with it.
      A rivet makes no stack.

    A failure to record is logged and nothing else. See
    [analytics.md](./analytics.md).

### Choosing FeatureScript parts — `POST /api/auto-assembly/declared/check`

On Auto Assembly's page in an assembly, the context bar under the header shows
**Assemble FeatureScript parts**, in the library's context bar's row
(`BarRow`). It's disabled while a run goes. Clicking it opens a dialog
(`AssembleDialog`).

The dialog asks the check route for the parts, afresh each time it opens
(`useDeclaredPartsQuery`). The route finds them as a run's first step does
(`indexDeclared`, below) and answers each part's plan, writing nothing. Then
the dialog shows one of:

- "Finding parts...", while it asks;
- a notice that the assembly has no FeatureScript parts, when it has none;
- each part, by its declaration's name, with a checkbox to place it.

A part that's ready starts ticked. One already placed, or that can't be
placed, is unticked and disabled, with why under it. A ready part whose hole
has a far side also has **Flip**: placed on the far side, facing the other
way. That's for a plate mirrored in the assembly, whose bearings an assembly
mirror doesn't turn. Hovering a part lights up the part it goes on.

**Assemble {n} parts** starts a run with the ticked parts and those flipped,
and closes the dialog.

### Placing FeatureScript parts — `POST /api/auto-assembly/declared`

The route takes the parts to place and those to flip, by key. It answers 409
while a run in the same assembly is still going. It needs no fasteners
loaded. It creates an `AutoAssemblyWorkflow` run of kind
`AssemblyRunKind.DECLARED_PARTS`, stores it as `RUNNING`, and answers that
status.

The run takes the same steps a fastener run does, but **Delete screws**, which
it skips:

1. **Find parts** (`index`, `indexDeclared`):
    1. Reads the assembly as a fastener run does (`readAssembly`), and walks
       it to its part occurrences.
    2. Scans each distinct pinned Part Studio once, six at a time, but
       standard content (`scanDeclaredParts`). The scan evaluates
       `part-scan.fs`, which answers each mate connector carrying robot-code's
       `frcAutoAssembly` attribute on a part. A connector on an Auto Assembly
       body is left out. Each connector's id is the id of the operation that
       made it, joined with `.`, as a fasten mate names it. Each connector's
       far side is the host's circular edge on its axis farthest behind it:
       the other rim of its hole.
    3. Moves each connector into the assembly with its part
       (`assemblyConnectors`). A Part Studio inserted twice gives each
       instance its own.
    4. Looks each declaration's document and tab up among the loaded
       insertables (`findProducts`). Of a tab loaded more than once, the
       latest load is taken, at its version.
    5. Plans each connector chosen (`planDeclared`). It is **unplaceable**,
       with why, when:
        - the library has no such part, or it isn't a Part Studio;
        - its load found no mate connector;
        - it doesn't offer the declared configuration;
        - it's a screw whose declared nut the library doesn't have, or offer.

        It is **placed** when a part of the same tab has its origin on the
        connector, or on its far side. A part chosen to flip is flipped when it
        has a far side; a screw never is. Past 200 parts, the rest are
        unplaceable until a run again.

    6. With any screw ready, plans each as a picked hole is (`planScrews`),
       with the loaded fasteners (`getFastenerSet`) and every Part Studio's
       holes (`indexHoles`, read from the caches the prepare fills):
        - from its connector, Z out of its holes, into the holes behind it;
        - through a hole as deep as its `seatHeight` first, as wide as its
          `seatHoleDiameter`: a COTS hat placed in the same run, which no
          scan has;
        - at its declared length, or with none, the length its holes need;
        - with its declared nut where it comes out the far side, in its size:
          from the nut's vendor where it makes it, else the screw's, else
          one that does;
        - into threads, with none.

        A screw whose holes don't fit is unplaceable, with the planner's
        reason; one with a library screw already in its hole is placed. A
        warning is kept on the part. Without fasteners loaded, every screw is
        unplaceable.

    7. Names each screw and nut as its studio's records name its
       configuration (`nameParts`).
    8. Stores each part with its plan (`declared`). With any unplaceable, the
       step finishes with a warning saying how many.

2. **Insert parts** (`insert`): every ready part, each screw's nut after it,
   in one `transformedinstances` call (`declaredInserts`), from its product's
   version, with the declared configuration or a screw's planned one. Each
   part's origin and axes land on its connector's; a flipped part's land on
   its far side, Z turned back into the hole; a nut on its holes' far side,
   facing back.
3. **Fasten parts**: one fasten mate per part, one at a time (`mate-{n}`),
   from the part's mate connector (its load's fasten info) to its host
   connector (`declaredMate`). A flipped part is fastened to the implicit
   connector at the center of its hole's far rim, which points out of the far
   face; a nut to its holes' far edge's, as a fastener run's nut is.
4. **Record inserts**: each part inserted is a use of its product, with
   `UseSource.FEATURESCRIPT_PARTS`.
5. **Finish**, as a fastener run does.

### Reporting

`reportJob` stores the status and pushes `ASSEMBLY_JOB` with the assembly's
key, tagged with its workspace. A page on that assembly refetches
`GET /api/auto-assembly/job`, and does on reconnecting too. A stored `RUNNING`
is checked against its workflow run. KV, read at the edge, can lag what the run
wrote, so a run that finished answers with the status it returns
(`finish-job`'s). One that errored or was terminated without reporting reads
failed, at the running step, and the rest skipped.

The page shows the run in a callout above the options — its step while it
goes, saying the person can keep working, then how it went — with a Details modal
(`JobDetails`). A declared-parts run lists **Find parts**, then each part
under **FeatureScript parts**, by its declaration's name: inserted and
fastened, already placed, or why it can't be. Hovering one lights up the
part, or the part it goes on. A fastener run lists **Index holes**, with its
warning in yellow under it, then each screw ("Screw {n}") with its own steps: **Delete screw** for a screw
it updates, then **Insert screw**, **Add screw washer**, **Add nut** and **Add
nut washer**, as the screw has them. A part's step follows the run's insert and
fasten steps, and finishes with a warning when the part sits unmated. A step
that failed, or the run stopping, puts its reason in a notice at the top, with
"Try again" and a button to send a report. Then come the run's picks
under the lists they were made in, each named as its list names it, with a
check, warning or error and its problem under it. Hovering a pick, or a step
whose part is in the assembly, lights it up in Onshape (a part as its whole
occurrence), and leaving them puts back the focused list's picks. The headline
counts parts inserted, or, for a run that updated screws, the screws ("Updated
3 screws"). A run with a hole's warning reads as partly done
(`assemblyJobOutcome`). `useAssemblyJobToasts`, in the app shell, shows a toast as
a run starts ("Inserting parts..."), which becomes how it finished, from
any tab of the app. A step's failure shows in our words; Onshape's own message
is logged to the console.

## User-facing strings

In [strings/auto-assembly.md](../strings/auto-assembly.md).

## Invariants

- A replaced screw's parts are deleted only once its hole has a ready plan,
  and before anything is inserted; a run deletes only top-level instances of
  the fastener studios, on a picked screw's axis within its length, and the
  mates naming them.
- The catalog and studios are the last release's, placed in FRCDesignLib; nothing here edits them, and a run reads
  them once, at its start.
- Only standard fasteners are inserted: a length, nut or washer the catalog says
  its vendor makes.
- A hole's parts are two stacks, each held together by its own mates: a washer
  is fastened to its stack's hole edge, the screw or nut on it to the washer's
  top connector, and without a washer the screw or nut to the hole edge. No mate
  has an offset, and any washer fits. The studios have no Washer input.
- Every ready hole gets its own parts and mates, a hole with a warning
  included; a hole with an error gets none.
- A pick's problem in a run is the one the check marks it with: both come from
  `pickProblems`.
- A check answers no problem while the form is about to follow the picks to
  another screw (`isFollowing`), and records none.
- The form's studio parameters are the studios' own configurations, parsed as
  any configuration is, and a part is inserted with its selection's overrides
  (`studioConfiguration`, through `partStudioInsertOverrides`, never empty,
  which Onshape won't insert a Part Studio from): the client and the Part
  Studio can't disagree on what's offered.
- Every part is in the screw's size.
- A rivet goes in alone: no washer, nut or stop condition goes with it. A
  rivet run updates existing rivets, never screws, and a screw run never
  rivets.
- Every set has a screw, washer and nut studio; the rivet's is there only
  once a release with rivets is loaded, and the form offers rivets only then.
- A scan is keyed by something that never changes, so a cached scan is never
  stale and nothing invalidates it.
- An assembly read for planning is keyed by the assembly tab's own
  microversion, which moves with every tab it depends on, so an edit to a tab
  it references misses too.
- A picks-only index (`IndexScope.PICKS`) may use an earlier edit's
  definition, but only one with every picked occurrence, from which every
  pick gives a circular edge. Anything else reads the assembly afresh.
- A page sends one pick check at a time.
- Between edits to the assembly, checking the same picks again asks Onshape
  only for the workspace's tabs.
- Fasteners are only ever inserted into an assembly in a workspace.
- A declared part is inserted only from a tab the library loaded, at the
  version it loaded last, and only fastened to the connector that declared
  it. Nothing a run does edits a Part Studio.
- A declared part already on its connector, on either side of its hole, is
  never inserted again, so running it twice places nothing the second time.
- A run places only the parts the dialog left ticked, and flips only those
  whose hole has a far side.
- A declared screw is planned by the same planner as a picked hole, so it gets
  only lengths and nuts the catalog says its vendor makes, and none where its
  holes don't fit.
- The plan inserted is the run's own, made in its index step; the client never
  sends one.
- One run at a time in an assembly.
- A write is retried only after a 429, so no part is inserted or mated twice.
- Picks reach only the focused list; a list never holds the same entity twice.
- Onshape decides who may insert: the routes need a session, and every call a
  run makes is under the caller's own session.

## Failure and recovery

| Failure                              | Result                                                                | Recovery                                                 |
| ------------------------------------ | --------------------------------------------------------------------- | -------------------------------------------------------- |
| No fasteners are loaded              | The panel says so; insert answers 503                                 | Release them with `fs release`, load the Fasteners group |
| The hole scan fails in a Part Studio | Index fails, naming Onshape's notice; the rest is skipped             | Fix the Part Studio, or skip what's in it                |
| The part scan fails in a Part Studio | Find parts fails, naming Onshape's notice; the rest is skipped        | Fix the Part Studio                                      |
| A declared part isn't in the library | That part is unplaceable, with why; the rest are placed               | Load its group, or release its part set                  |
| No hole, or nothing fits             | That hole's plan is **no fit**, with why                              | Change the options or the hole                           |
| The insert fails                     | Nothing is inserted; fastening is skipped                             | Run it again                                             |
| A mate fails partway                 | The parts so far stay, some unmated                                   | Mate the rest by hand, or undo and run again             |
| Removing replaced parts fails        | Nothing is inserted; any parts and mates already deleted stay deleted | Undo in Onshape, or run again picking the holes' edges   |
| Onshape rate-limits briefly          | The step waits its `Retry-After`, retries, then fails as above        | Run it again                                             |
| Onshape locks the user out           | The step fails at once, saying how long the wait is                   | Run it again after the wait                              |
| A check or prepare answers 429       | The panel stops checking until the wait is over, and says how long    | Wait; the panel resumes on its own                       |
| The run dies without reporting       | The job reads failed once the run has errored or been terminated      | Run it again                                             |

## Decisions

- **A rivet is sized by grip, through touching holes only.** A rivet clamps
  what's between its head and its set tail, so the grip has to span the
  stack. A gap would leave the far parts loose, so the stack stops at one,
  where a screw's goes on across it.
- **Rivets share the screws' form.** A run is one fastener type, chosen at
  the top of the Fastener group, so picking and Sizing work as they do for
  screws. Existing rivets are updated as existing screws are, planned again
  in their holes, so a rivet whose stack changed gets a grip that fits.

- **The program is the app's, not the form's.** The navbar's FRC/FTC select
  already decides which libraries someone sees. Auto Assembly follows it, so
  a team picks its program once.
- **FeatureScript parts go on their host connectors, with nothing picked.**
  A feature puts a connector carrying its part's declaration on the part it
  cut, so the part goes there with no mates to make. Auto Assembly bodies, the
  simple stand-ins a feature can also draw, are left where they are.
  Swapping one for its part, keeping its mates, is for later
  (robot-code's Auto Assembly design doc).
- **Declared screws go through the hole planner.** A FeatureScript knows
  where a screw seats, but not what's behind it in the assembly. The planner
  does, so "automatic length", a nut out the far side, and none into threads
  come from it as they do for a picked hole. A part placed in the same run, a
  COTS hat, is a stand-in hole of the thickness the hats part set gives.
- **Flipping fastens to the hole's far rim.** A flipped part needs a seat on
  the host's other face, which no FeatureScript declares. The rim's implicit
  connector is one, and fastening to it is what places a fastener's nut, so a
  flip needs nothing from robot-code.
- **A declaration names a tab, not a version.** The run inserts from the
  version the library loaded last, so a library fix reaches every declaration
  without a FeatureScript release.

- **The fastener set is cached by FRCDesignLib's cache version.** It changes
  only when a load changes the library, which bumps that version. So an
  answer is cached forever, and a load reaches the panel as the library's own
  data does, with nothing to invalidate.

- **Stack depth is limited by one stop condition.** All holes, Max length and
  Face each say how far a screw may reach; a gap between parts never stops
  one, since a spacer or an air gap is still fastened through.
- **A screw out the far side reaches flush with its nut.** That engages every
  thread of the nut, a nylock's insert included, so threads past it only add
  length; a 1/4 in. plate with a #10-32 nylock takes a 1/2 in. screw.
- **A click after a highlight keeps the picks.** Onshape can't resume a
  selection, and clicking its window after a highlight deselects everything
  highlighted, which would empty the focused list. Taking a change that
  removes more than one entity at once as that click is a stopgap until
  Onshape offers a way to resume one.
- **A washer's top is a mate connector.** The washer's feature makes one on
  its top face, which the release record names. A screw or nut fastens to it
  directly, so nothing has to find the washer's top edge by scanning its Part
  Studio, which broke mates and cost an Onshape call per configuration.
- **A hole with a screw already is a warning, not an error.** The run leaves
  it alone and fastens the rest of the face, so there's nothing to fix.
- **Picks are checked as they're made, in Onshape.** Whether an edge is a
  hole, and what would fit it, takes the scan and the planner, under the
  caller's session. A check reads through the caches, so it costs one listing
  of the workspace's tabs plus one evaluation per studio with a new pick. Waiting
  1.5 s for the picks to settle, and checking the same picks once, keeps checks
  to about one per pause; the run checks again regardless.
- **Running out of Onshape calls is our bug.** Onshape limits each user per
  endpoint, and running out locks them out of it for about a day. So every
  read is cached by what pins it, and a 429 stops the feature that got it from
  calling until its `Retry-After`, rather than retrying into the lockout.
- **A workspace assembly is pinned by its own tab's microversion.** Onshape
  moves it when a tab it depends on changes ([ONSHAPE.md](../ONSHAPE.md)), so
  it covers the Part Studios it references, and an edit elsewhere in the
  document keeps the cache. The document's current microversion would also be
  safe, but every edit to any tab moves it. The tab listing that gives the
  pin is a documents call, which counts apart from the scarce assembly reads,
  and it gives the studios' microversions in the same call.
- **A screw that misses its hole is inserted, with a warning.** Into threads
  or a blind hole, a screw a little too long or too short still holds, and the
  person running it is the one to judge whether it's good enough; so the
  closest length goes in, and the warning names it and how it misses. Out the
  far side, a screw that can't reach through its nut holds nothing, so a hole
  with none long enough gets no parts, and its error names the longest length.
  A preset length is checked the same way.
- **Replacing is deleting and inserting.** Onshape's API can neither replace
  an instance nor change its configuration, so a replaced screw's stack is
  deleted and its hole fastened as if picked. Anything else that referenced
  the old parts, such as a mate someone added, goes with them.
- **Named for what it does, not for fasteners.** Auto Assembly is the one place
  the app puts parts into an assembly by itself, so other hardware (spacers,
  shafts, bearings) and parts a FeatureScript declares join it, rather than
  each becoming a tool of its own. What is fastener-specific keeps the
  fastener name (`FastenerSet`, `FastenerKind`, the catalog and planner); a
  run, its tasks and its status are `AssemblyJob*` and `AssemblyTask*`.
- **The fasteners come from their release.** `featurescripts/` holds the
  FeatureScript, and `fs release` posts its record, catalog and studios
  together, so what Auto Assembly offers is the last release, and a release
  reaches it without a deploy.
- **The hole scan lives in the app.** The app evaluates it and parses its
  answer, so the FeatureScript sits beside its parser (`hole-scan.fs`, imported
  as text), and a change to either is one commit, reviewed and deployed
  together.
- **A scan's file is the lambda Onshape evaluates.** Each `.fs` file holds the
  `function(context is Context, queries)` the endpoint takes, as it is sent,
  with no header or imports. `fs check` and `fs format` cover it, with std's
  common.fs in scope (`scripts` in `fs.toml`).
- **Immutable keys, no webhooks.** A version, a document microversion and a
  tab's microversion each name geometry that can't change, so a scan keyed by
  one is cached for good, and the assembly's own reading says which key is
  current. A Part Studio deriving from another tab of its workspace keeps its
  tab's microversion when only that other tab changes; this is untried in
  Onshape.
- **The panel follows the window's selection.** Onshape reports the whole
  selection each time it changes once the app has sent `applicationInit`, so a
  focused list takes what was added and drops what was deselected, and ignores
  what its own highlights and requests made the window select. A focused list
  also holds a `requestSelection`, which only limits what the Onshape window
  lets be picked, in the form Onshape answers to (array specifiers per level)
  rather than the one it documents. A highlight replaces what the window shows
  selected and cancels any pending request, and a request clears what the
  window shows, so the two can't be up together: leaving a hovered row lights
  the focused list's picks up, and clicking the list limits picks again. Tried
  and dropped: a highlight carrying the filter, in Onshape's documented fields
  for a selection, which doesn't limit picks; and stopping the highlight then
  sending the request again under its own id, which a highlight has already
  cancelled. A list still refuses kinds it doesn't take.
- **Washers are mated to, not offset for.** Mate offsets aren't in Onshape's
  API reference. Fastening a screw or nut to the washer under it puts it at the
  washer's thickness whichever washer was chosen, where moving the mate
  connector by a seat washer would fit only that one.
- **A run, not a request, and no preview.** Indexing a large assembly and
  mating each part takes many Onshape calls, longer than anyone should wait on
  a panel; a workflow keeps going when the panel closes, and its stored status
  says what each hole got. Its plan is the preview.
- **The form is the configuration dialog's.** Its studio parameters are the
  Part Studios' configurations as Onshape answers them, rendered and settled by
  the code the insert menu uses, so a vendor's options show as they do in
  Onshape and nothing restates the lookup table. Auto Assembly's own
  parameters are `ConfigurationParameter`s too, but without conditions: the
  form decides what shows, so a hidden choice keeps its value.
- **Each part has its own vendor.** Not every vendor sells washers or nuts, and
  someone using one vendor's screws may buy another's washers. A part's Vendor
  is asked under any screw, a Generic one included.
- **A hidden input is resolved from the catalog.** Onshape keeps a hidden input
  at whatever it last held, and `normalizeSelection` sets it to its default,
  which the vendor may not make; the feature takes the one value made there, and
  so does `settle`. Inserts send only the inputs shown, or at the defaults the
  first (`partStudioInsertOverrides`).
- **No Replicate.** Onshape accepts a Replicate added through the API (200,
  `featureStatus` OK, listed by the features endpoint) but makes no copies,
  and the assembly shows nothing for it, so every hole is inserted and
  fastened alike, as insert and fasten does for each edge.
- **No fallbacks.** Onshape refusing a write fails its step with Onshape's
  message rather than being worked around.
- **An automatic screw is partly threaded.** The screw studio asks Fully
  threaded only of a length, so automatic sizing has nothing to ask it of; its
  finish, chosen before the length, it keeps.
- **Sizing is its own input.** Automatic and Manual are a choice of their own
  beside the screw's Length, so switching back is in sight whatever length is
  chosen.
- **One size per run, set from the first hole.** A clearance hole fits more
  than one size, and a hole at 0.201" is both #10's clearance and 1/4-20's tap
  drill, so a per-hole size can guess wrong. Size and head follow the first
  hole picked unless specified, the way Onshape's editing logic fills one
  input from another. The person sees the guess and can change it.
- **Specified inputs, as Onshape's.** An input set by hand isn't overwritten
  by another's editing logic, as in an Onshape feature dialog. Clicking Insert
  or reopening the panel starts afresh, so a size chosen for one run doesn't
  stop the next first hole from setting it.
- **A countersink is the Hole feature's.** A hole's countersink is read from
  the attribute its Hole feature puts on the hole's faces, not from where the
  hole starts: a plate past a gap starts below the edge too. Countersinks are
  almost always made with the Hole feature, so one made by hand is no
  countersink here.
- **Holes are scanned as the panel opens.** The first check otherwise waits on
  every Part Studio's scan. Scanning them up front costs one Onshape call per
  Part Studio not yet cached, which the first check would have spent anyway,
  and a reading of the assembly.
- **A later pick warns rather than steers.** A second hole of another size, or
  countersunk differently, picked by accident must not change the screw under
  the first. Picked on purpose, it must still be fastened. So only the first
  hole sets the screw, and a hole that doesn't match it is fastened with a
  warning on its row.
- **Preselection reads the assembly as last read.** Every insert, mate and
  drag moves the assembly tab, so pinning cost a definition read, the scarcest
  count, after every insert. Fastening to a pick needs only which Part Studio
  its part is from, and its mate names the edge, not where it sits. A part
  reconfigured or replaced since can answer from its old Part Studio until a
  pick on it fails to resolve; at worst its mate fails in Onshape.
- **A check holds back what the follow will change.** The first check after
  a pick plans with the screw the form had, and the form only then follows
  the hole's size and countersink. Its errors would show until the next
  check, and count as validation errors no one could have avoided. The
  client says which inputs follow, and the server settles the follow as the
  form does, so the two agree on when to hold back.
- **Checks go one at a time.** A check can take seconds, and overlapping ones
  each evaluate what the other is evaluating. One lockout began with four
  checks running at once.
- **Every scan is sent the picked ids, not a `queries` body.** The lambda is
  wrapped to build its queries from `qTransient`, whose form std documents.

_Last reviewed: 2026-10-22_
