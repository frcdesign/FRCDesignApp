/** Indexes an assembly's holes: reads it and scans its Part Studios for everything the planner needs. */
import { createLimiter } from "../../lib/limiter";
import { type OnshapeApi } from "../../lib/onshape/client";
import { type ElementPath } from "../../lib/onshape/path";
import {
    type AssemblyPlane,
    isFromStudio,
    partOccurrences,
    pathKey,
    placedScrew,
    placedScrews,
    selectionsByStudio,
    toAssemblyCircularEdges,
    toAssemblyHoles,
    toAssemblyPlane,
    withoutExcluded,
    type PartOccurrence
} from "./assembly";
import {
    FastenerKind,
    type FastenerSet,
    type StackKind,
    studioOf
} from "./studios";
import {
    type ExistingScrew,
    type FastenerOptions,
    FastenerType,
    HoleStatus,
    type PlannedHole,
    type SelectedEntity,
    SelectedEntityType
} from "./contract";
import {
    type AssemblyCircularEdge,
    type AssemblyHole,
    type PlacedScrew
} from "./planner";
import { type Selection } from "../configurations/contract";
import { decodeConfiguration } from "../configurations/utils";
import { scanStudio, type StudioScan } from "./scan";
import {
    type AssemblyRead,
    assemblyInstances,
    readAssembly
} from "./assembly-read";
import { pickKey } from "./picked";
import {
    type Replacement,
    screwLength,
    seatEdge,
    stackParts,
    stackRoles
} from "./replace";

/** Part Studios evaluated at once: each is one Onshape call, and an assembly can have dozens. */
const SCAN_CONCURRENCY = 6;

export interface IndexedHoles {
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
    /** The first screw to replace and what's on it, their studios' defaults filled in. */
    firstScrew?: ExistingScrew;
    /** The first rivet to replace, its studio's defaults filled in. */
    firstRivet?: Selection;
}

/** The library fasteners a run takes out and plans again: screws, with their stacks, or rivets. */
export interface Replaced {
    kind: FastenerKind.SCREW | FastenerKind.RIVET;
    /** Picks on the fasteners. */
    picks: SelectedEntity[];
}

const NOTHING_REPLACED: Replaced = { kind: FastenerKind.SCREW, picks: [] };

/** What a request's `replaced` picks are on: the fastener its options put in. */
export function replacedOf(request: {
    replaced: SelectedEntity[];
    options?: FastenerOptions;
}): Replaced {
    return {
        kind:
            request.options?.fastener === FastenerType.RIVET
                ? FastenerKind.RIVET
                : FastenerKind.SCREW,
        picks: request.replaced
    };
}

/** Which holes are fastened from their far end. */
export interface Flips {
    /** Circular edges picked to flip. */
    flipped: SelectedEntity[];
    /** Every screw to replace goes in from the other end of its holes. */
    flipScrews: boolean;
}

function isFastener(
    occurrence: PartOccurrence,
    fasteners: FastenerSet | undefined
): boolean {
    return Object.values(FastenerKind).some((kind) =>
        isFromStudio(occurrence, fasteners?.studios[kind]?.location)
    );
}

/** What an index is for, which decides what it reads. */
export enum IndexScope {
    /** Planning: every Part Studio's holes, at the assembly as it is now. */
    PLAN = "plan",
    /**
     * The picks' circular edges alone, as insert and fasten needs them: only
     * the Part Studios picked in are scanned, at the last assembly read that
     * has every pick.
     */
    PICKS = "picks"
}

interface IndexRequest {
    targets: SelectedEntity[];
    excluded: SelectedEntity[];
    fasteners: FastenerSet | undefined;
    replaced: Replaced;
    stopFace?: SelectedEntity;
    flips: Flips;
    scope: IndexScope;
}

