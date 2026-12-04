/**
 * One function per Onshape endpoint the app calls about the emulated
 * document, each building Onshape's response from `document.ts`. A write
 * answers as Onshape would and changes nothing.
 */
import { HttpStatus } from "http-status-ts";
import { type Selection } from "../../../features/configurations/contract";
import {
    decodeConfiguration,
    encodeConfiguration
} from "../../../features/configurations/utils";
import { DECLARED_SCAN } from "../../../features/auto-assembly/part-scan";
import { HOLE_SCAN } from "../../../features/auto-assembly/scan";
import { type OnshapeCall } from "../client";
import { type OnshapeWebhookInfo } from "../endpoints/webhooks";
import { OnshapePermission } from "../endpoints/permissions";
import { toTranslation } from "../objects/transform";
import { type ElementPath, type InstancePath } from "../path";
import {
    OnshapeFolderEntryType,
    OnshapeOwnerType,
    type OnshapeAssemblyDefinition,
    type OnshapeAssemblyFeatureList,
    type OnshapeBom,
    type OnshapeBomRow,
    type OnshapeBoundingBox,
    type OnshapeConfigurationResponse,
    type OnshapeCreatedFeature,
    type OnshapeDocumentContents,
    type OnshapeDocumentInfo,
    type OnshapeElement,
    type OnshapeExternalReferences,
    type OnshapeFeatureListResponse,
    type OnshapeFeatureScriptResponse,
    type OnshapeFeatureScriptValue,
    type OnshapeInsertables,
    type OnshapeInsertInstancesResponse,
    type OnshapeMetadataObject,
    type OnshapePart,
    type OnshapeVersionInfo,
    type OnshapeWorkspaceInfo
} from "../types";
import {
    CHANGES_SINCE_VERSION,
    CONFIGURATION,
    DOCUMENT_NAME,
    EMULATED_USER_ID,
    type EmulatedInstance,
    type EmulatedTab,
    INSTANCES,
    massOf,
    materialName,
    PART_STUDIO,
    PARTS,
    TABS,
    VERSIONS
} from "./document";
import { EMULATED_DOCUMENT, emulatedId } from "./ids";

/** What a function answers: Onshape's JSON, or a status alone for a refusal. */
export type Answer = { json: unknown } | { status: number };

const WORKSPACE: OnshapeWorkspaceInfo = {
    id: EMULATED_DOCUMENT.workspaceId,
    name: "Main"
};

const PERMISSIONS = [
    OnshapePermission.READ,
    OnshapePermission.WRITE,
    OnshapePermission.LINK
];

const NOT_FOUND: Answer = { status: HttpStatus.NOT_FOUND };

/** Ids Onshape would mint for what a write makes; never one of the emulated document's own. */
function newId(): string {
    return crypto.randomUUID().replaceAll("-", "").slice(0, 24);
}

export function isInstance(path: InstancePath): boolean {
    if (path.documentId !== EMULATED_DOCUMENT.documentId) return false;
    switch (path.instanceType) {
        case "w":
            return path.instanceId === WORKSPACE.id;
        case "v":
            return VERSIONS.some((version) => version.id === path.instanceId);
        case "m":
            return true;
    }
}

export function findTab(path: ElementPath): EmulatedTab | undefined {
    return isInstance(path)
        ? TABS.find((tab) => tab.id === path.elementId)
        : undefined;
}

/** The configuration a query names. */
function selectionOf(call: OnshapeCall): Selection {
    return decodeConfiguration(call.query.get("configuration") ?? "");
}

// === documents ===

export function getDocument(): OnshapeDocumentInfo {
    return {
        id: EMULATED_DOCUMENT.documentId,
        name: DOCUMENT_NAME,
        public: false,
        defaultWorkspace: { id: WORKSPACE.id },
        permissionSet: PERMISSIONS,
        owner: { id: EMULATED_USER_ID, type: OnshapeOwnerType.USER }
    };
}

export function getPermissions(): OnshapePermission[] {
    return PERMISSIONS;
}

export function getWorkspaces(): OnshapeWorkspaceInfo[] {
    return [WORKSPACE];
}

function toVersionInfo(version: {
    id: string;
    name: string;
    createdAt: string;
}): OnshapeVersionInfo {
    return { ...version, creator: { id: EMULATED_USER_ID } };
}

export function getVersions(): OnshapeVersionInfo[] {
    return VERSIONS.map(toVersionInfo);
}

