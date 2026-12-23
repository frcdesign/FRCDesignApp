/**
 * Auto Assembly's view of the library fasteners, as the library loaded them
 * (`FastenerSet`): each kind's parameters and where it's released, and
 * settling a screw, washer or nut onto what the studios make. A leaf module:
 * the client builds its options from these.
 *
 * A studio shows an input only where it offers a choice, and leaves one with
 * a single option anywhere out (the nut's finish), so a choice's hidden and
 * fixed values come from the catalog, as the feature resolves them.
 */
import {
    type ConfigurationParameter,
    type EnumParameter,
    type PartialSelection,
    ParameterType,
    type Selection
} from "../configurations/contract";
import {
    normalizeSelection,
    partStudioInsertOverrides,
    sameSelection,
    toSelection
} from "../configurations/selection";
import { type StudioLocation } from "../generated-parts/studios";
import { LibraryId } from "../library/library-id";
import { type Catalog } from "./catalog";

/** The library Auto Assembly's FRC fasteners are loaded into. */
export const FASTENER_LIBRARY = LibraryId.FRC_DESIGN_LIB;

export enum FastenerKind {
    SCREW = "screw",
    WASHER = "washer",
    NUT = "nut",
    RIVET = "rivet"
}

/** The kinds in a screw's stack, which every loaded set has. */
export type StackKind = Exclude<FastenerKind, FastenerKind.RIVET>;

export const STACK_KINDS: StackKind[] = [
    FastenerKind.SCREW,
    FastenerKind.WASHER,
    FastenerKind.NUT
];

/** The generated set the fasteners are in. */
export const FASTENERS = "fasteners";

export interface FastenerStudio {
    /** Its tab, loaded as an insertable, whose records name what it makes. */
    insertableId: string;
    parameters: ConfigurationParameter[];
    location: StudioLocation;
    /** What a fasten mate names its mate connector by, as the studio's load found it. */
    mateConnectorId?: string;
    /** What a fasten mate names the connector on its top by, where a screw or nut sits on a washer. */
    topMateConnectorId?: string;
}

/** The fasteners a library loaded: its manifest's catalog, and each kind's studio. */
export interface FastenerSet {
    catalog: Catalog;
    /** A rivet's only once a release with rivets is loaded. */
    studios: Record<StackKind, FastenerStudio> &
        Partial<Record<FastenerKind.RIVET, FastenerStudio>>;
}

/** A kind's studio, which a set has for any part planned from it. */
export function studioOf(set: FastenerSet, kind: FastenerKind): FastenerStudio {
    const studio = set.studios[kind];
    if (!studio) {
        throw new Error(`No ${kind} studio is loaded`);
    }
    return studio;
}

/** Whether the library loaded rivets, so a run can put them in. */
export function hasRivets(set: FastenerSet): boolean {
    return (
        set.studios[FastenerKind.RIVET] !== undefined &&
        set.catalog.rivets.length > 0
    );
}

type HeadKind = FastenerKind.SCREW | FastenerKind.RIVET;

function headsOf(set: FastenerSet, kind: HeadKind) {
    return kind === FastenerKind.RIVET
        ? set.catalog.rivetHeads
        : set.catalog.heads;
}

/** Whether a screw's or rivet's head sits in a countersink, where no washer goes under it. */
export function isCountersunk(
    set: FastenerSet,
    head: string,
    kind: HeadKind = FastenerKind.SCREW
): boolean {
    const sizes = headsOf(set, kind).find((each) => each.id === head)?.sizes;
    return Object.values(sizes ?? {}).some((size) => size.countersunk);
}

/**
 * The head a hole asks for, where `head` isn't one: a countersunk head in a
 * countersink, else the studio's default. Undefined to leave `head` as it is.
 */
export function headForHole(
    set: FastenerSet,
    head: string,
    isHoleCountersunk: boolean,
    kind: HeadKind = FastenerKind.SCREW
): string | undefined {
    if (isCountersunk(set, head, kind) === isHoleCountersunk) {
        return undefined;
    }
    const studioDefault = set.studios[kind]?.parameters.find(
        (parameter) => parameter.id === StudioInput.HEAD
    )?.default;
    const candidates = [
        ...(studioDefault ? [studioDefault] : []),
        ...headsOf(set, kind).map((each) => each.id)
    ];
    return candidates.find(
        (each) => isCountersunk(set, each, kind) === isHoleCountersunk
    );
}