export async function indexHoles(
    client: OnshapeApi,
    kv: KVNamespace,
    assembly: ElementPath,
    targets: SelectedEntity[],
    excluded: SelectedEntity[],
    // Fasteners already placed, which have no holes to fasten through; none before the library loads them
    fasteners: FastenerSet | undefined,
    replaced: Replaced = NOTHING_REPLACED,
    /** The planar face to stop at, scanned for its plane. */
    stopFace?: SelectedEntity,
    flips: Flips = { flipped: [], flipScrews: false },
    scope: IndexScope = IndexScope.PLAN
): Promise<IndexedHoles> {
    const request: IndexRequest = {
        targets,
        excluded,
        fasteners,
        replaced,
        stopFace,
        flips,
        scope
    };
    const picks = [...targets, ...excluded];
    const read = await readAssembly(
        client,
        kv,
        assembly,
        scope === IndexScope.PICKS
            ? picks.map((pick) => pick.occurrencePath)
            : undefined
    );
    const indexed = await indexRead(client, kv, assembly, read, request);
    // An earlier edit's configuration can lack a picked entity
    const isResolved = picks.every(
        (pick) => (indexed.pickEdges[pickKey(pick)] ?? []).length > 0
    );
    if (read.isCurrent || isResolved) {
        return indexed;
    }
    return indexRead(
        client,
        kv,
        assembly,
        await readAssembly(client, kv, assembly),
        request
    );
}

