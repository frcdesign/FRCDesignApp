/** One function per Onshape REST endpoint we call. */

import { Api, type RequestOptions } from "./api.ts";
import {
    DocumentPath,
    ElementPath,
    InstancePath,
    STD_PATH,
    apiPath,
    assertWorkspace
} from "./paths.ts";
import {
    type BlobElementInfo,
    type DocumentContents,
    type DocumentElement,
    type DocumentInfo,
    type ElementType,
    type FeatureSpecs,
    type FeatureStudioContents,
    type FeatureStudioInfo,
    type MergeInfo,
    MergeStrategy,
    type VersionInfo,
    type WorkspaceInfo
} from "./types.ts";

// Blob elements: tabs holding an uploaded file, like an image a Feature Studio imports for a feature's icon

function form(fileName: string, data: Uint8Array, contentType: string): [Uint8Array, Record<string, string>] {
    const boundary = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    const encoder = new TextEncoder();
    const head = encoder.encode(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
            `Content-Type: ${contentType}\r\n\r\n`
    );
    const tail = encoder.encode(`\r\n--${boundary}--\r\n`);
    const body = new Uint8Array(head.length + data.length + tail.length);
    body.set(head, 0);
    body.set(data, head.length);
    body.set(tail, head.length + data.length);
    return [body, { "Content-Type": `multipart/form-data; boundary=${boundary}` }];
}

/** Creates a blob element holding a file, at the top level of a document. It's named after the file. */
export function uploadFileCreateElement(
    api: Api,
    workspacePath: InstancePath,
    fileName: string,
    data: Uint8Array,
    contentType: string
): Promise<BlobElementInfo> {
    assertWorkspace(workspacePath);
    const [body, headers] = form(fileName, data, contentType);
    return api.post(apiPath("blobelements", workspacePath, "instance"), body, { headers });
}

/** Replaces the file in a blob element. */
export function uploadFileUpdateElement(
    api: Api,
    elementPath: ElementPath,
    fileName: string,
    data: Uint8Array,
    contentType: string
): Promise<BlobElementInfo> {
    assertWorkspace(elementPath);
    const [body, headers] = form(fileName, data, contentType);
    return api.post(apiPath("blobelements", elementPath, "element"), body, { headers });
}

/** Fetches the file in a blob element, as stored. Anonymous for public documents. */
export function downloadFile(api: Api, elementPath: ElementPath): Promise<Uint8Array> {
    return api.get(apiPath("blobelements", elementPath, "element"), {
        headers: { Accept: "application/octet-stream" },
        anonymous: true,
        raw: true
    });
}

// Documents

/** Fetches all elements (tabs) in a document, with each one's microversion. Anonymous for public documents. */
export function getDocumentElements(
    api: Api,
    instancePath: InstancePath,
    elementType: ElementType | null = null
): Promise<DocumentElement[]> {
    const query: Record<string, string | boolean> = { withThumbnails: false };
    if (elementType !== null) query.elementType = elementType;
    return api.get(apiPath("documents", instancePath, "instance", "elements"), { query, anonymous: true });
}

/**
 * A document's information: whether it's public, and the workspace it opens to. Anonymous for
 * documents anyone with the link can open.
 *
 * @param fallback false to throw Onshape's refusal of the anonymous request (401, 403, or 404) for a
 *   document which isn't open, rather than ask again with credentials.
 */
export function getDocument(api: Api, documentPath: DocumentPath, fallback = true): Promise<DocumentInfo> {
    return api.get(apiPath("documents", documentPath, "document", null, { skipDocumentD: true }), {
        anonymous: true,
        fallback
    });
}

/** The workspace a document opens to. */
export async function getDefaultWorkspace(api: Api, documentPath: DocumentPath): Promise<InstancePath> {
    const document = await getDocument(api, documentPath);
    return new InstancePath(documentPath.documentId, document.defaultWorkspace.id);
}

/** Every element (tab) in a document, with its folder structure. Requires credentials, even for public documents. */
export function getDocumentContents(api: Api, instancePath: InstancePath): Promise<DocumentContents> {
    return api.get(apiPath("documents", instancePath, "instance", "contents"));
}

// Elements

/** Deletes an element (tab) from a workspace. */
export async function deleteElement(api: Api, elementPath: ElementPath): Promise<void> {
    assertWorkspace(elementPath);
    await api.delete(apiPath("elements", elementPath, "element"));
}

