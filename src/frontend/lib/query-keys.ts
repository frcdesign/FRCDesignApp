import { type EditCheckIn } from "@backend/features/edit-parts/contract";
/** Library-scoped keys hang off {@link libraryQueryKey}, so a refresh invalidates one prefix. */
import { LibraryId } from "@backend/features/library/library-id";
import { FASTENER_LIBRARY } from "@backend/features/auto-assembly/studios";
import {
    assemblyKey,
    type PickCheckIn
} from "@backend/features/auto-assembly/contract";
import type { ReplacementIn } from "@backend/features/replacements/contract";
import { ElementPath, InstancePath } from "@backend/lib/onshape/path";

/** Access is per library; without one, the prefix every library's shares. */
export function accessDataQueryKey(libraryId?: LibraryId) {
    return libraryId ? ["access-data", libraryId] : ["access-data"];
}

export function adminTeamQueryKey(libraryId: LibraryId) {
    return ["admin-team", libraryId];
}

export function holdNewVersionsQueryKey(libraryId: LibraryId) {
    return ["hold-new-versions", libraryId];
}

export function configurationQueryKey(
    insertableId: string,
    microversionId: string
) {
    return ["configuration", insertableId, microversionId];
}

export function unitInfoQueryKey(instancePath: InstancePath | undefined) {
    return ["unit-info", instancePath];
}

export function insertLocationQueryKey(elementPath: ElementPath | undefined) {
    return ["insert-location", elementPath];
}

/** The prefix every library-scoped query extends with its endpoint. */
export function libraryQueryKey(libraryId: LibraryId) {
    return ["library", libraryId];
}

/** Immutable urls; see {@link isVersionedLibraryQuery}. */
const LIBRARY_DATA = "library-data";
const SEARCH_DB = "search-db";
const BUILD_STATUS = "build-status";
const FASTENER_SET = "fastener-set";

export function libraryDataQueryKey(
    libraryId: LibraryId,
    cacheVersion: number
) {
    return [...libraryQueryKey(libraryId), LIBRARY_DATA, cacheVersion];
}

export function searchDbQueryKey(libraryId: LibraryId, cacheVersion: number) {
    return [...libraryQueryKey(libraryId), SEARCH_DB, cacheVersion];
}

export function savedPartsQueryKey(libraryId: LibraryId) {
    return [...libraryQueryKey(libraryId), "saved-parts"];
}

export function recentsQueryKey(libraryId: LibraryId) {
    return [...libraryQueryKey(libraryId), "recents"];
}

export function buildStatusQueryKey(
    libraryId: LibraryId,
    cacheVersion: number
) {
    return [...libraryQueryKey(libraryId), BUILD_STATUS, cacheVersion];
}

/** Whether `queryKey` is one of the version-keyed library queries. */
export function isVersionedLibraryQuery(queryKey: readonly unknown[]): boolean {
    // The name sits where every library key puts it, after the library's id.
    return [LIBRARY_DATA, SEARCH_DB, BUILD_STATUS, FASTENER_SET].includes(
        queryKey[2] as string
    );
}

/** Under the library, so its refresh asks again. */
export function documentChangesQueryKey(
    libraryId: LibraryId,
    documentId: string,
    includeElements?: boolean
) {
    const key = [...libraryQueryKey(libraryId), "document-changes", documentId];
    // Left out, the key is a prefix of the document's queries with and without tabs.
    return includeElements === undefined ? key : [...key, includeElements];
}

/** Under the library, so saves are counted again once it changes. */
export function replacementPreviewQueryKey(
    libraryId: LibraryId,
    replacement: ReplacementIn | undefined
) {
    return [...libraryQueryKey(libraryId), "replacement-preview", replacement];
}

export function jobStatusQueryKey(libraryId: LibraryId) {
    return [...libraryQueryKey(libraryId), "job-status"];
}

/** Inserting cancels everything under this prefix. */
const RENDER = "thumbnail";

export function renderQueryPrefix() {
    return [RENDER];
}

