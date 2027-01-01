/**
 * Releasing FeatureScripts from the backend document to the frontend document (`frontend` in fs.toml).
 *
 * A release (after pushing what it releases, see `cli.pushForRelease`):
 *     1. Creates a version named e.g. "Robot frame - v1.3.0" in the backend document.
 *     2. Points the frontend document's Feature Studio of the same name at that version, using a small generated
 *        studio that re-exports the backend studio.
 *     3. Creates an empty example Part Studio named for the feature in the frontend document if it has none (see
 *        frontend.ts) and none in code (see examples.ts), and deletes the tabs FRCDesignApp read before release records.
 *     4. A hard release (`--hard`) also creates the version in the frontend document, which is what people's documents
 *        update to. A soft release skips it: `fs publish` versions the frontend for it later.
 *     5. Writes the app's release records (see records.ts): staging's, and a hard release's production's too.
 *
 * A part set's FeatureScript is released with its Part Studios instead, by `fs release SET` (see parts.ts).
 *
 * Deprecating a released FeatureScript retires it without breaking Part Studios using it: its frontend studio is kept
 * (with the same element id), its feature is renamed "DEPRECATED <name>" and released one last time as
 * "DEPRECATED <Feature name>", and its frontend tab is renamed to match; then its backend tab can be deleted.
 */

import * as fs from "node:fs";
import type { Document, PartSet } from "./config.ts";
import { exampleFile, exampleThumbnails } from "./examples.ts";
import * as frontend from "./frontend.ts";
import type { FrontendTab } from "./frontend.ts";
import { headCommit } from "./git.ts";
import { App, APPS, writeRecords } from "./records.ts";
import {
    type ExampleRecord,
    parseReleaseRecord,
    RELEASE_RECORD_SCHEMA_VERSION,
    type ReleaseRecord,
    THUMBNAIL_SIZES
} from "./release-record.ts";
import type { Remote, RemoteStudio, Version } from "./remote.ts";
import {
    featureNameFor,
    formatVersion,
    latestRelease,
    nextVersion,
    parseVersionName,
    ReleasedVersion,
    type VersionType
} from "./versions.ts";
import { listUntilFound, Status, type Studio, UsageError, type Workspace } from "./workspace.ts";
import { ApiError } from "../onshape-api/api.ts";
import { ElementPath, InstancePath, InstanceType, pathToUrl } from "../onshape-api/paths.ts";
import { nodeFiles } from "../util/node-files.ts";
import { extname, join, relativeTo } from "../util/path.ts";
import { removeSuffix, strip } from "../util/text.ts";

export type Log = (message: string) => void;
const print: Log = (message) => console.log(message);

/** Generates a frontend studio which re-exports a released (versioned) backend studio, linking its source. */
export function releaseStudioCode(
    versionName: string,
    stdVersion: string,
    studioPath: ElementPath,
    microversionId: string,
    githubUrl?: string | null
): string {
    const githubLine = githubUrl ? `\n * Source code (GitHub): ${githubUrl}` : "";
    const importPath = [studioPath.documentId, studioPath.instanceId, studioPath.elementId].join("/");
    return `FeatureScript ${stdVersion};

/* Automatically generated file -- DO NOT EDIT */

/**
 * ${versionName}
 * Source code (public): ${pathToUrl(studioPath)}${githubLine}
 * FeatureScript by Alex Kempen.
 */
export import(path : "${importPath}", version : "${microversionId}");
`;
}

/** A FeatureScript's release to the frontend document. */
export class ReleasePlan {
    constructor(
        public studio: Studio,
        public featureName: string,
        public previous: ReleasedVersion | undefined,
        public versionName: string,
        /** Where it's released to. */
        public document: Document,
        /** That document's workspace. */
        public target: InstancePath,
        public released: ReleasedVersion,
        /** The name the app shows: its Feature Type Name, which its example is named for. */
        public displayName = "",
        public example: FrontendTab | undefined = undefined,
        /** Its example in code, which it's drawn from in place of `example`. */
        public exampleFile: string | undefined = undefined
    ) {}

    get label(): string {
        return `${this.document.role} document (${this.document.name})`;
    }
}

function versionError(error: unknown): never {
    if (error instanceof Error && !(error instanceof UsageError)) throw new UsageError(error.message);
    throw error;
}

