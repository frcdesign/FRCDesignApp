/** An in-memory stand-in for Onshape, for the fs CLI's tests: the parts of Onshape the CLI uses. */

import type { Built, ConfiguredStudio, Diagnosis } from "../src/cli/configured-studios.ts";
import { FrontendTab } from "../src/cli/frontend.ts";
import { stripRecord } from "../src/cli/push-record.ts";
import { type Remote, RemoteDocument, RemoteImage, RemoteStudio, Version } from "../src/cli/remote.ts";
import { ApiError } from "../src/onshape-api/api.ts";
import { InstancePath } from "../src/onshape-api/paths.ts";

/** When the fake makes every version, as Onshape answers it. */
export const VERSION_CREATED_AT = "2026-11-30T12:00:00.000+00:00";

export interface FakeStudio {
    name: string;
    code: string;
    mv: string;
    folders: string[];
    features: string[];
}

export interface FakeImage {
    name: string;
    data: Uint8Array;
    mv: string;
}

/** Counts calls by method; reads as a plain object of those made (as Python's Counter compares). */
export class Calls {
    private counts = new Map<string, number>();

    add(name: string): void {
        this.counts.set(name, this.get(name) + 1);
    }

    get(name: string): number {
        return this.counts.get(name) ?? 0;
    }

    has(name: string): boolean {
        return this.get(name) > 0;
    }

    clear(): void {
        this.counts.clear();
    }

    total(): number {
        return [...this.counts.values()].reduce((sum, count) => sum + count, 0);
    }

    toObject(): Record<string, number> {
        return Object.fromEntries([...this.counts].filter(([, count]) => count > 0));
    }
}

function key(document: string, instance: string): string {
    return `${document}/${instance}`;
}

function clone<T>(value: T): T {
    return structuredClone(value);
}

/** Mimics the parts of Onshape the CLI uses. Every edit bumps a studio's microversion. */
export class FakeOnshape implements Remote {
    /** (document id, instance id) -> element id -> studio */
    instances = new Map<string, Map<string, FakeStudio>>();
    versionsByDocument = new Map<string, Version[]>();
    private ids = 0;
    pulls = 0;
    /** Every API call made, by method */
    calls = new Calls();
    /** How many listings leave out a studio just created, as Onshape's can. */
    listingLag = 0;
    unlisted = new Map<string, number>();
    foldersError: Error | null = null;
    /** (document id, instance id) -> element id -> image tab */
    imageTabs = new Map<string, Map<string, FakeImage>>();
    /** (document id, instance id) -> Part Studio tab name -> element id */
    partStudios = new Map<string, Map<string, string>>();
    /** Part Studio element id -> the folders holding it */
    partStudioFolders = new Map<string, string[]>();
    /** Part Studio element id -> its microversion, bumped by each build */
    partStudioMvs = new Map<string, string>();
    /** Part Studio element id -> its configuration, as the last build wrote it */
    configurations = new Map<string, Record<string, unknown>>();
    /** (document id, studio name, Feature Studio element id, its microversion) of each build */
    builds: [string, string, string, string][] = [];
    /** (document id, studio name, the tab it's built in) of each diagnosis */
    diagnoses: [string, string, string][] = [];
    buildStatus = "OK";
    /** (document id, instance id) -> element id -> (name, data), of file tabs putFile wrote */
    files = new Map<string, Map<string, [string, Uint8Array]>>();
    /** Documents which anyone with the link can't open (see `sharedDocument`) */
    privateDocuments = new Set<string>();
    /** Part Studios with features in them, like a modeled example */
    modeled = new Set<string>();

    id(prefix: string): string {
        // Like Onshape's: 24 hex digits
        const hex = Buffer.from(prefix).toString("hex");
        return hex + (this.ids++).toString(16).padStart(22, "0");
    }

    studios(document = "back", instance = "bw"): Map<string, FakeStudio> {
        const at = key(document, instance);
        if (!this.instances.has(at)) this.instances.set(at, new Map());
        return this.instances.get(at)!;
    }

    add(
        name: string,
        code: string,
        { folders = [], features = [], document = "back", instance = "bw" }: { folders?: string[]; features?: string[]; document?: string; instance?: string } = {}
    ): string {
        const elementId = this.id("e");
        this.studios(document, instance).set(elementId, { name, code, mv: this.id("m"), folders, features });
        return elementId;
    }

    images(document = "back", instance = "bw"): Map<string, FakeImage> {
        const at = key(document, instance);
        if (!this.imageTabs.has(at)) this.imageTabs.set(at, new Map());
        return this.imageTabs.get(at)!;
    }

