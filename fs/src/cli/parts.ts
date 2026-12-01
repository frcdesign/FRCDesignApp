/**
 * Part sets (`[parts]` in fs.toml): Part Studios built from a definition's configured studios, like FRCDesign's
 * fasteners, whose FeatureScript only they use. Their FeatureScript is in the backend document like any other, but
 * it's built and released with its Part Studios:
 *
 * - `fs build SET` builds each Part Studio in the backend workspace (or with `--to`, another backend), named
 *   `<tab> (TEST)`, from the FeatureScript as pushed, to try a change. Nothing else is written.
 * - `fs release SET` versions the backend document, points the set's frontend document at that version, builds each
 *   Part Studio there (in the tab it was built in before, found by its key) and writes the set's manifest beside them
 *   (`<set>.parts.json`), records where they are beside their definition (`<definition>.studios.json`), and writes the
 *   definition's exports again. That's a soft release; a hard one (`--hard`) also versions the frontend. With `--to`,
 *   it does the same to a library document, a test release, and versions it, but numbers and records nothing.
 *
 * See docs/featurescripts/parts.md.
 */

import * as fs from "node:fs";
import { type Document, type PartSet, Role } from "./config.ts";
import {
    type Built,
    ConfiguredStudio,
    ConfigureError,
    configuredStudios,
    defines,
    type Diagnosis,
    LOCATIONS_SUFFIX,
    locationsPath,
    readLocations
} from "./configured-studios.ts";
import { writeLocations } from "./configured-studios-node.ts";
import { type Definition, loadDefinition } from "./definitions.ts";
import {
    checkReleaseDocument,
    findOrCreateFrontendStudio,
    type Log,
    testVersionName,
    versionBackend
} from "./release.ts";
import type { Remote, RemoteStudio } from "./remote.ts";
import { renderSource, renderSourceTab } from "./render-source.ts";
import { latestRelease, nextVersion, ReleasedVersion, type VersionType } from "./versions.ts";
import { Status, type Studio, UsageError, type Workspace } from "./workspace.ts";
import type { InstancePath } from "../onshape-api/paths.ts";
import { nodeFiles } from "../util/node-files.ts";
import { basename, comparePaths, dirname, join } from "../util/path.ts";
import { dumpJson, parseJson } from "../util/py-json.ts";
import { removeSuffix } from "../util/text.ts";

export { defines, LOCATIONS_SUFFIX, writeLocations };

const print: Log = (message) => console.log(message);

/** What a test Part Studio's tab is called after its studio's, e.g. `Screw (TEST)`. */
export const TEST_SUFFIX = " (TEST)";

/** Loads a definition, again whenever it or the locations it reads change, as `runpy` reran it each time. */
async function run(path: string): Promise<Definition> {
    const version = [path, locationsPath(path)].map((each) => nodeFiles.stat(each)?.key ?? "").join("|");
    return loadDefinition(path, version);
}

function exportsOf(definition: Definition): Record<string, string> {
    const exported = definition.EXPORTS;
    if (exported instanceof Map) return Object.fromEntries(exported) as Record<string, string>;
    return (exported ?? {}) as Record<string, string>;
}

/**
 * The definitions in a part set's folder which configure Part Studios, each with its studios, checked offline against
 * the configuration rules before anything is sent to Onshape.
 */
export async function partSetDefinitions(
    workspace: Workspace,
    partSet: PartSet
): Promise<[string, ConfiguredStudio[]][]> {
    const folder = join(workspace.config.codeDir, partSet.folder);
    const paths = partSet.definition
        ? [join(folder, partSet.definition)]
        : nodeFiles.walk(folder, ".ts").sort(comparePaths);
    const found: [string, ConfiguredStudio[]][] = [];
    for (const path of paths) {
        const studios = configuredStudios(await run(path));
        if (studios.length) found.push([path, studios]);
    }
    if (!found.length) {
        throw new UsageError(`Nothing in ${partSet.folder}/ configures a Part Studio (a definition's STUDIOS).`);
    }
    const problems = found.flatMap(([, studios]) => studios.flatMap((studio) => studio.problems()));
    if (problems.length) {
        throw new UsageError(
            "The configurations break their rules (see docs/featurescripts/fs-cli.md's \"Configured Part Studios\"):\n  " +
                problems.join("\n  ")
        );
    }
    return found;
}