export async function planRelease(
    workspace: Workspace,
    script: string,
    bump: VersionType | undefined,
    document: Document,
    hard = false
): Promise<ReleasePlan> {
    const studio = await findStudio(workspace, script);
    checkInSync(studio, "releasing");
    const remoteStudio = studio.remote!;
    const partSet = workspace.config.partSetFor(studio.path);
    if (partSet) {
        const sets = workspace.config.parts
            .filter((each) => each.holds(studio.path))
            .map((each) => each.name)
            .join(", ");
        throw new UsageError(
            `${studio.path} is a part set's FeatureScript; release the part set (${sets}) instead, e.g. \`fs release ${partSet.name}\`.`
        );
    }
    await checkOneFeature(workspace, studio);
    const remote = workspace.remoteFor(document);
    const target = await workspace.instanceOf(document);

    const featureName = featureNameFor(remoteStudio.name);
    const previous = latestRelease(featureName, await workspace.remote.versions(workspace.instance)) ?? undefined;
    let released: ReleasedVersion;
    try {
        released = new ReleasedVersion(featureName, nextVersion(previous ?? null, bump ?? null));
    } catch (error) {
        versionError(error);
    }
    if (hard && previous === undefined) {
        // A new feature's frontend examples need making before its frontend version
        throw new UsageError(
            `${studio.path} has never been released, so its first release is soft: release it without --hard, and ` +
                "`fs publish` versions the frontend for it once its examples are ready."
        );
    }
    const displayName = frontend.featureTypeName(studio.localCode ?? "") || featureName;
    const tabs = await remote.frontendTabs(target);
    const studioId = tabs.find((tab) => tab.name === remoteStudio.name && tab.elementType === "FEATURESTUDIO")?.elementId;
    const example = frontend.findExample(tabs, studioId, displayName);
    const inCode = exampleFile(workspace.config, studio.path);
    if (example === undefined && inCode === undefined && hard) {
        throw new UsageError(
            `${displayName} has no example in the frontend document, so its release can't be hard yet: ` +
                `release it soft (without --hard), which creates an empty Part Studio named ${displayName}, model an ` +
                "example in it, then `fs publish` versions the frontend for it."
        );
    }
    return new ReleasePlan(studio, featureName, previous, released.name, document, target, released, displayName, example, inCode);
}

export async function runRelease(
    workspace: Workspace,
    plan: ReleasePlan,
    description: string,
    hard: boolean,
    log: Log = print
): Promise<void> {
    const remote = workspace.remoteFor(plan.document);
    const studioName = plan.studio.remote!.name;
    const backend = await versionBackend(workspace, plan.studio, plan.versionName, description, log);
    const targetStudio = await findOrCreateFrontendStudio(remote, plan.target, studioName, plan.label, log);
    log(`Updating ${studioName} in the ${plan.label}...`);
    await remote.push(plan.target, targetStudio.elementId, backend.code);
    const created = await writeForApp(workspace, plan, log);

    if (hard) {
        log(`Creating version ${plan.versionName} in the ${plan.label}...`);
        await remote.createVersion(plan.target, plan.versionName, description);
    }
    // Its tab has to stay put from now on (see `loadReleased`)
    workspace.state.released.add(plan.studio.remote!.elementId);
    await writeFeatureScriptRecords(workspace, backend.version, studioName, plan.studio.localCode ?? "", hard, log, { studio: targetStudio, example: created });
}

/**
 * The file on GitHub as it is on the publish branch (or the main branch, without one): the latest code people have,
 * not necessarily as released.
 */
export function sourceUrl(workspace: Workspace, path: string): string | undefined {
    const config = workspace.config;
    if (!config.github) return undefined;
    const file = relativeTo(join(config.codeDir, path), config.root);
    return `${config.github}/blob/${config.publishBranch || config.mainBranch || "main"}/${file}`;
}

function filesById(entries: Map<string, { file: string }> | Record<string, { file: string }>): Record<string, string> {
    const pairs = entries instanceof Map ? [...entries] : Object.entries(entries);
    return Object.fromEntries(pairs.map(([elementId, entry]) => [elementId, entry.file]));
}

/**
 * The document's side of FRCDesignApp's FeatureScripts tab: the example, and no tab the app no longer reads. The empty
 * example, if it made one.
 */
