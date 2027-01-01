/**
 * The assembly, as Auto Assembly sees it: each part occurrence with where it
 * sits and the Part Studio edit it's from, and the scans' holes and circular edges
 * moved into the assembly's coordinates. Pure.
 */
import { type ElementPath } from "../../lib/onshape/path";
import {
    type OnshapeAssemblyDefinition,
    type OnshapeAssemblyInstance
} from "../../lib/onshape/types";
import { type StudioLocation } from "../generated-parts/studios";
import { SelectedEntityType, type SelectedEntity } from "./contract";
import { transformDirection, transformPoint, type Vec3 } from "./geometry";
import {
    type AssemblyCircularEdge,
    type AssemblyHole,
    type PlacedScrew
} from "./planner";
import {
    type ScannedCircularEdge,
    type ScannedPlane,
    type ScannedHole,
    type StudioSelection,
    type StudioSource
} from "./scan";

export interface PartOccurrence {
    path: string[];
    transform: number[];
    partId: string;
    documentId: string;
    elementId: string;
    isStandardContent: boolean;
    source: StudioSource;
}

/** A tab's microversions in the assembly's own workspace, by element id. */
export type ElementMicroversions = Map<string, string>;

/** Which tab, configuration and edit an instance is of: what its entry in a definition's flattened lists has too. */
export function definitionKey(instance: {
    documentId?: string;
    elementId?: string;
    configuration?: string;
    fullConfiguration?: string;
    documentMicroversion?: string;
}): string {
    return [
        instance.documentId,
        instance.elementId,
        instance.fullConfiguration ?? instance.configuration ?? "",
        instance.documentMicroversion
    ].join("|");
}

/** Whether a part comes from the assembly's own workspace, and so is pinned by its tab's microversion. */
export function isLocal(
    instance: OnshapeAssemblyInstance,
    assembly: ElementPath
): boolean {
    return (
        instance.documentVersion === undefined &&
        instance.documentId === assembly.documentId &&
        assembly.instanceType === "w"
    );
}

/** The Part Studio edit a part instance is from. */
export function toStudioSource(
    instance: OnshapeAssemblyInstance,
    assembly: ElementPath,
    microversions: ElementMicroversions
): StudioSource | undefined {
    const { documentId, elementId } = instance;
    if (!documentId || !elementId) {
        return undefined;
    }
    const configuration = instance.configuration || undefined;
    const pinnedConfiguration =
        instance.fullConfiguration ?? instance.configuration ?? "";
    if (instance.documentVersion) {
        return {
            path: {
                documentId,
                instanceType: "v",
                instanceId: instance.documentVersion,
                elementId
            },
            configuration,
            key: `${documentId}|v|${instance.documentVersion}|${elementId}|${pinnedConfiguration}`
        };
    }
    if (isLocal(instance, assembly)) {
        const microversion = microversions.get(elementId);
        if (!microversion) {
            return undefined;
        }
        return {
            path: { ...assembly, elementId },
            configuration,
            elementMicroversionId: microversion,
            key: `${documentId}|e|${microversion}|${elementId}|${pinnedConfiguration}`
        };
    }
    if (!instance.documentMicroversion) {
        return undefined;
    }
    return {
        path: {
            documentId,
            instanceType: "m",
            instanceId: instance.documentMicroversion,
            elementId
        },
        configuration,
        key: `${documentId}|m|${instance.documentMicroversion}|${elementId}|${pinnedConfiguration}`
    };
}

/** Every part occurrence, through subassemblies, with the edit it's from. */
export function partOccurrences(
    definition: OnshapeAssemblyDefinition,
    assembly: ElementPath,
    microversions: ElementMicroversions
): PartOccurrence[] {
    const subassemblies = new Map(
        definition.subAssemblies.map((sub) => [
            definitionKey(sub),
            sub.instances ?? []
        ])
    );
    const occurrences: PartOccurrence[] = [];
    for (const occurrence of definition.rootAssembly.occurrences ?? []) {
        let instances = definition.rootAssembly.instances;
        let instance: OnshapeAssemblyInstance | undefined;
        for (const [index, id] of occurrence.path.entries()) {
            instance = instances.find((each) => each.id === id);
            if (!instance || index === occurrence.path.length - 1) {
                break;
            }
            instances = subassemblies.get(definitionKey(instance)) ?? [];
        }
        if (instance?.type !== "Part" || !instance.partId) {
            continue;
        }
        const source = toStudioSource(instance, assembly, microversions);
        if (!source) {
            continue;
        }
        occurrences.push({
            path: occurrence.path,
            transform: occurrence.transform,
            partId: instance.partId,
            documentId: instance.documentId ?? "",
            elementId: instance.elementId ?? "",
            isStandardContent: instance.isStandardContent ?? false,
            source
        });
    }
    return occurrences;
}

export function pathKey(path: string[]): string {
    return path.join("/");
}

/** Whether an occurrence is one of Auto Assembly's own parts, from any release of a studio. */
export function isFromStudio(
    occurrence: { documentId?: string; elementId?: string },
    location: StudioLocation | undefined
): boolean {
    return (
        location !== undefined &&
        occurrence.documentId === location.documentId &&
        (occurrence.elementId === location.elementId ||
            (location.formerElementIds ?? []).some(
                (former) => former === occurrence.elementId
            ))
    );
}