/** The FeatureScript in a part set's folder defining every feature its studios use, read from the repo. */
export async function partSetScript(workspace: Workspace, partSet: PartSet): Promise<string> {
    const definitions = await partSetDefinitions(workspace, partSet);
    const features = [...new Set(definitions.flatMap(([, studios]) => studios.map((studio) => studio.feature)))].sort();
    const folder = join(workspace.config.codeDir, partSet.folder);
    const found = nodeFiles
        .walk(folder, ".fs")
        .sort(comparePaths)
        .filter((path) => features.every((feature) => defines(nodeFiles.readText(path), feature)));
    if (found.length !== 1) {
        throw new UsageError(
            `Expected one FeatureScript in ${partSet.folder}/ defining ${features.join(", ")}; found ${found.length}.`
        );
    }
    return found[0]!;
}

/**
 * The part set's Feature Studio defining every studio's feature, which they're built from. Every studio in the set's
 * folder must be pushed and in sync, its tables included.
 */
export async function featureStudio(
    workspace: Workspace,
    partSet: PartSet,
    studios: readonly ConfiguredStudio[]
): Promise<Studio> {
    const scanned = await workspace.scan(await workspace.resolveTargets([join(workspace.config.codeDir, partSet.folder)]));
    const unsynced = scanned.filter((studio) => !studio.remote || studio.status !== Status.IN_SYNC).map((studio) => studio.path);
    if (unsynced.length) {
        throw new UsageError(
            `${unsynced.join(", ")} isn't in sync with the backend document; run \`fs push\` (or \`fs status\`) first.`
        );
    }
    // Onshape has refused to configure a feature from a Feature Studio whose import versions it changed since the
    // last sync ("Feature not found", observed), until they were written locally and the studio recorded again
    for (const updated of await workspace.applyImportUpdates(scanned)) {
        console.log(`Updated import versions in ${updated.path} to match Onshape`);
    }
    const candidates = scanned.filter(
        (studio) =>
            studio.localCode !== null &&
            studio.localCode !== undefined &&
            studios.every((each) => defines(studio.localCode!, each.feature))
    );
    const features = [...new Set(studios.map((each) => each.feature))].sort().join(", ");
    if (candidates.length !== 1) {
        throw new UsageError(
            `Expected one FeatureScript in ${partSet.folder}/ defining ${features}; found ${candidates.length}.`
        );
    }
    return candidates[0]!;
}

/**
 * Builds each studio in a workspace from a Feature Studio there: in the tab `known` names for its key, if any (see
 * `knownTabs`). A feature that fails to regenerate in its default configuration stops the build.
 */
export async function buildStudios(
    remote: Remote,
    instance: InstancePath,
    studios: readonly ConfiguredStudio[],
    feature: RemoteStudio,
    log: Log = print,
    known?: Readonly<Record<string, string>>,
    byName = true
): Promise<Record<string, Built>> {
    const built: Record<string, Built> = {};
    for (const studio of studios) {
        log(`Building ${studio.tabName}...`);
        let result: Built;
        try {
            result = await remote.buildStudio(
                instance,
                studio,
                feature.elementId,
                feature.microversionId,
                known?.[studio.name],
                byName
            );
        } catch (error) {
            if (error instanceof ConfigureError) throw new UsageError(error.message);
            throw error;
        }
        if (result.tabName !== studio.tabName) {
            log(
                `${studio.tabName} is built in the tab named ${result.tabName}: FRCDesignApp shows ` +
                    `${studio.tabName}, from the manifest. Rename the tab in Onshape to match.`
            );
        }
        if (result.status === "ERROR") {
            throw new UsageError(
                `${studio.tabName}'s ${studio.feature} fails to regenerate in its default configuration; ` +
                    "its Part Studio says why."
            );
        }
        built[studio.name] = result;
    }
    return built;
}