export async function writeForApp(
    workspace: Workspace,
    plan: ReleasePlan,
    log: Log = print
): Promise<RemoteStudio | undefined> {
    const remote = workspace.remoteFor(plan.document);
    const name = plan.displayName;
    let created: RemoteStudio | undefined;
    if (plan.example === undefined && plan.exampleFile === undefined) {
        log(`Created ${name}; model an example in it before its release is hard (\`fs publish\`).`);
        created = await remote.createPartStudio(plan.target, name);
    }
    await deleteFiles(remote, plan.target, [frontend.MANIFEST_TAB, frontend.iconTabName(name)], plan.label, log);
    return created;
}

/** Deletes the files named `names` that the document holds. */
export async function deleteFiles(
    remote: Remote,
    target: InstancePath,
    names: readonly string[],
    label: string,
    log: Log = print
): Promise<void> {
    for (const tab of await remote.frontendTabs(target)) {
        if (tab.elementType !== "BLOB" || !names.includes(tab.name)) continue;
        log(`Deleting ${tab.name} in the ${label}...`);
        await remote.delete(target, tab.elementId);
    }
}

/** The icon a feature with none of its own gets (`default_icon`), if it's set and an `.svg`. */
export function defaultIcon(workspace: Workspace): string | undefined {
    const icon = workspace.config.defaultIcon;
    return icon && extname(icon).toLowerCase() === ".svg" && nodeFiles.stat(icon)?.isFile ? icon : undefined;
}

/**
 * Takes a deprecated feature's tabs out of the app's way: its example (unless another feature's example is it too) is
 * renamed DEPRECATED, and its icon tab and the manifest tab are deleted.
 */
export async function unwriteForApp(workspace: Workspace, plan: DeprecatePlan, name: string, log: Log = print): Promise<void> {
    const remote = workspace.remoteFor(plan.document);
    const target = plan.target;
    const studioId = plan.frontendStudio.elementId;
    const tabs = await remote.frontendTabs(target);
    const others = tabs.filter(
        (tab) => tab.elementType === "FEATURESTUDIO" && tab.elementId !== studioId && !frontend.isDeprecated(tab)
    );
    const example = frontend.findExample(tabs, studioId, name);
    const shared =
        example !== undefined &&
        others.some((other) => example.equals(frontend.findExample(tabs, other.elementId, featureNameFor(other.name))));
    if (example !== undefined && strip(example.name).toLowerCase() === strip(name).toLowerCase() && !shared) {
        log(`Renaming ${example.name} ${deprecatedName(example.name)}...`);
        await remote.rename(target, example.elementId, deprecatedName(example.name));
    }
    await deleteFiles(remote, target, [frontend.MANIFEST_TAB, frontend.iconTabName(name)], "frontend document", log);
}

// Deprecating

/** The start of the names of a deprecated FeatureScript's feature, tabs, and last version. */
export const DEPRECATED = "DEPRECATED ";

/** e.g. robotFrame.fs -> DEPRECATED robotFrame.fs */
export function deprecatedName(name: string): string {
    return name.startsWith(DEPRECATED) ? name : DEPRECATED + name;
}