    addImage(name: string, data: Uint8Array, document = "back", instance = "bw"): string {
        const elementId = this.id("i");
        this.images(document, instance).set(elementId, { name, data, mv: this.id("m") });
        return elementId;
    }

    edit(elementId: string, code: string, document = "back", instance = "bw"): void {
        const studio = this.studios(document, instance).get(elementId)!;
        studio.code = code;
        studio.mv = this.id("m");
    }

    /** A studio's contents, without the push record (see `raw`). */
    code(name: string, document = "back", instance = "bw"): string {
        return stripRecord(this.raw(name, document, instance));
    }

    raw(name: string, document = "back", instance = "bw"): string {
        return [...this.studios(document, instance).values()].find((studio) => studio.name === name)!.code;
    }

    names(document = "back", instance = "bw"): string[] {
        return [...this.studios(document, instance).values()].map((studio) => studio.name).sort();
    }

    // Remote

    /** Whether a listing holds a studio, counting down its lag. */
    private isListed(elementId: string): boolean {
        const lag = this.unlisted.get(elementId) ?? 0;
        if (lag > 0) this.unlisted.set(elementId, lag - 1);
        return lag === 0;
    }

    async listStudios(instance: InstancePath): Promise<RemoteStudio[]> {
        this.calls.add("list_studios");
        const listed = [...this.studios(instance.documentId, instance.instanceId)].filter(([id]) => this.isListed(id));
        return listed.map(([id, studio]) => new RemoteStudio(id, studio.name, studio.mv));
    }

    async listPartStudios(instance: InstancePath): Promise<RemoteStudio[]> {
        this.calls.add("list_part_studios");
        return [...this.partStudiosOf(instance.documentId, instance.instanceId)].map(
            ([name, id]) => new RemoteStudio(id, name, this.partStudioMvs.get(id) ?? "m" + id)
        );
    }

    async configuration(_instance: InstancePath, elementId: string): Promise<Record<string, unknown>> {
        this.calls.add("configuration");
        return clone(this.configurations.get(elementId) ?? {});
    }

    async studioFolders(instance: InstancePath): Promise<Map<string, string[]>> {
        this.calls.add("studio_folders");
        if (this.foldersError) throw this.foldersError;
        return new Map([...this.studios(instance.documentId, instance.instanceId)].map(([id, studio]) => [id, studio.folders]));
    }

    async pull(instance: InstancePath, elementId: string): Promise<string> {
        this.calls.add("pull");
        this.pulls++;
        const studios = this.studios(instance.documentId, instance.instanceId);
        if (!studios.has(elementId)) throw new ApiError("Not found", 404);
        return studios.get(elementId)!.code;
    }

    async push(instance: InstancePath, elementId: string, code: string): Promise<void> {
        this.calls.add("push");
        this.edit(elementId, code, instance.documentId, instance.instanceId);
        // Like Onshape, update the version of imports of the pushed studio in the studios importing it
        const studios = this.studios(instance.documentId, instance.instanceId);
        const version = studios.get(elementId)!.mv;
        for (const [otherId, other] of studios) {
            if (otherId !== elementId && other.code.includes(`"${elementId}"`)) {
                const pattern = new RegExp(`("${elementId}", version : ")\\w+(")`, "g");
                this.edit(otherId, other.code.replace(pattern, `$1${version}$2`), instance.documentId, instance.instanceId);
            }
        }
    }

    async create(instance: InstancePath, name: string): Promise<RemoteStudio> {
        this.calls.add("create");
        const elementId = this.add(name, "", { document: instance.documentId, instance: instance.instanceId });
        if (this.listingLag > 0) this.unlisted.set(elementId, this.listingLag);
        return new RemoteStudio(elementId, name, this.studios(instance.documentId, instance.instanceId).get(elementId)!.mv);
    }

    async delete(instance: InstancePath, elementId: string): Promise<void> {
        this.calls.add("delete");
        this.studios(instance.documentId, instance.instanceId).delete(elementId);
        this.images(instance.documentId, instance.instanceId).delete(elementId);
        this.files.get(key(instance.documentId, instance.instanceId))?.delete(elementId);
        const parts = this.partStudiosOf(instance.documentId, instance.instanceId);
        for (const [name, id] of [...parts]) if (id === elementId) parts.delete(name);
    }

    async rename(instance: InstancePath, elementId: string, name: string): Promise<void> {
        this.calls.add("rename");
        const at = key(instance.documentId, instance.instanceId);
        const studio = this.studios(instance.documentId, instance.instanceId).get(elementId);
        if (studio) studio.name = name;
        const parts = this.partStudios.get(at);
        if (parts) {
            for (const [old, each] of [...parts]) {
                if (each === elementId) {
                    parts.delete(old);
                    parts.set(name, each);
                }
            }
        }
        const files = this.files.get(at);
        if (files?.has(elementId)) files.set(elementId, [name, files.get(elementId)![1]]);
    }