/** Writes a definition's EXPORTS again, now that its studios' locations changed; answers those that changed. */
export async function writeExports(path: string): Promise<string[]> {
    const definition = await run(path);
    const changed: string[] = [];
    for (const [name, text] of Object.entries(exportsOf(definition))) {
        const exported = join(dirname(path), name);
        if (!nodeFiles.stat(exported)?.isFile || nodeFiles.readText(exported) !== text) {
            fs.writeFileSync(exported, text);
            changed.push(exported);
        }
    }
    return changed;
}

// Trying a change

/** The studios as their test Part Studios, named `<tab> (TEST)`. */
export function testStudios(studios: readonly ConfiguredStudio[]): ConfiguredStudio[] {
    return studios.map((studio) => studio.replace({ tab: studio.tabName + TEST_SUFFIX }));
}

/**
 * Builds a part set's test Part Studios from its FeatureScript as pushed: in the backend document, or with `remote`,
 * `instance`, and `feature`, in another backend, from its copy of the FeatureScript there.
 */
export async function runBuild(
    workspace: Workspace,
    partSet: PartSet,
    remote?: Remote,
    instance?: InstancePath,
    feature?: RemoteStudio,
    log: Log = print
): Promise<[ConfiguredStudio, Built][]> {
    const definitions = await partSetDefinitions(workspace, partSet);
    const every = definitions.flatMap(([, studios]) => testStudios(studios));
    if (feature === undefined) {
        const found = await featureStudio(workspace, partSet, every);
        feature = found.remote!;
    }
    const built = await buildStudios(remote ?? workspace.remote, instance ?? workspace.instance, every, feature!, log);
    return every.map((studio) => [studio, built[studio.name]!]);
}

/**
 * Diagnoses each of a part set's configurations in the backend document (or another backend), stopping at the first
 * Onshape refuses.
 */
export async function runDiagnose(
    workspace: Workspace,
    partSet: PartSet,
    remote?: Remote,
    instance?: InstancePath,
    log: Log = print
): Promise<[ConfiguredStudio, Diagnosis][]> {
    const reach = remote ?? workspace.remote;
    const where = instance ?? workspace.instance;
    const diagnosed: [ConfiguredStudio, Diagnosis][] = [];
    for (const [, studios] of await partSetDefinitions(workspace, partSet)) {
        for (const studio of studios) {
            log(`Diagnosing ${studio.tabName}...`);
            const diagnosis = await reach.diagnoseStudio(where, studio, studio.tabName + TEST_SUFFIX);
            diagnosed.push([studio, diagnosis]);
            if (diagnosis.refused !== undefined && diagnosis.refused !== null) return diagnosed;
        }
    }
    return diagnosed;
}

// Releasing

/** A part set's manifest export (`fasteners.gen.json`) is released as `fasteners.parts.json`. */
export const MANIFEST_SUFFIX = ".gen.json";
export const RELEASED_MANIFEST_SUFFIX = ".parts.json";

/** A release of a part set: to its frontend document, numbered (`released`), or to a library, to try it out. */
export class PartReleasePlan {
    constructor(
        public partSet: PartSet,
        public studio: Studio,
        public definitions: [string, ConfiguredStudio[]][],
        public previous: ReleasedVersion | undefined,
        /** Its version number; undefined for a library's, which isn't numbered or recorded. */
        public released: ReleasedVersion | undefined,
        /** Where it's released to. */
        public document: Document,
        /** That document's workspace. */
        public target: InstancePath,
        public versionName: string
    ) {}