const FEATURE_TYPE_NAME = /("Feature Type Name"\s*:\s*")([^"]*)(")/;

/** Marks the feature defined in code deprecated in its name, or returns undefined if it doesn't have one. */
export function deprecatedCode(code: string): string | undefined {
    const match = FEATURE_TYPE_NAME.exec(code);
    if (match === null) return undefined;
    const start = match.index + match[1]!.length;
    const end = start + match[2]!.length;
    return code.slice(0, start) + deprecatedName(match[2]!) + code.slice(end);
}

export class DeprecatePlan {
    constructor(
        public studio: Studio,
        public versionName: string,
        public document: Document,
        public target: InstancePath,
        public frontendStudio: RemoteStudio,
        public code: string,
        public keepBackend: boolean
    ) {}

    get frontendName(): string {
        return deprecatedName(this.frontendStudio.name);
    }
}

export async function planDeprecate(workspace: Workspace, script: string, keepBackend: boolean): Promise<DeprecatePlan> {
    const studio = await findStudio(workspace, script);
    if (!studio.released) {
        throw new UsageError(
            `${studio.path} isn't released, so it can just be deleted (delete the file, then \`fs push\`). If it is ` +
                `released, run \`fs mark-released ${studio.path}\` first.`
        );
    }
    checkInSync(studio, "deprecating");
    const remoteStudio = studio.remote!;
    const importers = await workspace.importers(remoteStudio.elementId);
    if (importers.length && !keepBackend) {
        throw new UsageError(
            `${studio.path} is imported by ${importers.join(", ")}, so its tab can't be deleted; remove those ` +
                "imports, or pass --keep-backend."
        );
    }
    const code = deprecatedCode(studio.localCode!);
    if (code === undefined) throw new UsageError(`${studio.path} has no "Feature Type Name" to mark deprecated.`);
    await checkOneFeature(workspace, studio);
    const document = frontendDocument(workspace);
    const target = await workspace.instanceOf(document);
    const frontendStudio = await findFrontendStudio(workspace.remoteFor(document), target, remoteStudio.name);
    if (frontendStudio === undefined) {
        throw new UsageError(
            `The frontend document has no ${remoteStudio.name}, so there's nothing to deprecate; delete the ` +
                `file and run \`fs mark-released --remove ${studio.path}\` instead.`
        );
    }
    return new DeprecatePlan(
        studio,
        deprecatedName(featureNameFor(remoteStudio.name)),
        document,
        target,
        frontendStudio,
        code,
        keepBackend
    );
}

export async function runDeprecate(
    workspace: Workspace,
    plan: DeprecatePlan,
    description: string,
    hard: boolean,
    log: Log = print
): Promise<void> {
    const remote = workspace.remoteFor(plan.document);
    const studio = plan.studio;
    const remoteStudio = studio.remote!;
    // Before its feature is renamed DEPRECATED, so its example is found by the name it had
    const name = frontend.featureTypeName(studio.localCode ?? "") || featureNameFor(remoteStudio.name);
    if (plan.code !== studio.localCode) {
        log(`Marking the feature in ${studio.path} deprecated and pushing it...`);
        fs.writeFileSync(studio.file, plan.code);
        studio.localCode = plan.code;
        await workspace.pushStudios([studio]);
    }
    const backend = await versionBackend(workspace, studio, plan.versionName, description, log);
    log(`Updating ${plan.frontendStudio.name} in the frontend document...`);
    await remote.push(plan.target, plan.frontendStudio.elementId, backend.code);
    await unwriteForApp(workspace, plan, name, log);
    log(`Renaming it ${plan.frontendName}...`);
    await remote.rename(plan.target, plan.frontendStudio.elementId, plan.frontendName);
    if (hard) {
        log(`Creating version ${plan.versionName} in the frontend document...`);
        await remote.createVersion(plan.target, plan.versionName, description);
    }

    // The frontend studio imports a version, so the backend tab isn't needed anymore
    workspace.state.released.delete(remoteStudio.elementId);
    if (plan.keepBackend) {
        log(`Renaming ${remoteStudio.name} in the backend document ${deprecatedName(remoteStudio.name)}...`);
        await workspace.remote.rename(workspace.instance, remoteStudio.elementId, deprecatedName(remoteStudio.name));
    } else {
        log(`Deleting ${remoteStudio.name} in the backend document, and ${studio.path}...`);
        await workspace.deleteStudios([studio]);
        fs.unlinkSync(studio.file);
    }
    await writeFeatureScriptRecords(workspace, backend.version, remoteStudio.name, plan.code, hard, log);
}

// Helpers

function checkInSync(studio: Studio, doing: string): void {
    if (studio.status !== Status.IN_SYNC) {
        throw new UsageError(`${studio.path} is ${studio.status}; run \`fs push\` (or \`fs status\`) before ${doing} it.`);
    }
}

/** Refuses a studio which doesn't define exactly one feature, which is what's released. */
async function checkOneFeature(workspace: Workspace, studio: Studio): Promise<void> {
    const featureNames = await workspace.remote.featureNames(workspace.instance, studio.remote!.elementId);
    if (featureNames.length !== 1) {
        const found = featureNames.join(", ") || "none";
        throw new UsageError(`${studio.path} must define exactly one custom feature to be released (found ${found}).`);
    }
}

/** The frontend document FeatureScripts are released to. */
export function frontendDocument(workspace: Workspace): Document {
    const document = workspace.config.frontend;
    if (!document) throw new UsageError("Set frontend in fs.toml to the frontend document FeatureScripts are released to.");
    return document;
}

/** The studio in a frontend (or library) document re-exporting the backend studio named `name`. */
export async function findFrontendStudio(
    remote: Remote,
    target: InstancePath,
    name: string
): Promise<RemoteStudio | undefined> {
    return (await remote.listStudios(target)).find((studio) => studio.name === name);
}

/** The studio named `name` but for those in `except`, created at the document's top level where there's none. */
export async function findOrCreateFrontendStudio(
    remote: Remote,
    target: InstancePath,
    name: string,
    label: string,
    log: Log,
    except: ReadonlySet<string> = new Set()
): Promise<RemoteStudio> {
    for (const found of await remote.listStudios(target)) {
        if (found.name !== name || except.has(found.elementId)) continue;
        // Onshape's listing can give the name a deprecated studio had
        if ((await remote.tabName(target, found.elementId)) === name) return found;
    }
    log(`Creating ${name} in the ${label}...`);
    return remote.create(target, name);
}

/** A version of the backend document a release made. */
export interface BackendVersion {
    version: Version;
    /** The code of a studio re-exporting the released studio from it, for a frontend or library document. */
    code: string;
}

/** Creates a version of the backend document, releasing `studio`. */
export async function versionBackend(
    workspace: Workspace,
    studio: Studio,
    name: string,
    description: string,
    log: Log
): Promise<BackendVersion> {
    const remote = workspace.remote;
    const backend = workspace.instance;
    const remoteStudio = studio.remote!;
    log(`Creating version ${name} in the backend document...`);
    const commit = headCommit(workspace.config.root);
    const version = await remote.createVersion(backend, name, commit ? withCommit(description, commit) : description);
    const versionInstance = atVersion(backend, version);
    const released = (await remote.listStudios(versionInstance)).find(
        (versioned) => versioned.elementId === remoteStudio.elementId
    );
    if (released === undefined) {
        throw new Error(`${remoteStudio.name} is unexpectedly missing from the new backend version; nothing was released.`);
    }
    const code = releaseStudioCode(
        name,
        await remote.latestStdVersion(),
        ElementPath.fromInstance(versionInstance, released.elementId),
        released.microversionId,
        workspace.config.github
    );
    return { version, code };
}

const COMMIT_TAG = /\[commit ([0-9a-f]{7,40})\]/;

/**
 * A version's description naming the commit it was released at, before a release file's marker, which ends it (see
 * release-files.ts).
 */
export function withCommit(description: string, commit: string): string {
    const marker = /\s*\[[^\]]*\]$/.exec(description);
    const head = marker ? description.slice(0, marker.index) : description;
    return [head, `[commit ${commit}]`, marker ? marker[0].trim() : ""].filter(Boolean).join(" ");
}