async function indexRead(
    client: OnshapeApi,
    kv: KVNamespace,
    assembly: ElementPath,
    { definition, microversions }: AssemblyRead,
    {
        targets,
        excluded,
        fasteners,
        replaced,
        stopFace,
        flips,
        scope
    }: IndexRequest
): Promise<IndexedHoles> {
    const instances = assemblyInstances(definition);
    const occurrences = partOccurrences(definition, assembly, microversions);
    const byPath = new Map(
        occurrences.map((occurrence) => [pathKey(occurrence.path), occurrence])
    );

    // Fasteners and standard content have no holes to fasten through
    const scanned = occurrences.filter(
        (occurrence) =>
            !occurrence.isStandardContent && !isFastener(occurrence, fasteners)
    );
    const stopFaces = stopFace ? [stopFace] : [];
    const selections = selectionsByStudio(
        [...targets, ...excluded],
        byPath,
        stopFaces
    );
    const sources = new Map(
        [
            ...(scope === IndexScope.PLAN ? scanned : []),
            ...byPathValues(byPath, [...targets, ...excluded, ...stopFaces])
        ].map((occurrence) => [occurrence.source.key, occurrence.source])
    );

    const limit = createLimiter(SCAN_CONCURRENCY);
    const scans = new Map<string, StudioScan>(
        await Promise.all(
            [...sources].map(async ([key, source]) => {
                const selection = selections.get(key) ?? {
                    edges: [],
                    faces: [],
                    planes: []
                };
                const scan = await limit(() =>
                    scanStudio(client, kv, source, selection)
                );
                return [key, scan] as const;
            })
        )
    );

    const holes = scanned.flatMap((occurrence) =>
        toAssemblyHoles(
            scans.get(occurrence.source.key)?.parts[occurrence.partId]?.holes ??
                [],
            occurrence
        )
    );
    const circularEdgesOf = (entities: SelectedEntity[]) =>
        [...selections.keys()].flatMap((key) =>
            toAssemblyCircularEdges(
                scans.get(key)?.circles ?? [],
                entities.filter(
                    (entity) =>
                        byPath.get(pathKey(entity.occurrencePath))?.source
                            .key === key
                ),
                byPath
            )
        );

    const pickEdges: Record<string, string[]> = {};
    for (const pick of [...targets, ...excluded]) {
        pickEdges[pickKey(pick)] = circularEdgesOf([pick]).map(
            (circularEdge) => circularEdge.key
        );
    }

    const unfound = targets.flatMap((target): PlannedHole[] => {
        if (pickEdges[pickKey(target)].length > 0) {
            return [];
        }
        const isFound = byPath.has(pathKey(target.occurrencePath));
        if (!isFound) {
            // How Onshape describes an instance we can't walk through is the only record of why
            console.warn("Auto Assembly couldn't resolve a pick", {
                path: target.occurrencePath,
                instances: instances.filter((instance) =>
                    target.occurrencePath.includes(instance.id)
                ),
                subAssemblies: definition.subAssemblies.map((sub) => ({
                    documentId: sub.documentId,
                    elementId: sub.elementId,
                    configuration: sub.configuration,
                    fullConfiguration: sub.fullConfiguration,
                    documentMicroversion: sub.documentMicroversion
                }))
            });
        }
        return [
            {
                key: pickKey(target),
                status: HoleStatus.NO_FIT,
                reason: !isFound
                    ? "Couldn't find this part in the assembly."
                    : target.entityType === SelectedEntityType.EDGE
                      ? "Not a circular edge."
                      : "No circular edges in this face."
            }
        ];
    });

    const isRivet = replaced.kind === FastenerKind.RIVET;
    const replacing = fastenersToReplace(replaced, byPath, fasteners);
    const seats = replacing.parts.flatMap(
        (
            fastener
        ): { fastener: PartOccurrence; seat: AssemblyCircularEdge }[] => {
            const seat =
                fasteners &&
                seatEdge(
                    placedScrew(fastener),
                    holes,
                    // A rivet sits on its hole's edge, with no washer under it
                    isRivet ? 0 : maxWasherThickness(fasteners)
                );
            return seat ? [{ fastener, seat }] : [];
        }
    );
    const seatByPath = new Map(
        seats.map(({ fastener, seat }) => [pathKey(fastener.path), seat.key])
    );
    const seated = new Set(seatByPath.keys());
    const pickedPaths = new Set(
        replacing.parts.map((fastener) => pathKey(fastener.path))
    );
    const unseated: PlannedHole[] = [];
    for (const pick of replaced.picks) {
        const path = pathKey(pick.occurrencePath);
        const seat = seatByPath.get(path);
        if (seat) {
            pickEdges[pickKey(pick)] = [seat];
        } else if (pickedPaths.has(path)) {
            unseated.push({
                key: pickKey(pick),
                status: HoleStatus.NO_FIT,
                reason: isRivet
                    ? "Couldn't find the hole this rivet is in."
                    : "Couldn't find the hole this screw is in."
            });
        }
    }
    const replacements = seats.map(({ fastener, seat }): Replacement => {
        const length =
            fasteners && !isRivet
                ? screwLength(fasteners, fastener)
                : undefined;
        const stack =
            fasteners && length !== undefined
                ? stackParts(fastener, length, occurrences, fasteners)
                : [];
        return {
            key: seat.key,
            // Only top-level instances are deleted, as only they are inserted
            instanceIds: [fastener, ...stack]
                .filter((part) => part.path.length === 1)
                .map((part) => part.path[0])
        };
    });
    const stopOccurrence =
        stopFace && byPath.get(pathKey(stopFace.occurrencePath));
    const stopPlane =
        stopFace &&
        stopOccurrence &&
        toAssemblyPlane(
            scans.get(stopOccurrence.source.key)?.planes ?? [],
            stopFace,
            byPath
        );
    const stopFaceProblem = !stopFace
        ? undefined
        : !stopOccurrence
          ? "Couldn't find this part in the assembly."
          : !stopPlane
            ? "Not a planar face."
            : undefined;
    const flippedKeys = new Set(flips.flipped.map(pickKey));
    const picked = withoutExcluded(
        circularEdgesOf(targets),
        circularEdgesOf(excluded)
    ).map((circularEdge) =>
        targets.some(
            (target) =>
                flippedKeys.has(pickKey(target)) &&
                pickEdges[pickKey(target)].includes(circularEdge.key)
        )
            ? { ...circularEdge, isFlipped: true }
            : circularEdge
    );
    const pickedKeys = new Set(picked.map((circularEdge) => circularEdge.key));
    const first = fasteners && replacing.parts[0];
    const firstScrew =
        first && !isRivet && existingScrew(fasteners, first, occurrences);
    const firstRivet =
        first && isRivet
            ? studioSelection(fasteners, FastenerKind.RIVET, first)
            : undefined;

    return {
        circularEdges: [
            ...picked,
            ...seats
                .map(({ seat }) =>
                    flips.flipScrews ? { ...seat, isFlipped: true } : seat
                )
                .filter((seat) => !pickedKeys.has(seat.key))
        ],
        unfound: [...unfound, ...replacing.unfound, ...unseated],
        holes,
        // A screw being replaced leaves its hole free to plan again
        placed: placedScrews(
            occurrences.filter(
                (occurrence) => !seated.has(pathKey(occurrence.path))
            ),
            fasteners?.studios[FastenerKind.SCREW].location,
            fasteners?.studios[FastenerKind.RIVET]?.location
        ),
        replacements,
        pickEdges,
        ...(stopPlane ? { stopPlane } : {}),
        ...(stopFaceProblem ? { stopFaceProblem } : {}),
        ...(firstScrew ? { firstScrew } : {}),
        ...(firstRivet ? { firstRivet } : {})
    };
}