    async tabName(instance: InstancePath, elementId: string): Promise<string | undefined> {
        return (await this.frontendTabs(instance)).find((tab) => tab.elementId === elementId)?.name;
    }

    async featureNames(instance: InstancePath, elementId: string): Promise<string[]> {
        this.calls.add("feature_names");
        return this.studios(instance.documentId, instance.instanceId).get(elementId)!.features;
    }

    async versions(instance: InstancePath): Promise<Version[]> {
        this.calls.add("versions");
        const versions = this.versionsByDocument.get(instance.documentId) ?? [];
        // A test's own versions are made then too
        for (const version of versions) version.createdAt ??= VERSION_CREATED_AT;
        return [...versions];
    }

    async createVersion(instance: InstancePath, name: string, description: string): Promise<Version> {
        this.calls.add("create_version");
        return this.makeVersion(instance, name, description);
    }

    /** Versions a document, as `createVersion` does, without counting a call. */
    makeVersion(instance: InstancePath, name: string, description: string): Version {
        const version = new Version(this.id("v"), name, description, VERSION_CREATED_AT);
        if (!this.versionsByDocument.has(instance.documentId)) this.versionsByDocument.set(instance.documentId, []);
        this.versionsByDocument.get(instance.documentId)!.push(version);
        this.instances.set(key(instance.documentId, version.id), clone(this.studios(instance.documentId, instance.instanceId)));
        this.imageTabs.set(key(instance.documentId, version.id), clone(this.images(instance.documentId, instance.instanceId)));
        this.partStudios.set(key(instance.documentId, version.id), clone(this.partStudiosOf(instance.documentId, instance.instanceId)));
        return version;
    }

    async latestStdVersion(): Promise<string> {
        this.calls.add("latest_std_version");
        return "2909";
    }

    async defaultWorkspace(documentId: string): Promise<InstancePath> {
        this.calls.add("default_workspace");
        return new InstancePath(documentId, "lw");
    }

    async sharedDocument(documentId: string): Promise<RemoteDocument | null> {
        // Anonymous, so not counted against the API limits, but counted here to see it's checked
        this.calls.add("shared_document");
        return this.privateDocuments.has(documentId) ? null : new RemoteDocument(`Document ${documentId}`, false);
    }

    async listImages(instance: InstancePath): Promise<RemoteImage[]> {
        this.calls.add("list_images");
        return [...this.images(instance.documentId, instance.instanceId)].map(
            ([id, image]) => new RemoteImage(id, image.name, image.mv)
        );
    }

    async downloadImage(instance: InstancePath, elementId: string): Promise<Uint8Array> {
        this.calls.add("download_image");
        return this.images(instance.documentId, instance.instanceId).get(elementId)!.data;
    }

    async uploadImage(instance: InstancePath, name: string, data: Uint8Array): Promise<RemoteImage> {
        this.calls.add("upload_image");
        const elementId = this.addImage(name, data, instance.documentId, instance.instanceId);
        return new RemoteImage(elementId, name, this.images(instance.documentId, instance.instanceId).get(elementId)!.mv);
    }

    async updateImage(instance: InstancePath, elementId: string, name: string, data: Uint8Array): Promise<RemoteImage> {
        this.calls.add("update_image");
        const image = this.images(instance.documentId, instance.instanceId).get(elementId)!;
        image.data = data;
        image.mv = this.id("m");
        return new RemoteImage(elementId, name, image.mv);
    }

    /** As `configuredStudios.build` finds or creates its tab, leaving its name. */
    async buildStudio(
        instance: InstancePath,
        studio: ConfiguredStudio,
        featureStudioId: string,
        microversionId: string,
        elementId: string | null = null,
        byName = true,
        except: ReadonlySet<string> = new Set()
    ): Promise<Built> {
        this.calls.add("build_studio");
        const at = key(instance.documentId, instance.instanceId);
        if (!this.partStudios.has(at)) this.partStudios.set(at, new Map());
        const tabs = this.partStudios.get(at)!;
        let found = [...tabs].find(([, id]) => id === elementId)?.[0];
        if (found === undefined && byName && tabs.has(studio.tabName) && !except.has(tabs.get(studio.tabName)!)) found = studio.tabName;
        const created = found === undefined;
        if (found === undefined) {
            found = studio.tabName;
            tabs.set(found, this.id("p"));
        }
        this.builds.push([instance.documentId, studio.name, featureStudioId, microversionId]);
        const built = tabs.get(found)!;
        this.partStudioMvs.set(built, this.id("m"));
        this.configurations.set(built, studio.configurationBody() as Record<string, unknown>);
        return { elementId: built, created, status: this.buildStatus, tabName: found };
    }

