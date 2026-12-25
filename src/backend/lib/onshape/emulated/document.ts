/**
 * The emulated documents: the one the panel opens in, a Part Studio of
 * configured parts and an Assembly of instances of them, and a parent and a
 * child for the Version Manager to link. `endpoints.ts` builds each Onshape
 * response from them.
 */
import { QuantityType, Unit } from "../../../features/configurations/enums";
import { type Selection } from "../../../features/configurations/contract";
import {
    OnshapeElementType,
    OnshapeParameterType,
    OnshapeVisibilityConditionType,
    type OnshapeConfigurationResponse
} from "../types";
import {
    EMULATED_CHILD,
    EMULATED_DOCUMENT,
    EMULATED_PARENT,
    emulatedId
} from "./ids";

export const EMULATED_USER_ID = emulatedId("f01");

export interface EmulatedTab {
    id: string;
    name: string;
    elementType: OnshapeElementType;
    microversionId: string;
}

export const PART_STUDIO: EmulatedTab = {
    id: EMULATED_DOCUMENT.partStudioId,
    name: "Parts",
    elementType: OnshapeElementType.PART_STUDIO,
    microversionId: emulatedId("c01")
};

export const ASSEMBLY: EmulatedTab = {
    id: EMULATED_DOCUMENT.assemblyId,
    name: "Robot",
    elementType: OnshapeElementType.ASSEMBLY,
    microversionId: emulatedId("c02")
};

export interface EmulatedVersion {
    id: string;
    name: string;
    createdAt: string;
}

export interface EmulatedDocument {
    documentId: string;
    workspaceId: string;
    name: string;
    tabs: EmulatedTab[];
    /** Oldest first, as Onshape lists them. */
    versions: EmulatedVersion[];
    /** Edits in the workspace since its last version. */
    changesSinceVersion: number;
}

export const ROBOT: EmulatedDocument = {
    documentId: EMULATED_DOCUMENT.documentId,
    workspaceId: EMULATED_DOCUMENT.workspaceId,
    name: "Emulated robot",
    tabs: [PART_STUDIO, ASSEMBLY],
    versions: [
        {
            id: emulatedId("b01"),
            name: "Start",
            createdAt: "2026-09-01T12:00:00Z"
        },
        {
            id: emulatedId("b02"),
            name: "V1",
            createdAt: "2026-10-01T12:00:00Z"
        },
        { id: emulatedId("b03"), name: "V2", createdAt: "2026-11-01T12:00:00Z" }
    ],
    changesSinceVersion: 3
};

const PARENT: EmulatedDocument = {
    documentId: EMULATED_PARENT.documentId,
    workspaceId: EMULATED_PARENT.workspaceId,
    name: "Emulated parts",
    tabs: [
        {
            id: EMULATED_PARENT.partStudioId,
            name: "Parts",
            elementType: OnshapeElementType.PART_STUDIO,
            microversionId: emulatedId("c03")
        }
    ],
    versions: [
        { id: emulatedId("b04"), name: "V1", createdAt: "2026-10-15T12:00:00Z" }
    ],
    changesSinceVersion: 2
};

const CHILD: EmulatedDocument = {
    documentId: EMULATED_CHILD.documentId,
    workspaceId: EMULATED_CHILD.workspaceId,
    name: "Emulated practice robot",
    tabs: [
        {
            id: EMULATED_CHILD.assemblyId,
            name: "Practice robot",
            elementType: OnshapeElementType.ASSEMBLY,
            microversionId: emulatedId("c04")
        }
    ],
    versions: [
        { id: emulatedId("b05"), name: "V1", createdAt: "2026-11-15T12:00:00Z" }
    ],
    changesSinceVersion: 0
};

export const DOCUMENTS = [ROBOT, PARENT, CHILD];

export function findDocument(documentId: string): EmulatedDocument | undefined {
    return DOCUMENTS.find((document) => document.documentId === documentId);
}

export enum Material {
    ALUMINUM = "ALUMINUM",
    POLYCARBONATE = "POLYCARBONATE"
}

const MATERIAL_NAMES: Record<Material, string> = {
    [Material.ALUMINUM]: "Aluminum 6061",
    [Material.POLYCARBONATE]: "Polycarbonate"
};