/** The commit a version's description says it was released at. */
export function commitOf(version: Version): string | undefined {
    return COMMIT_TAG.exec(version.description)?.[1];
}

/**
 * The commit a release record names: the one its backend version was released at, or for a version from before
 * versions named theirs, HEAD.
 */
export function releaseCommit(workspace: Workspace, backendVersion: Version): string {
    const commit = commitOf(backendVersion);
    if (commit !== undefined) return commit;
    const head = headCommit(workspace.config.root);
    if (head === null) throw new UsageError(`${backendVersion.name} names no commit, and there's no git HEAD to take.`);
    console.log(`${backendVersion.name} names no commit it was released at; its record names HEAD, ${head}.`);
    return head;
}

/** When the version a record points at was made, for the app to date its release by. */
export function releasedAt(version: Version): string {
    if (version.createdAt === undefined) throw new UsageError(`Onshape gave no creation time for ${version.name}.`);
    return version.createdAt;
}

export function atVersion(instance: InstancePath, version: Version): InstancePath {
    return InstancePath.fromPath(instance, version.id, InstanceType.VERSION);
}

/** The newest of `versions` releasing or deprecating `feature` (a feature name or part set title). */
export function latestVersionOf(feature: string, versions: readonly Version[]): Version | undefined {
    return [...versions].reverse().find((version) => versionedFeature(version.name) === feature);
}

/**
 * The version of a frontend document named as a backend version, which `fs publish` (or a hard release) made of it.
 */
export async function frontendVersionOf(
    workspace: Workspace,
    document: Document,
    backendVersion: Version
): Promise<Version> {
    const versions = await workspace.remoteFor(document).versions(await workspace.instanceOf(document));
    const found = [...versions].reverse().find((version) => version.name === backendVersion.name);
    if (found === undefined) {
        throw new UsageError(`${document.name} has no version ${backendVersion.name}: it's a soft release, not yet published.`);
    }
    return found;
}