/** The vendor offering every standard length, without part numbers. */
export const GENERIC = "GENERIC";

/** The finish a screw's name leaves out. */
export const STANDARD_FINISH = "BLACK";

/** The studios' parameter ids, which `fastenerTables.ts` names its inputs. */
export enum StudioInput {
    VENDOR = "vendor",
    SIZE = "size",
    HEAD = "head",
    LENGTH = "length",
    /** A screw's, `true` or `false`; hidden, and so false, where a length is only sold one way. */
    FULLY_THREADED = "fullyThreaded",
    TYPE = "type",
    /** A screw's, before its length, and a washer's, after its type. */
    FINISH = "finish",
    /** A rivet's, its body's. */
    MATERIAL = "material",
    /** A rivet's, the thickness it holds together. */
    GRIP = "grip"
}

interface Made {
    inputs: StudioInput[];
    parts: string[][];
}

/** What each kind's feature looks a part up by, in order, and every part made. */
function madeParts(catalog: Catalog): Record<FastenerKind, Made> {
    return {
        [FastenerKind.SCREW]: {
            inputs: [
                StudioInput.VENDOR,
                StudioInput.SIZE,
                StudioInput.HEAD,
                StudioInput.FINISH,
                StudioInput.LENGTH
            ],
            parts: catalog.screws.flatMap((screw) =>
                screw.lengths.map((length) => [
                    screw.vendor,
                    screw.size,
                    screw.head,
                    screw.finish,
                    length.id
                ])
            )
        },
        [FastenerKind.WASHER]: {
            inputs: [
                StudioInput.VENDOR,
                StudioInput.SIZE,
                StudioInput.TYPE,
                StudioInput.FINISH
            ],
            parts: catalog.washers.flatMap((washer) =>
                washer.finishes.map((finish) => [
                    washer.vendor,
                    washer.size,
                    washer.type,
                    finish
                ])
            )
        },
        [FastenerKind.NUT]: {
            inputs: [StudioInput.VENDOR, StudioInput.SIZE, StudioInput.TYPE],
            parts: catalog.nuts.map((nut) => [nut.vendor, nut.size, nut.type])
        },
        [FastenerKind.RIVET]: {
            inputs: [
                StudioInput.VENDOR,
                StudioInput.SIZE,
                StudioInput.HEAD,
                StudioInput.MATERIAL,
                StudioInput.GRIP
            ],
            parts: catalog.rivets.flatMap((rivet) =>
                rivet.grips.map((grip) => [
                    rivet.vendor,
                    rivet.size,
                    rivet.head,
                    rivet.material,
                    grip.id
                ])
            )
        }
    };
}

// Settling runs on every render of the form
const madeByCatalog = new WeakMap<Catalog, Record<FastenerKind, Made>>();

function made(set: FastenerSet, kind: FastenerKind): Made {
    let found = madeByCatalog.get(set.catalog);
    if (!found) {
        found = madeParts(set.catalog);
        madeByCatalog.set(set.catalog, found);
    }
    return found[kind];
}

/**
 * Each value that isn't made, where only one is, set to that one: as the
 * feature looks a part up, since a hidden input keeps whatever it last held.
 */
function resolveMade(
    set: FastenerSet,
    kind: FastenerKind,
    values: Selection
): Selection {
    const { inputs, parts } = made(set, kind);
    const resolved = { ...values };
    let matching = parts;
    inputs.forEach((input, index) => {
        const made = [...new Set(matching.map((part) => part[index]))];
        if (made.length === 1 && !made.includes(resolved[input])) {
            resolved[input] = made[0];
        }
        matching = matching.filter((part) => part[index] === resolved[input]);
    });
    return resolved;
}

/** A choice as its studio allows it: each value one shown with those before it, and the rest the one made. */
function settle(
    set: FastenerSet,
    kind: FastenerKind,
    choice: PartialSelection
): Selection {
    const { parameters } = studioOf(set, kind);
    const values: Selection = {};
    for (const input of made(set, kind).inputs) {
        values[input] = choice[input] ?? "";
    }
    return resolveMade(set, kind, {
        ...values,
        ...normalizeSelection(toSelection(choice, parameters), parameters)
    });
}