export function renderQueryKey(url: string) {
    return [RENDER, url];
}

/** Bytes already stored, which a row and its hover card read. */
export function storedThumbnailQueryKey(url: string | undefined) {
    return ["storage-thumbnail", url];
}

/**
 * The Version Manager's queries, keyed by the workspace they are about and kept
 * outside the library prefix: a library reload moves nothing here.
 */
export function workspaceLinksQueryKey(workspace: InstancePath | undefined) {
    return ["workspace-links", workspace];
}

/** Under the links' key, so whatever refreshes the list refreshes these with it. */
export function workspaceChangesQueryKey(
    workspace: InstancePath | undefined,
    parent: InstancePath
) {
    return [...workspaceLinksQueryKey(workspace), "changes", parent];
}

/** Under the links' key, so a link added or removed asks for them again. */
export function linkSuggestionsQueryKey(workspace: InstancePath | undefined) {
    return [...workspaceLinksQueryKey(workspace), "suggestions"];
}

export function versionJobQueryKey(workspace: InstancePath | undefined) {
    return ["version-job", workspace];
}

/** The name a push would give the version it cuts here, read from Onshape. */
export function nextVersionNameQueryKey(workspace: InstancePath | undefined) {
    return ["next-version-name", workspace];
}

/** By the assembly's key, so a launch's extra fields don't make a second entry. */
export function prepareHolesQueryKey(assembly: ElementPath) {
    return [
        "auto-assembly-prepare",
        assembly.documentId,
        assembly.instanceId,
        assembly.elementId
    ];
}

/** FRCDesignLib's fasteners at one of its cache versions; undefined until the version is known. */
export function fastenerSetQueryKey(cacheVersion: number | undefined) {
    return [...libraryQueryKey(FASTENER_LIBRARY), FASTENER_SET, cacheVersion];
}

/** The whole body, so a pick or an option changed is a new check. */
export function pickCheckQueryKey(body: PickCheckIn | undefined) {
    return [...pickChecksQueryKey(), body];
}

/** Every pick check, whatever its body. */
export function pickChecksQueryKey() {
    return ["pick-check"];
}

export function editCheckQueryKey(body: EditCheckIn | undefined) {
    return ["edit-check", body];
}

export function assemblyJobQueryKey(assembly: ElementPath | undefined) {
    return ["assembly-job", assembly && assemblyKey(assembly)];
}

export function declaredPartsQueryKey(assembly: ElementPath) {
    return ["declared-parts", assemblyKey(assembly)];
}

/** Every library's cache version and the FeatureScripts', in one query. */
export function versionsQueryKey() {
    return ["versions"];
}

/** Immutable under its version, as a library's data is. */
export function featureScriptsQueryKey(cacheVersion: number) {
    return ["featurescripts", "data", cacheVersion];
}

export function featureScriptFavoritesQueryKey() {
    return ["featurescripts", "favorites"];
}

export function featureScriptStatsQueryKey() {
    return ["featurescripts", "stats"];
}

/** By the path alone, so a launch's extra fields don't make a second entry. */
function assemblyPathKey(assembly: ElementPath | undefined) {
    return (
        assembly && [
            assembly.documentId,
            assembly.instanceType,
            assembly.instanceId,
            assembly.elementId
        ]
    );
}

export function bomReportQueryKey(assembly: ElementPath | undefined) {
    return ["bom-report", assemblyPathKey(assembly)];
}

/** What a report's parts are cut from: read again with each report. */
export function bomCutsQueryKey(
    assembly: ElementPath | undefined,
    reportReadAt: number
) {
    return ["bom-cuts", assemblyPathKey(assembly), reportReadAt];
}

export function massReportQueryKey(assembly: ElementPath | undefined) {
    return ["mass-report", assemblyPathKey(assembly)];
}

/** A generated part's model, by the configuration it renders. */
export function partMeshQueryKey(
    insertableId: string,
    microversionId: string,
    configurationKey: string
) {
    return ["part-mesh", insertableId, microversionId, configurationKey];
}