    get label(): string {
        return `${this.document.role} document (${this.document.name})`;
    }
}

/** The frontend document a part set is released to. */
export function frontendOf(partSet: PartSet): Document {
    if (!partSet.frontend) {
        throw new UsageError(
            `The ${partSet.name} part set has no frontend document yet: name the one it's released to in ` +
                `[parts.${partSet.name}] frontend (\`--to DOC\` releases it to a library meanwhile).`
        );
    }
    return partSet.frontend;
}

export async function planPartRelease(
    workspace: Workspace,
    partSet: PartSet,
    bump: VersionType | undefined,
    document: Document
): Promise<PartReleasePlan> {
    checkReleaseDocument(document, bump);
    const definitions = await partSetDefinitions(workspace, partSet);
    const studio = await featureStudio(workspace, partSet, definitions.flatMap(([, studios]) => studios));
    const target = await workspace.instanceOf(document);
    if (document.role === Role.LIBRARY) {
        const name = testVersionName(workspace, partSet.title);
        return new PartReleasePlan(partSet, studio, definitions, undefined, undefined, document, target, name);
    }
    // Numbered by the backend's versions, as the frontend has only its hard releases'
    const previous = latestRelease(partSet.title, await workspace.remote.versions(workspace.instance)) ?? undefined;
    let version;
    try {
        version = nextVersion(previous ?? null, bump ?? null);
    } catch (error) {
        if (error instanceof Error && !(error instanceof UsageError)) throw new UsageError(error.message);
        throw error;
    }
    const released = new ReleasedVersion(partSet.title, version);
    return new PartReleasePlan(partSet, studio, definitions, previous, released, document, target, released.name);
}

/**
 * The tab each of a definition's studios was released in, in the document `target` is in, by the studio's key: where
 * it's recorded beside the definition, else the manifest released there. The key ties a studio to its tab.
 */
export async function knownTabs(
    remote: Remote,
    target: InstancePath,
    definition: string,
    studios: readonly ConfiguredStudio[]
): Promise<Record<string, string>> {
    const known: Record<string, string> = {};
    for (const [name, location] of Object.entries(readLocations(nodeFiles, definition))) {
        if (location.documentId === target.documentId) known[name] = location.elementId;
    }
    if (studios.every((studio) => studio.name in known)) return known;
    for (const name of Object.keys(exportsOf(await run(definition)))) {
        if (!name.endsWith(MANIFEST_SUFFIX)) continue;
        const released = await remote.readFile(target, removeSuffix(name, MANIFEST_SUFFIX) + RELEASED_MANIFEST_SUFFIX);
        if (released === null || released === undefined) continue;
        const text = typeof released === "string" ? released : new TextDecoder().decode(released);
        for (const [key, studio] of Object.entries<Record<string, unknown>>(parseJson(text).studios ?? {})) {
            if ("elementId" in studio && !(key in known)) known[key] = studio.elementId as string;
        }
    }
    return known;
}

/**
 * A definition's manifests as released beside its Part Studios: each studio with its tab in that document
 * (`elementId`), in place of where it was last released (`location`). By the name of the tab each is uploaded to.
 */
export function releasedManifestsFrom(
    exported: Readonly<Record<string, string>>,
    built: Readonly<Record<string, Pick<Built, "elementId">>>,
    release?: ManifestRelease
): Record<string, Uint8Array> {
    const manifests: Record<string, Uint8Array> = {};
    for (const [name, text] of Object.entries(exported)) {
        if (!name.endsWith(MANIFEST_SUFFIX)) continue;
        const manifest = parseJson(text);
        for (const [key, studio] of Object.entries<Record<string, unknown>>(manifest.studios ?? {})) {
            delete studio.location;
            studio.elementId = built[key]!.elementId;
        }
        if (release) Object.assign(manifest, release);
        // Indented, for people reading it in Onshape
        manifests[removeSuffix(name, MANIFEST_SUFFIX) + RELEASED_MANIFEST_SUFFIX] = new TextEncoder().encode(
            dumpJson(manifest, 4) + "\n"
        );
    }
    return manifests;
}