// Release records

/** A release's tabs in the frontend: its Feature Studio, and the empty example, if it made one. */
interface FrontendTabs {
    studio: RemoteStudio;
    example: RemoteStudio | undefined;
}

/** The frontend has no Feature Studio of a release, as of a feature renamed or taken out since: the app can't list it. */
export class NoFrontendStudioError extends UsageError {
    constructor(document: Document, studioName: string) {
        super(`The ${document.name} document has no ${studioName}.`);
    }
}

/**
 * A FeatureScript's record of a backend version releasing or deprecating it, for `app`: staging's points at that
 * version, production's at the frontend's of the same name. `code` is the studio's in that version, read from it unless
 * given. `made` is what a release just made in the frontend, which Onshape may not list yet. Undefined for a studio
 * exporting no `defineFeature`, which the app can't add.
 */
export async function featureScriptRecordAt(
    workspace: Workspace,
    app: App,
    backendVersion: Version,
    studioName: string,
    code?: string,
    made?: FrontendTabs
): Promise<ReleaseRecord | undefined> {
    const backendInstance = atVersion(workspace.instance, backendVersion);
    const backendStudio = (await workspace.remote.listStudios(backendInstance)).find((studio) => studio.name === studioName);
    if (backendStudio === undefined) throw new UsageError(`The backend's ${backendVersion.name} has no ${studioName}.`);
    code ??= await workspace.remote.pull(backendInstance, backendStudio.elementId);

    const document = frontendDocument(workspace);
    const remote = workspace.remoteFor(document);
    const named = (studio: RemoteStudio): boolean => studio.name === studioName || studio.name === deprecatedName(studioName);
    // A studio taken out of the frontend's workspace is still in the versions before
    const target = await workspace.instanceOf(document);
    const listed = await listUntilFound(() => remote.listStudios(target), new Set(made && [made.studio.elementId]));
    const current = listed.find(named);
    if (current === undefined) throw new NoFrontendStudioError(document, studioName);
    let source: InstancePath;
    let sourceVersion = backendVersion;
    let sourceStudio: RemoteStudio | undefined;
    let frontendStudio: RemoteStudio | undefined;
    if (app === App.STAGING) {
        source = backendInstance;
        sourceStudio = backendStudio;
        frontendStudio = current;
    } else {
        sourceVersion = await frontendVersionOf(workspace, document, backendVersion);
        source = atVersion(await workspace.instanceOf(document), sourceVersion);
        frontendStudio = sourceStudio = (await remote.listStudios(source)).find(named);
    }
    if (frontendStudio === undefined || sourceStudio === undefined) throw new NoFrontendStudioError(document, studioName);

    const featureName = featureNameFor(studioName);
    const deprecated = backendVersion.name.startsWith(DEPRECATED);
    const released = deprecated
        ? latestRelease(featureName, await workspace.remote.versions(workspace.instance))
        : parseVersionName(backendVersion.name);
    if (released === null) throw new UsageError(`${featureName} has no release for ${backendVersion.name} to follow.`);
    const file = deprecated ? undefined : filesById(workspace.state.studios)[backendStudio.elementId];
    const entry = frontend.featureEntry({
        code,
        studioElementId: frontendStudio.elementId,
        fallbackName: featureName,
        version: formatVersion(released.version),
        sourceUrl: file !== undefined ? sourceUrl(workspace, file) : undefined
    });
    if (entry === undefined) return undefined;
    const icon = iconOf(workspace, code);
    const frontendWorkspace = await workspace.instanceOf(document);
    // Staging's source is the backend, so its example is the frontend workspace's
    const exampleAt = app === App.STAGING ? frontendWorkspace : source;
    const inCode = file !== undefined ? exampleFile(workspace.config, file) : undefined;
    const drawnExample = inCode !== undefined ? await exampleThumbnails(workspace.config, file!, inCode) : undefined;
    let example: ExampleRecord | undefined;
    if (made?.example !== undefined) {
        const { elementId, microversionId } = made.example;
        example = { workspaceId: frontendWorkspace.instanceId, elementId, microversionId };
    } else if (!deprecated && drawnExample === undefined) {
        example = await exampleOf(remote, frontendWorkspace, exampleAt, frontendStudio.elementId, entry.name);
    }
    return parseReleaseRecord({
        schemaVersion: RELEASE_RECORD_SCHEMA_VERSION,
        commit: releaseCommit(workspace, backendVersion),
        releasedAt: releasedAt(sourceVersion),
        kind: "featurescript",
        track: "released",
        version: entry.version,
        source: { documentId: source.documentId, versionId: source.instanceId },
        featureType: entry.featureType,
        name: entry.name,
        description: entry.description,
        sourceUrl: entry.sourceUrl,
        autoAssembly: entry.autoAssembly,
        simplification: entry.simplification,
        frontendElementId: frontendStudio.elementId,
        elementId: sourceStudio.elementId,
        microversionId: sourceStudio.microversionId,
        icon: icon !== undefined ? nodeFiles.readText(icon) : undefined,
        example,
        drawnExample,
        deprecated: deprecated || undefined
    });
}