/** Kilograms per inch of length, for a part `perInch` of a plate's. */
const DENSITY: Record<Material, number> = {
    [Material.ALUMINUM]: 0.03,
    [Material.POLYCARBONATE]: 0.013
};

const NO_CONDITION = { btType: OnshapeVisibilityConditionType.NONE } as const;

/** The Part Studio's parameters: every part is a length of one material. */
export const CONFIGURATION: OnshapeConfigurationResponse = {
    btType: "BTConfigurationResponse-2019",
    configurationParameters: [
        {
            btType: OnshapeParameterType.QUANTITY,
            parameterId: "length",
            parameterName: "Length",
            quantityType: QuantityType.LENGTH,
            rangeAndDefault: {
                units: Unit.INCH,
                defaultValue: 4,
                minValue: 1,
                maxValue: 48
            },
            visibilityCondition: NO_CONDITION
        },
        {
            btType: OnshapeParameterType.ENUM,
            parameterId: "material",
            parameterName: "Material",
            defaultValue: Material.ALUMINUM,
            options: Object.values(Material).map((option) => ({
                option,
                optionName: MATERIAL_NAMES[option]
            })),
            visibilityCondition: NO_CONDITION
        }
    ]
};

export const DEFAULT_SELECTION: Selection = {
    length: "4 in",
    material: Material.ALUMINUM
};

export interface EmulatedPart {
    partId: string;
    name: string;
    partNumber: string;
    /** Its mass for each inch of length, as a share of a plate's. */
    perInch: number;
    /** Across it, in inches; its wall too, where it's a tube. */
    section: { width: number; height: number; wall?: number };
}

export const PARTS: EmulatedPart[] = [
    {
        partId: "JHD",
        name: "Plate",
        partNumber: "EMU-101",
        perInch: 1,
        section: { width: 4, height: 0.25 }
    },
    {
        partId: "JID",
        name: "Spacer",
        partNumber: "EMU-102",
        perInch: 0.25,
        section: { width: 1, height: 1, wall: 0.125 }
    },
    {
        partId: "JJD",
        name: "Bracket",
        partNumber: "EMU-103",
        perInch: 0.5,
        section: { width: 2, height: 1, wall: 0.0625 }
    }
];

export function materialOf(selection: Selection): Material {
    return selection.material === Material.POLYCARBONATE
        ? Material.POLYCARBONATE
        : Material.ALUMINUM;
}

export function materialName(selection: Selection): string {
    return MATERIAL_NAMES[materialOf(selection)];
}

/** In inches, as the parameter is. */
export function lengthOf(selection: Selection): number {
    return parseFloat(selection.length ?? "") || 4;
}

/** In kilograms. */
export function massOf(part: EmulatedPart, selection: Selection): number {
    return lengthOf(selection) * part.perInch * DENSITY[materialOf(selection)];
}

export interface EmulatedInstance {
    id: string;
    part: EmulatedPart;
    selection: Selection;
    /** Where it sits along x, in metres. */
    x: number;
}

const [PLATE, SPACER, BRACKET] = PARTS;

export const INSTANCES: EmulatedInstance[] = [
    {
        id: "MemuPlateLeft",
        part: PLATE,
        selection: { length: "12 in", material: Material.ALUMINUM },
        x: 0
    },
    {
        id: "MemuPlateRight",
        part: PLATE,
        selection: { length: "12 in", material: Material.ALUMINUM },
        x: 0.3
    },
    {
        id: "MemuSpacer1",
        part: SPACER,
        selection: { length: "2 in", material: Material.ALUMINUM },
        x: 0.1
    },
    {
        id: "MemuSpacer2",
        part: SPACER,
        selection: { length: "2 in", material: Material.ALUMINUM },
        x: 0.2
    },
    {
        id: "MemuCover",
        part: PLATE,
        selection: { length: "6 in", material: Material.POLYCARBONATE },
        x: 0.15
    },
    {
        id: "MemuBracket",
        part: BRACKET,
        selection: DEFAULT_SELECTION,
        x: 0.05
    }
];