export function getVersion(versionId: string): Answer {
    const version = VERSIONS.find((each) => each.id === versionId);
    return version ? { json: toVersionInfo(version) } : NOT_FOUND;
}

export function createVersion(call: OnshapeCall): OnshapeVersionInfo {
    const body = call.body as { name?: string } | undefined;
    return toVersionInfo({
        id: newId(),
        name: body?.name || `V${VERSIONS.length}`,
        createdAt: new Date().toISOString()
    });
}

export function getElements(call: OnshapeCall): OnshapeElement[] {
    const elementType = call.query.get("elementType");
    return TABS.filter(
        (tab) => !elementType || tab.elementType === elementType
    );
}

export function getContents(): OnshapeDocumentContents {
    return {
        folders: {
            btType: OnshapeFolderEntryType.GROUP,
            groups: TABS.map((tab) => ({
                btType: OnshapeFolderEntryType.ELEMENT,
                elementId: tab.id
            }))
        },
        elements: TABS
    };
}

export function getUnitInfo(): unknown {
    return {
        defaultUnits: {
            units: [
                { key: "LENGTH", value: "inch" },
                { key: "ANGLE", value: "degree" },
                { key: "MASS", value: "pound" }
            ]
        },
        unitsDisplayPrecision: { inch: 3, degree: 2, pound: 3 }
    };
}

export function getInsertables(
    call: OnshapeCall,
    path: InstancePath
): OnshapeInsertables {
    return {
        items: call.query.has("elementId")
            ? [{ predictableThumbnailId: emulatedId("701") }]
            : [],
        ...(path.instanceType === "w"
            ? { changesSinceVersionSave: CHANGES_SINCE_VERSION }
            : {})
    };
}

/** The emulated document references no other. */
export function getExternalReferences(): OnshapeExternalReferences {
    return { elementExternalReferences: {}, latestVersions: [] };
}

// === elements ===

export function getConfiguration(
    tab: EmulatedTab
): OnshapeConfigurationResponse {
    return tab === PART_STUDIO
        ? CONFIGURATION
        : { btType: CONFIGURATION.btType, configurationParameters: [] };
}

export function getMetadata(tab: EmulatedTab): OnshapeMetadataObject {
    return {
        properties: [
            { name: "Name", value: tab.name },
            { name: "Part number", value: "" }
        ]
    };
}

// === part studios ===

export function getParts(call: OnshapeCall): OnshapePart[] {
    const selection = selectionOf(call);
    return PARTS.map((part) => ({
        partId: part.partId,
        name: part.name,
        partNumber: part.partNumber,
        bodyType: "solid",
        material: { displayName: materialName(selection) }
    }));
}

export function getPartStudioFeatures(): OnshapeFeatureListResponse {
    const features = PARTS.map((part, index) => ({
        featureType: "extrude",
        featureId: `Femu${index}`,
        name: part.name,
        suppressed: false
    }));
    return {
        features,
        featureStates: Object.fromEntries(
            features.map((feature) => [
                feature.featureId,
                { featureStatus: "OK" as const }
            ])
        )
    };
}

/** Onshape's encoding of a FeatureScript value, as `decodeFeatureScriptValue` reads it. */
function toFeatureScriptValue(value: unknown): OnshapeFeatureScriptValue {
    if (Array.isArray(value)) {
        return {
            btType: "BTFSValueArray-1499",
            value: value.map(toFeatureScriptValue)
        };
    }
    switch (typeof value) {
        case "undefined":
            return { btType: "BTFSValueUndefined-2003" };
        case "string":
            return { btType: "BTFSValueString-1422", value };
        case "number":
            return { btType: "BTFSValueNumber-772", value };
        case "boolean":
            return { btType: "BTFSValueBoolean-1195", value };
        default:
            return {
                btType: "BTFSValueMap-2062",
                value: Object.entries(value as object).map(([key, each]) => ({
                    key: toFeatureScriptValue(key),
                    value: toFeatureScriptValue(each)
                }))
            };
    }
}

/** The scans Auto Assembly runs: the emulated parts have no holes and declare nothing. */
export function evaluateFeatureScript(call: OnshapeCall): Answer | undefined {
    const script = (call.body as { script?: string } | undefined)?.script ?? "";
    let result: unknown;
    if (script.includes(HOLE_SCAN)) {
        result = {
            parts: Object.fromEntries(
                PARTS.map((part) => [part.partId, { holes: [] }])
            ),
            circles: [],
            planes: []
        };
    } else if (script === DECLARED_SCAN) {
        result = { connectors: [] };
    } else {
        return undefined;
    }
    return {
        json: {
            result: toFeatureScriptValue(result),
            notices: []
        } satisfies OnshapeFeatureScriptResponse
    };
}