/**
 * A feature's example in the frontend as `instance` holds it; undefined without one. A thumbnail Onshape won't render at
 * a version is taken from the workspace, and the example goes without thumbnails where it has none there either.
 */
async function exampleOf(
    remote: Remote,
    workspace: InstancePath,
    instance: InstancePath,
    studioElementId: string,
    name: string
): Promise<ExampleRecord | undefined> {
    const tab = frontend.findExample(await remote.frontendTabs(instance), studioElementId, name);
    if (tab === undefined) return undefined;
    const partStudio = (await remote.listPartStudios(instance)).find((each) => each.elementId === tab.elementId);
    if (partStudio === undefined) return undefined;
    const thumbnail = async (size: string): Promise<string> => {
        let bytes: Uint8Array;
        try {
            bytes = await remote.thumbnail(instance, tab.elementId, size);
        } catch (error) {
            if (!(error instanceof ApiError) || instance.instanceId === workspace.instanceId) throw error;
            bytes = await remote.thumbnail(workspace, tab.elementId, size);
        }
        return Buffer.from(bytes).toString("base64");
    };
    let thumbnails: ExampleRecord["thumbnails"];
    try {
        thumbnails = { small: await thumbnail(THUMBNAIL_SIZES.small), large: await thumbnail(THUMBNAIL_SIZES.large) };
    } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        console.log(`${name}'s release record goes without its example's thumbnail, as Onshape gave none: ${error.message}`);
    }
    return {
        workspaceId: workspace.instanceId,
        elementId: tab.elementId,
        microversionId: partStudio.microversionId,
        thumbnails
    };
}

/** The `.svg` a feature's code shows as its icon: its own, or the default. */
function iconOf(workspace: Workspace, code: string): string | undefined {
    const images = filesById(workspace.state.images);
    const studios = filesById(workspace.state.studios);
    return frontend.iconFile(nodeFiles, code, workspace.config.codeDir, images, studios) ?? defaultIcon(workspace);
}

/** Writes a FeatureScript's release records: staging's, and with a frontend version, production's. */
async function writeFeatureScriptRecords(
    workspace: Workspace,
    backendVersion: Version,
    studioName: string,
    code: string,
    hard: boolean,
    log: Log,
    made?: FrontendTabs
): Promise<void> {
    await writeRecords(
        workspace.config,
        removeSuffix(studioName, ".fs"),
        hard ? APPS : [App.STAGING],
        (app) => featureScriptRecordAt(workspace, app, backendVersion, studioName, code, made),
        log
    );
}

/** A soft release: a backend release version its frontend document doesn't have yet. */
export class SoftRelease {
    constructor(
        public version: Version,
        /** The frontend it's released to. */
        public document: Document,
        /** The part set it's of; undefined for a FeatureScript's. */
        public partSet: PartSet | undefined = undefined
    ) {}
}

/**
 * The soft releases, oldest first: the backend's release versions missing from their frontends. Each FeatureScript's
 * newest, a release or its deprecation, unless the frontend has it; its older releases are left out. Each part set's
 * newest the same way, in its own frontend. With `names` (feature names or part set titles), only theirs.
 */