/** Fetches an element's (a Part Studio's or an assembly's) configuration inputs, as Onshape stores them. */
export function getConfiguration(api: Api, elementPath: ElementPath): Promise<any> {
    return api.get(apiPath("elements", elementPath, "element", "configuration"));
}

/** Replaces an element's configuration inputs. See https://onshape-public.github.io/docs/api-adv/configs/. */
export function updateConfiguration(api: Api, elementPath: ElementPath, configuration: unknown): Promise<any> {
    assertWorkspace(elementPath);
    return api.post(apiPath("elements", elementPath, "element", "configuration"), configuration);
}

// Feature Studios

/** Fetches the code in a Feature Studio. */
export function getContents(api: Api, featureStudioPath: ElementPath): Promise<FeatureStudioContents> {
    return api.get(apiPath("featurestudios", featureStudioPath, "element"));
}

/** Replaces the code in a Feature Studio. */
export function updateContents(api: Api, featureStudioPath: ElementPath, code: string): Promise<FeatureStudioContents> {
    assertWorkspace(featureStudioPath);
    return api.post(apiPath("featurestudios", featureStudioPath, "element"), { contents: code });
}

/** Creates a Feature Studio at the top level of a document. */
export function createFeatureStudio(api: Api, workspacePath: InstancePath, studioName: string): Promise<FeatureStudioInfo> {
    assertWorkspace(workspacePath);
    return api.post(apiPath("featurestudios", workspacePath, "instance"), { name: studioName });
}

/** Fetches the specs of the custom features defined in a Feature Studio. */
export function getFeatureSpecs(api: Api, featureStudioPath: ElementPath): Promise<FeatureSpecs> {
    return api.get(apiPath("featurestudios", featureStudioPath, "element", "featurespecs"));
}

// Metadata

/** Fetches an element's (tab's) metadata: its properties, like its name. Anonymous for public documents. */
export function getElementMetadata(api: Api, elementPath: ElementPath): Promise<any> {
    return api.get(apiPath("metadata", elementPath, "element"), { anonymous: true });
}

/** Updates an element's metadata properties, each a map of `propertyId` and `value`. */
export function updateElementMetadata(api: Api, elementPath: ElementPath, properties: unknown[]): Promise<any> {
    assertWorkspace(elementPath);
    return api.post(apiPath("metadata", elementPath, "element"), { properties });
}

/** Renames an element (tab), through its Name property. Takes 2 calls: the property's id isn't fixed. */
export async function renameElement(api: Api, elementPath: ElementPath, name: string): Promise<void> {
    const metadata = await getElementMetadata(api, elementPath);
    const property = (metadata.properties ?? []).find(
        (property: any) => property.name === "Name" && (property.editable ?? true)
    );
    if (property === undefined) throw new Error(`Element ${elementPath.elementId} has no editable Name property.`);
    await updateElementMetadata(api, elementPath, [{ propertyId: property.propertyId, value: name }]);
}

// Part Studios

/** A Part Studio's feature list: its `features`, and the `sourceMicroversion` they're at. Anonymous for public documents. */
export function getFeatures(api: Api, partStudioPath: ElementPath): Promise<any> {
    return api.get(apiPath("partstudios", partStudioPath, "element", "features"), { anonymous: true });
}

/** Replaces a feature (by its `featureId`) in a Part Studio, as it was at sourceMicroversion. */
export function updateFeature(api: Api, partStudioPath: ElementPath, feature: any, sourceMicroversion: string): Promise<any> {
    assertWorkspace(partStudioPath);
    return api.post(apiPath("partstudios", partStudioPath, "element", `features/featureid/${feature.featureId}`), {
        btType: "BTFeatureDefinitionCall-1406",
        feature,
        sourceMicroversion
    });
}

/** Deletes a feature from a Part Studio. */
export async function deleteFeature(api: Api, partStudioPath: ElementPath, featureId: string): Promise<void> {
    assertWorkspace(partStudioPath);
    await api.delete(apiPath("partstudios", partStudioPath, "element", `features/featureid/${featureId}`));
}

/** Creates an empty Part Studio at the top level of a document; answers its element, with its `id`. */
export function createPartStudio(api: Api, workspacePath: InstancePath, name: string): Promise<any> {
    assertWorkspace(workspacePath);
    return api.post(apiPath("partstudios", workspacePath, "instance"), { name });
}