    async diagnoseStudio(instance: InstancePath, studio: ConfiguredStudio, builtTab: string): Promise<Diagnosis> {
        this.calls.add("diagnose_studio");
        this.diagnoses.push([instance.documentId, studio.name, builtTab]);
        return { elementId: this.id("d"), accepted: ["no conditions"], refused: undefined, features: [] };
    }

    async putFile(instance: InstancePath, name: string, data: Uint8Array, _contentType: string): Promise<string> {
        this.calls.add("put_file");
        const at = key(instance.documentId, instance.instanceId);
        if (!this.files.has(at)) this.files.set(at, new Map());
        const files = this.files.get(at)!;
        const elementId = [...files].find(([, [each]]) => each === name)?.[0] ?? this.id("f");
        files.set(elementId, [name, data]);
        return elementId;
    }

    addPartStudio(name: string, folders: string[] = [], document = "front", instance = "fw"): string {
        const elementId = this.id("p");
        const at = key(document, instance);
        if (!this.partStudios.has(at)) this.partStudios.set(at, new Map());
        this.partStudios.get(at)!.set(name, elementId);
        this.partStudioFolders.set(elementId, folders);
        return elementId;
    }

    /** Feature Studios, then Part Studios, then images and files: enough order for an example after its studios. */
    async frontendTabs(instance: InstancePath): Promise<FrontendTab[]> {
        this.calls.add("frontend_tabs");
        const at = key(instance.documentId, instance.instanceId);
        return [
            ...[...this.studios(instance.documentId, instance.instanceId)].map(
                ([id, studio]) => new FrontendTab(id, studio.name, "FEATURESTUDIO", studio.folders)
            ),
            ...[...(this.partStudios.get(at) ?? [])].filter(([, id]) => this.isListed(id)).map(
                ([name, id]) => new FrontendTab(id, name, "PARTSTUDIO", this.partStudioFolders.get(id) ?? [])
            ),
            ...[...this.images(instance.documentId, instance.instanceId)].map(([id, image]) => new FrontendTab(id, image.name, "BLOB")),
            ...[...(this.files.get(at) ?? [])].map(([id, [name]]) => new FrontendTab(id, name, "BLOB"))
        ];
    }

    /** Instances whose thumbnails Onshape won't render, as it sometimes won't at a version */
    unrenderable = new Set<string>();

    async thumbnail(instance: InstancePath, elementId: string, size: string): Promise<Uint8Array> {
        this.calls.add("thumbnail");
        if (this.unrenderable.has(instance.instanceId)) throw new ApiError("Not found", 404);
        return new TextEncoder().encode(`${elementId} ${size}`);
    }

    /** Models every Part Studio in the document, like an example made by hand. */
    model(document = "front", instance = "fw"): void {
        for (const id of this.partStudios.get(key(document, instance))?.values() ?? []) this.modeled.add(id);
    }

    async hasFeatures(_instance: InstancePath, elementId: string): Promise<boolean> {
        this.calls.add("has_features");
        return this.modeled.has(elementId);
    }

    async featureIdOf(_instance: InstancePath, elementId: string, _featureType: string): Promise<string | undefined> {
        this.calls.add("feature_id");
        return "F" + elementId;
    }

    async createPartStudio(instance: InstancePath, name: string): Promise<RemoteStudio> {
        this.calls.add("create_part_studio");
        const id = this.addPartStudio(name, [], instance.documentId, instance.instanceId);
        if (this.listingLag > 0) this.unlisted.set(id, this.listingLag);
        return new RemoteStudio(id, name, this.partStudioMvs.get(id) ?? "m" + id);
    }

    async readFile(instance: InstancePath, name: string): Promise<Uint8Array | null> {
        this.calls.add("read_file");
        const files = this.files.get(key(instance.documentId, instance.instanceId)) ?? new Map<string, [string, Uint8Array]>();
        return [...files.values()].find(([each]) => each === name)?.[1] ?? null;
    }

    /** A Part Studio's tabs in a document, by name. */
    partStudiosOf(document: string, instance: string): Map<string, string> {
        return this.partStudios.get(key(document, instance)) ?? new Map();
    }

    filesOf(document: string, instance: string): Map<string, [string, Uint8Array]> {
        return this.files.get(key(document, instance)) ?? new Map();
    }
}