/** A placed fastener's configuration, each input it leaves out at its studio's default. */
function studioSelection(
    fasteners: FastenerSet,
    kind: FastenerKind,
    occurrence: PartOccurrence
): Selection {
    const chosen = decodeConfiguration(occurrence.source.configuration ?? "");
    return Object.fromEntries(
        studioOf(fasteners, kind).parameters.map((parameter) => [
            parameter.id,
            chosen[parameter.id] ?? parameter.default
        ])
    );
}

/** A screw and the washers and nut on it, as their studios' inputs. */
function existingScrew(
    fasteners: FastenerSet,
    screw: PartOccurrence,
    occurrences: PartOccurrence[]
): ExistingScrew {
    const length = screwLength(fasteners, screw);
    const stack = stackRoles(
        screw,
        length === undefined
            ? []
            : stackParts(screw, length, occurrences, fasteners),
        fasteners
    );
    const selection = (kind: StackKind, part: PartOccurrence | undefined) =>
        part && studioSelection(fasteners, kind, part);
    return {
        screw: studioSelection(fasteners, FastenerKind.SCREW, screw),
        screwWasher: selection(FastenerKind.WASHER, stack.screwWasher),
        nut: selection(FastenerKind.NUT, stack.nut),
        nutWasher: selection(FastenerKind.WASHER, stack.nutWasher)
    };
}

function maxWasherThickness(fasteners: FastenerSet): number {
    return Math.max(
        0,
        ...fasteners.catalog.washers.map((washer) => washer.thickness)
    );
}

const REPLACED_WORDING = {
    [FastenerKind.SCREW]: {
        notOne: "Not a screw from FRCDesignLib's Fasteners group.",
        inSubassembly:
            "This screw is in a subassembly, which Auto Assembly doesn't change."
    },
    [FastenerKind.RIVET]: {
        notOne: "Not a rivet from FRCDesignLib's Fasteners group.",
        inSubassembly:
            "This rivet is in a subassembly, which Auto Assembly doesn't change."
    }
};

/** The library fasteners picked, each once, and why any other pick isn't one. */
function fastenersToReplace(
    { kind, picks }: Replaced,
    byPath: Map<string, PartOccurrence>,
    fasteners: FastenerSet | undefined
): { parts: PartOccurrence[]; unfound: PlannedHole[] } {
    const wording = REPLACED_WORDING[kind];
    const parts = new Map<string, PartOccurrence>();
    const unfound: PlannedHole[] = [];
    for (const pick of picks) {
        const occurrence = byPath.get(pathKey(pick.occurrencePath));
        let reason: string | undefined;
        if (!occurrence) {
            reason = "Couldn't find this part in the assembly.";
        } else if (
            !isFromStudio(occurrence, fasteners?.studios[kind]?.location)
        ) {
            reason = wording.notOne;
        } else if (occurrence.path.length > 1) {
            reason = wording.inSubassembly;
        }
        if (reason || !occurrence) {
            unfound.push({
                key: pickKey(pick),
                status: HoleStatus.NO_FIT,
                reason
            });
            continue;
        }
        parts.set(pathKey(occurrence.path), occurrence);
    }
    return { parts: [...parts.values()], unfound };
}

function byPathValues(
    byPath: Map<string, PartOccurrence>,
    entities: SelectedEntity[]
): PartOccurrence[] {
    return entities.flatMap((entity) => {
        const occurrence = byPath.get(pathKey(entity.occurrencePath));
        return occurrence ? [occurrence] : [];
    });
}