export function addFeature(call: OnshapeCall): OnshapeCreatedFeature {
    const feature = (call.body as { feature?: object } | undefined)?.feature;
    return { feature: { ...feature, featureId: newId() } };
}

// === assemblies ===

function toAssemblyInstance(instance: EmulatedInstance) {
    const configuration = encodeConfiguration(instance.selection);
    return {
        id: instance.id,
        type: "Part",
        documentId: EMULATED_DOCUMENT.documentId,
        elementId: PART_STUDIO.id,
        partId: instance.part.partId,
        configuration,
        fullConfiguration: configuration,
        documentMicroversion: PART_STUDIO.microversionId
    };
}

export function getAssembly(): OnshapeAssemblyDefinition {
    return {
        rootAssembly: {
            features: [],
            instances: INSTANCES.map(toAssemblyInstance),
            occurrences: INSTANCES.map((instance) => ({
                path: [instance.id],
                transform: toTranslation([instance.x, 0, 0])
            }))
        },
        parts: INSTANCES.map((instance) => ({
            ...toAssemblyInstance(instance),
            mateConnectors: []
        })),
        subAssemblies: []
    };
}

/** One row per part and configuration, as Onshape's BOM groups them. */
export function getBom(): OnshapeBom {
    const rows = new Map<string, OnshapeBomRow>();
    for (const instance of INSTANCES) {
        const configuration = encodeConfiguration(instance.selection);
        const key = `${instance.part.partId}|${configuration}`;
        const row = rows.get(key);
        if (row) {
            const values = row.headerIdToValue ?? {};
            values.quantity = Number(values.quantity) + 1;
            (row.relatedOccurrences as string[]).push(instance.id);
            continue;
        }
        rows.set(key, {
            rowId: `row-${rows.size}`,
            indentLevel: 0,
            itemSource: {
                documentId: EMULATED_DOCUMENT.documentId,
                elementId: PART_STUDIO.id,
                partId: instance.part.partId,
                wvmType: "w",
                wvmId: WORKSPACE.id,
                configuration,
                fullConfiguration: configuration
            },
            headerIdToValue: {
                name: instance.part.name,
                quantity: 1,
                partNumber: instance.part.partNumber,
                material: materialName(instance.selection),
                mass: {
                    value: massOf(instance.part, instance.selection),
                    unit: "kg"
                }
            },
            relatedOccurrences: [instance.id]
        });
    }
    return {
        headers: [
            { id: "name", name: "Name", propertyName: "name" },
            { id: "quantity", name: "Quantity", propertyName: "quantity" },
            {
                id: "partNumber",
                name: "Part number",
                propertyName: "partNumber"
            },
            { id: "material", name: "Material", propertyName: "material" },
            { id: "mass", name: "Mass", propertyName: "mass" }
        ],
        rows: [...rows.values()]
    };
}

export function getBoundingBox(): OnshapeBoundingBox {
    const xs = INSTANCES.map((instance) => instance.x);
    return {
        lowX: Math.min(...xs) - 0.05,
        lowY: -0.05,
        lowZ: -0.05,
        highX: Math.max(...xs) + 0.05,
        highY: 0.05,
        highZ: 0.05
    };
}

/** Each group's instances get a new instance id apiece, none of them kept. */
export function insertInstances(
    call: OnshapeCall
): OnshapeInsertInstancesResponse {
    const body = call.body as
        | { transformGroups?: { instances?: unknown[] }[] }
        | undefined;
    return {
        insertInstanceResponses: (body?.transformGroups ?? []).map((group) => ({
            occurrences: (group.instances ?? []).map(() => ({
                path: [newId()]
            }))
        }))
    };
}

export function getAssemblyFeatures(): OnshapeAssemblyFeatureList {
    return { features: [] };
}

// === webhooks ===

const WEBHOOK_ID = emulatedId("f10");

/** A webhook on the emulated document, which never fires. */
export function createWebhook(call: OnshapeCall): OnshapeWebhookInfo {
    const body = call.body as { url?: string; events?: string[] } | undefined;
    return { id: WEBHOOK_ID, url: body?.url ?? "", events: body?.events ?? [] };
}

export function getWebhook(): OnshapeWebhookInfo {
    return { id: WEBHOOK_ID, url: "", events: [] };
}