/** What a release's manifests name besides their studios: its folder in the parts cache, and its render source's tab. */
export interface ManifestRelease {
    partFiles: string;
    renderSource: string;
}

export async function releasedManifests(
    definition: string,
    built: Readonly<Record<string, Built>>,
    release?: ManifestRelease
): Promise<Record<string, Uint8Array>> {
    return releasedManifestsFrom(exportsOf(await run(definition)), built, release);
}

/** A release's folder in the parts cache: `<set>/v<version>`, or a test release's, named for its branch and commit. */
export function releaseFolder(plan: PartReleasePlan): string {
    if (plan.released) return `${plan.partSet.name}/v${plan.released.version.format()}`;
    return `test/${plan.partSet.name}/${plan.versionName.replace(/[^A-Za-z0-9._]+/g, "-")}`;
}

/** Where a release's render source comes from; tests, whose repos have no std, replace it. */
export const releaseSources = { renderSource };

export async function runPartRelease(
    workspace: Workspace,
    plan: PartReleasePlan,
    description: string,
    hard: boolean,
    log: Log = print
): Promise<void> {
    const remote = workspace.remoteFor(plan.document);
    const name = plan.studio.remote!.name;
    const code = await versionBackend(workspace, plan.studio, plan.versionName, description, log);
    const targetStudio = await findOrCreateFrontendStudio(remote, plan.target, name, plan.label, log);
    log(`Updating ${name} in the ${plan.label}...`);
    await remote.push(plan.target, targetStudio.elementId, code);
    // Its microversion as pushed, which the Part Studios insert its features at
    const pushed = (await remote.listStudios(plan.target)).find((each) => each.elementId === targetStudio.elementId)!;
    const built: [string, Record<string, Built>][] = [];
    for (const [definition, studios] of plan.definitions) {
        built.push([
            definition,
            await buildStudios(
                remote,
                plan.target,
                studios,
                pushed,
                log,
                await knownTabs(remote, plan.target, definition, studios),
                // TEMP: also take a tab by its name, for documents whose tabs neither a record nor a manifest names.
                // Every release since manifests named their tabs (2026-11-08) has both, so remove this once none
                // predates them.
                true
            )
        ]);
    }
    // Written before the manifests naming it, so a load never finds a manifest without its source
    const release = { partFiles: releaseFolder(plan), renderSource: renderSourceTab(plan.partSet) };
    log(`Writing ${release.renderSource} in the ${plan.label}...`);
    const source = await releaseSources.renderSource(workspace.config, plan.partSet, release.partFiles);
    await remote.putFile(plan.target, release.renderSource, new TextEncoder().encode(JSON.stringify(source)), "application/json");
    for (const [definition, studios] of built) {
        for (const [tab, manifest] of Object.entries(await releasedManifests(definition, studios, release))) {
            log(`Writing ${tab} in the ${plan.label}...`);
            await remote.putFile(plan.target, tab, manifest, "application/json");
        }
    }

    // A library is always versioned, for a test FRCDesignApp to load
    if (hard || plan.released === undefined) {
        log(`Creating version ${plan.versionName} in the ${plan.label}...`);
        await remote.createVersion(plan.target, plan.versionName, description);
    }
    if (plan.released === undefined) return;
    for (const [definition, studios] of built) {
        writeLocations(
            definition,
            plan.target.documentId,
            Object.fromEntries(Object.entries(studios).map(([key, each]) => [key, each.elementId]))
        );
        for (const exported of await writeExports(definition)) log(`Updated ${basename(exported)}`);
    }
    // Its tab has to stay put from now on (see `loadReleased`)
    workspace.state.released.add(plan.studio.remote!.elementId);
}