export interface ScrewChoice {
    vendor: string;
    size: string;
    head: string;
    finish: string;
    length: string;
    fullyThreaded: string;
}

/** A rivet: its vendor, size, head, material, and grip, which automatic sizing picks for each hole. */
export interface RivetChoice {
    vendor: string;
    size: string;
    head: string;
    material: string;
    grip: string;
}

/** A washer or a nut: its vendor, the screw's size, and its type, and a washer's finish. */
export interface PartChoice {
    vendor: string;
    size: string;
    type: string;
    finish?: string;
}

export function getParameter(
    set: FastenerSet,
    kind: FastenerKind,
    id: StudioInput
): EnumParameter | undefined {
    const parameter = set.studios[kind]?.parameters.find(
        (each) => each.id === id
    );
    return parameter?.type === ParameterType.ENUM ? parameter : undefined;
}

/** A screw as its studio allows it: each choice one shown with those before it. */
export function settleScrew(
    set: FastenerSet,
    choice: PartialSelection
): ScrewChoice {
    return settle(set, FastenerKind.SCREW, choice) as unknown as ScrewChoice;
}

/** A rivet as its studio allows it; undefined when the library loaded none. */
export function settleRivet(
    set: FastenerSet,
    choice: PartialSelection
): RivetChoice | undefined {
    if (!hasRivets(set)) {
        return undefined;
    }
    return settle(set, FastenerKind.RIVET, choice) as unknown as RivetChoice;
}

/** Whether a studio makes a choice, as it's settled. */
export function isMade(
    set: FastenerSet,
    kind: FastenerKind,
    choice: ScrewChoice | PartChoice | RivetChoice
): boolean {
    if (!set.studios[kind]) {
        return false;
    }
    const values: PartialSelection = { ...choice };
    const { inputs, parts } = made(set, kind);
    const part = inputs.map((input) => values[input]);
    return (
        sameSelection(values, settle(set, kind, values)) &&
        parts.some((each) =>
            each.every((value, index) => value === part[index])
        )
    );
}

/** The vendors making a washer or nut in a size, in the catalog's order. */
export function partVendors(
    set: FastenerSet,
    kind: FastenerKind,
    size: string
): string[] {
    const { catalog } = set;
    const parts = kind === FastenerKind.NUT ? catalog.nuts : catalog.washers;
    return catalog.vendors
        .map((vendor) => vendor.id)
        .filter((vendor) =>
            parts.some((part) => part.vendor === vendor && part.size === size)
        );
}

/**
 * A washer or nut for a screw, as its studio allows it: in the screw's size,
 * and from a vendor making it there: the vendor chosen, else a washer's screw's,
 * else Generic, else the first making it. A nut skips the screw's vendor, as
 * some make only thin nylocks.
 * Undefined when nobody makes it in the size.
 */
export function settlePart(
    set: FastenerSet,
    kind: FastenerKind,
    choice: PartialSelection,
    screw: Pick<ScrewChoice, "vendor" | "size">
): PartChoice | undefined {
    const vendors = partVendors(set, kind, screw.size);
    const vendor = [
        choice[StudioInput.VENDOR],
        kind === FastenerKind.NUT ? undefined : screw.vendor,
        GENERIC
    ];
    const picked =
        vendor.find((each) => each !== undefined && vendors.includes(each)) ??
        vendors[0];
    if (picked === undefined) {
        return undefined;
    }
    return settle(set, kind, {
        ...choice,
        [StudioInput.VENDOR]: picked,
        [StudioInput.SIZE]: screw.size
    }) as unknown as PartChoice;
}

/** What a studio is inserted with: the choice's overrides of its defaults, never none. */
export function studioConfiguration(
    set: FastenerSet,
    kind: FastenerKind,
    choice: ScrewChoice | PartChoice | RivetChoice
): Selection {
    const { parameters } = studioOf(set, kind);
    return partStudioInsertOverrides(
        toSelection({ ...choice }, parameters),
        parameters
    );
}