/** Adds a feature at the end of a Part Studio's feature list; answers it with its `featureState`. */
export function addFeature(api: Api, partStudioPath: ElementPath, feature: unknown): Promise<any> {
    assertWorkspace(partStudioPath);
    return api.post(apiPath("partstudios", partStudioPath, "element", "features"), {
        btType: "BTFeatureDefinitionCall-1406",
        feature
    });
}

// Versions

/**
 * A document's versions, in chronological order, oldest ("Start") first.
 *
 * @param limit The most versions to return; 0 for all.
 */
export function getVersions(api: Api, documentPath: DocumentPath, offset = 0, limit = 0): Promise<VersionInfo[]> {
    const query: Record<string, number> = { offset };
    if (limit > 0) query.limit = limit;
    return api.get(apiPath("documents", documentPath, "document", "versions"), { query });
}

export async function getLatestVersion(api: Api, documentPath: DocumentPath): Promise<VersionInfo> {
    const versions = await getVersions(api, documentPath);
    return versions[versions.length - 1]!;
}

/** Creates a new version of a document from a given instance. */
export function createVersion(
    api: Api,
    instancePath: InstancePath,
    versionName: string,
    description: string
): Promise<VersionInfo> {
    const body = { name: versionName, description, ...instancePath.asInstance().toApiObject() };
    return api.post(apiPath("documents", instancePath, "document", "versions"), body);
}

/** The name of the latest version of the Onshape std. */
export async function getLatestStdVersion(api: Api): Promise<string> {
    const response = await getLatestVersion(api, STD_PATH);
    const number = extractVersionNumber(response.name);
    if (number === null) throw new Error("Failed to parse Onshape std version: " + response.name);
    return number;
}

/** The names of all versions of the Onshape std, oldest first. */
export async function getStdVersions(api: Api): Promise<string[]> {
    // Omit "Start" version
    const versions = (await getVersions(api, STD_PATH)).slice(1);
    return versions.map((version) => extractVersionNumber(version.name)).filter((n): n is string => n !== null);
}

function extractVersionNumber(versionName: string): string | null {
    const match = /^(\d+)\.0$/.exec(versionName);
    return match ? match[1]! : null;
}

// Workspaces

/** A document's workspaces (its branches), main included. */
export function getWorkspaces(
    api: Api,
    documentPath: DocumentPath,
    options: RequestOptions = {}
): Promise<WorkspaceInfo[]> {
    return api.get(apiPath("documents", documentPath, "document", "workspaces"), options);
}

/**
 * Branches a new workspace from a microversion of another, making no version. The body names the source workspace and
 * microversion, which `BTVersionOrWorkspaceParams` documents; that Onshape branches from them is unverified.
 */
export function branchWorkspace(
    api: Api,
    documentPath: DocumentPath,
    workspaceId: string,
    microversionId: string,
    name: string
): Promise<WorkspaceInfo> {
    return api.post(apiPath("documents", documentPath, "document", "workspaces"), { name, workspaceId, microversionId });
}

/** Branches a new workspace from a version, as Onshape's UI branches only from versions. */
export function createWorkspace(
    api: Api,
    documentPath: DocumentPath,
    versionId: string,
    name: string,
    description = ""
): Promise<WorkspaceInfo> {
    return api.post(apiPath("documents", documentPath, "document", "workspaces"), { name, versionId, description });
}

/** Deletes a workspace (a branch) and its history; versions made from it stay. */
export async function deleteWorkspace(api: Api, workspacePath: InstancePath): Promise<void> {
    await api.delete(
        apiPath("documents", new DocumentPath(workspacePath.documentId), "document", `workspaces/${workspacePath.instanceId}`)
    );
}

/**
 * Merges a workspace of the same document into `target`, a workspace.
 *
 * @param strategy For tabs changed in both since they branched: `MERGE` merges Part Studios and
 *   assemblies, `REPLACE` takes the source's, and `KEEP` the target's.
 */
export function mergeIntoWorkspace(
    api: Api,
    target: InstancePath,
    sourceWorkspaceId: string,
    strategy: MergeStrategy = MergeStrategy.MERGE
): Promise<MergeInfo> {
    return api.post(
        apiPath("documents", new DocumentPath(target.documentId), "document", `workspaces/${target.instanceId}/merge`, {
            skipDocumentD: true
        }),
        { type: "workspace", id: sourceWorkspaceId, defaultMergeStrategy: strategy }
    );
}