export async function softReleases(workspace: Workspace, names?: ReadonlySet<string>): Promise<SoftRelease[]> {
    const config = workspace.config;
    const remote = workspace.remote;
    // By part set title; FeatureScripts' under ""
    const frontends = new Map<string, [Document, PartSet | undefined]>();
    for (const partSet of config.parts) {
        if (partSet.frontend) frontends.set("t:" + partSet.title, [partSet.frontend, partSet]);
    }
    const titles = new Set(config.parts.map((partSet) => partSet.title));
    if (config.frontend) frontends.set("", [config.frontend, undefined]);
    const versioned = new Map<string, Set<string>>();

    const has = async (document: Document, name: string): Promise<boolean> => {
        if (!versioned.has(document.name)) {
            const target = await workspace.instanceOf(document);
            const versions = await workspace.remoteFor(document).versions(target);
            versioned.set(document.name, new Set(versions.map((each) => each.name)));
        }
        return versioned.get(document.name)!.has(name);
    };

    const missing: SoftRelease[] = [];
    const seen = new Set<string>();
    for (const version of [...(await remote.versions(workspace.instance))].reverse()) {
        const feature = versionedFeature(version.name);
        if (feature === undefined || seen.has(feature) || (names !== undefined && !names.has(feature))) continue;
        // A part set's own releases, or FeatureScripts' (whose deprecations are theirs too)
        const found = frontends.get(titles.has(feature) ? "t:" + feature : "");
        if (found === undefined || (titles.has(feature) && version.name.startsWith(DEPRECATED))) continue;
        seen.add(feature);
        const [document, partSet] = found;
        if (!(await has(document, version.name))) missing.push(new SoftRelease(version, document, partSet));
    }
    return missing.reverse();
}

/**
 * The FeatureScripts' soft releases whose example in the frontend is missing or has no features, which publishing
 * would version empty. One whose studio isn't synced with a file here goes unchecked, as does one with an example in code.
 */
export async function unmodeledExamples(workspace: Workspace, releases: readonly SoftRelease[]): Promise<SoftRelease[]> {
    const studios = new Map<string, RemoteStudio>();
    for (const studio of await workspace.remote.listStudios(workspace.instance)) studios.set(featureNameFor(studio.name), studio);
    const files = filesById(workspace.state.studios);
    const tabs = new Map<string, FrontendTab[]>();
    const unmodeled: SoftRelease[] = [];
    for (const release of releases) {
        const released = parseVersionName(release.version.name) ?? undefined;
        if (release.partSet !== undefined || released === undefined) continue;
        const studio = studios.get(released.featureName);
        const file = studio !== undefined ? files[studio.elementId] : undefined;
        const path = file !== undefined ? join(workspace.config.codeDir, file) : undefined;
        if (studio === undefined || path === undefined || !nodeFiles.stat(path)?.isFile) continue;
        if (exampleFile(workspace.config, file!) !== undefined) continue;
        const document = release.document;
        const target = await workspace.instanceOf(document);
        const remote = workspace.remoteFor(document);
        if (!tabs.has(document.name)) tabs.set(document.name, await remote.frontendTabs(target));
        const documentTabs = tabs.get(document.name)!;
        const studioId = documentTabs.find((tab) => tab.name === studio.name && tab.elementType === "FEATURESTUDIO")?.elementId;
        const name = frontend.featureTypeName(nodeFiles.readText(path)) || released.featureName;
        const example = frontend.findExample(documentTabs, studioId, name);
        if (example === undefined || !(await remote.hasFeatures(target, example.elementId))) unmodeled.push(release);
    }
    return unmodeled;
}

/**
 * The feature a backend version releases (`Robot frame - v1.3.0`) or deprecates (`DEPRECATED Robot frame`), or
 * undefined for other versions.
 */
export function versionedFeature(name: string): string | undefined {
    const released = parseVersionName(name);
    if (released) return released.featureName;
    if (name.startsWith(DEPRECATED) && name.length > DEPRECATED.length) return name.slice(DEPRECATED.length);
    return undefined;
}

export async function findStudio(workspace: Workspace, script: string): Promise<Studio> {
    const studios = await workspace.scan(await workspace.resolveTargets([script]));
    if (studios.length !== 1) {
        const names = studios.map((studio) => studio.path).join(", ");
        throw new UsageError(`"${script}" matches several FeatureScripts: ${names}.`);
    }
    const studio = studios[0]!;
    if (!studio.remote) throw new UsageError(`${studio.path} doesn't exist in Onshape yet; run \`fs push\` first.`);
    return studio;
}