/** A library part's origin and Z axis in the assembly. */
export function placedScrew(occurrence: PartOccurrence): PlacedScrew {
    return {
        origin: transformPoint(occurrence.transform, [0, 0, 0]),
        axis: transformDirection(occurrence.transform, [0, 0, 1])
    };
}

/** The screws and rivets already placed, from these studios: each one's origin and axis in the assembly. */
export function placedScrews(
    occurrences: PartOccurrence[],
    ...studios: (StudioLocation | undefined)[]
): PlacedScrew[] {
    return occurrences
        .filter((occurrence) =>
            studios.some((studio) => isFromStudio(occurrence, studio))
        )
        .map(placedScrew);
}

/** What's picked in each studio, by its source's key. */
export function selectionsByStudio(
    entities: SelectedEntity[],
    occurrences: Map<string, PartOccurrence>,
    /** Planar faces to stop at, scanned for their planes. */
    planes: SelectedEntity[] = []
): Map<string, StudioSelection> {
    const selections = new Map<string, StudioSelection>();
    const picks = [
        ...entities.map((entity) => ({ entity, isPlane: false })),
        ...planes.map((entity) => ({ entity, isPlane: true }))
    ];
    for (const { entity, isPlane } of picks) {
        const occurrence = occurrences.get(pathKey(entity.occurrencePath));
        if (!occurrence) {
            continue;
        }
        const selection = selections.get(occurrence.source.key) ?? {
            edges: [],
            faces: [],
            planes: []
        };
        const ids = isPlane
            ? selection.planes
            : entity.entityType === SelectedEntityType.EDGE
              ? selection.edges
              : selection.faces;
        if (!ids.includes(entity.entityId)) {
            ids.push(entity.entityId);
        }
        selections.set(occurrence.source.key, selection);
    }
    return selections;
}

/**
 * The circular edges a studio's scan found for the entities picked in it, one per
 * occurrence each was picked in, moved into the assembly.
 */
export function toAssemblyCircularEdges(
    scanned: ScannedCircularEdge[],
    entities: SelectedEntity[],
    occurrences: Map<string, PartOccurrence>
): AssemblyCircularEdge[] {
    const circularEdges: AssemblyCircularEdge[] = [];
    for (const entity of entities) {
        const occurrence = occurrences.get(pathKey(entity.occurrencePath));
        if (!occurrence) {
            continue;
        }
        const matching = scanned.filter((circularEdge) =>
            entity.entityType === SelectedEntityType.EDGE
                ? circularEdge.id === entity.entityId &&
                  circularEdge.faceId === undefined
                : circularEdge.faceId === entity.entityId
        );
        for (const circularEdge of matching) {
            if (circularEdge.partId !== occurrence.partId) {
                continue;
            }
            circularEdges.push({
                key: `${pathKey(occurrence.path)}|${circularEdge.id}`,
                occurrencePath: occurrence.path,
                edgeId: circularEdge.id,
                center: transformPoint(
                    occurrence.transform,
                    circularEdge.center
                ),
                normal: transformDirection(
                    occurrence.transform,
                    circularEdge.normal
                ),
                radius: circularEdge.radius,
                ...(entity.entityType === SelectedEntityType.FACE
                    ? { isFromFace: true }
                    : {})
            });
        }
    }
    return circularEdges;
}

/** A plane in the assembly: a point on it and its unit normal. */
export interface AssemblyPlane {
    point: Vec3;
    normal: Vec3;
}

/** The plane of a planar face picked to stop at, moved into the assembly; none when its scan found none. */
export function toAssemblyPlane(
    scanned: ScannedPlane[],
    entity: SelectedEntity,
    occurrences: Map<string, PartOccurrence>
): AssemblyPlane | undefined {
    const occurrence = occurrences.get(pathKey(entity.occurrencePath));
    const plane = scanned.find(
        (each) =>
            each.id === entity.entityId && each.partId === occurrence?.partId
    );
    if (!occurrence || !plane) {
        return undefined;
    }
    return {
        point: transformPoint(occurrence.transform, plane.origin),
        normal: transformDirection(occurrence.transform, plane.normal)
    };
}

/** A part's holes, moved into the assembly. */
export function toAssemblyHoles(
    holes: ScannedHole[],
    occurrence: PartOccurrence
): AssemblyHole[] {
    return holes.map((hole) => {
        const origin: Vec3 = transformPoint(occurrence.transform, hole.origin);
        return {
            occurrencePath: occurrence.path,
            origin,
            direction: transformDirection(occurrence.transform, hole.direction),
            radius: hole.radius,
            start: hole.start,
            end: hole.end,
            closedAtStart: hole.closedAtStart,
            closedAtEnd: hole.closedAtEnd,
            threaded: hole.threaded,
            ...(hole.majorDiameter !== undefined
                ? { majorDiameter: hole.majorDiameter }
                : {}),
            ...(hole.countersunk ? { countersunk: true } : {}),
            edges: hole.edges
        };
    });
}

/** Circular edges, less those keyed in `excluded`, each once. */
export function withoutExcluded(
    circularEdges: AssemblyCircularEdge[],
    excluded: AssemblyCircularEdge[]
): AssemblyCircularEdge[] {
    const left = new Set(excluded.map((circularEdge) => circularEdge.key));
    const seen = new Set<string>();
    return circularEdges.filter((circularEdge) => {
        if (left.has(circularEdge.key) || seen.has(circularEdge.key)) {
            return false;
        }
        seen.add(circularEdge.key);
        return true;
    });
}
