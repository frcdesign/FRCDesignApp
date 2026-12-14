/** A `FastenerSet` as a library loads one, from a released manifest. */
import {
    type CatalogRivet,
    type CatalogRivetSize,
    catalogSchema
} from "@backend/features/auto-assembly/catalog";
import {
    type EnumParameter,
    ParameterType
} from "@backend/features/configurations/contract";
import {
    FastenerKind,
    type FastenerSet,
    type FastenerStudio,
    type StackKind
} from "@backend/features/auto-assembly/studios";
import { parseOnshapeConfiguration } from "@backend/features/load/parse-configuration";
import { type OnshapeConfigurationResponse } from "@backend/lib/onshape/types";
import { FASTENERS_MANIFEST } from "./fasteners-manifest";

/** Where the tests' studios are released: one version, a tab each. */
export const FASTENERS_VERSION = { documentId: "lib", versionId: "libv" };

const INCH = 0.0254;

/** As `fastenerTables.ts` makes them: Generic's, every size in every grip. */
const RIVET_SIZES: CatalogRivetSize[] = [
    ["IN_1_8", "1/8 in (#4)", 1 / 8, 0.1285, 0.25, 0.04],
    ["IN_5_32", "5/32 in (#8)", 5 / 32, 0.161, 0.312, 0.05],
    ["IN_3_16", "3/16 in (#10)", 3 / 16, 0.191, 0.375, 0.06]
].map(([id, name, diameter, hole, head, height]) => ({
    id: id as string,
    name: name as string,
    diameter: (diameter as number) * INCH,
    holeDiameter: (hole as number) * INCH,
    headDiameter: (head as number) * INCH,
    headHeight: (height as number) * INCH
}));

const GRIPS: [string, string, number, number][] = [
    ["GRIP_1_8", "1/32 to 1/8 in", 1 / 32, 1 / 8],
    ["GRIP_3_16", "1/8 to 3/16 in", 1 / 8, 3 / 16],
    ["GRIP_1_4", "3/16 to 1/4 in", 3 / 16, 1 / 4],
    ["GRIP_3_8", "1/4 to 3/8 in", 1 / 4, 3 / 8],
    ["GRIP_1_2", "3/8 to 1/2 in", 3 / 8, 1 / 2]
];

const RIVETS: CatalogRivet[] = RIVET_SIZES.map((size) => ({
    vendor: "GENERIC",
    size: size.id,
    grips: GRIPS.map(([id, name, min, max]) => ({
        id,
        name,
        minGrip: min * INCH,
        maxGrip: max * INCH,
        length: max * INCH + 1.2 * size.diameter
    }))
}));

function enumParameter(
    id: string,
    name: string,
    options: { id: string; name: string }[],
    defaultId: string
): EnumParameter {
    return {
        type: ParameterType.ENUM,
        id,
        name,
        default: defaultId,
        options,
        optionConditions: []
    };
}

/** The rivet's studio: Size and Grip, Vendor left out as Generic alone makes them. */
function rivetStudio(): FastenerStudio {
    return {
        insertableId: "rivet-row",
        parameters: [
            enumParameter("size", "Size", RIVET_SIZES, "IN_3_16"),
            enumParameter(
                "grip",
                "Grip",
                GRIPS.map(([id, name]) => ({ id, name })),
                "GRIP_1_4"
            )
        ],
        location: { ...FASTENERS_VERSION, elementId: "rivetStudio" },
        mateConnectorId: "rivetMC"
    };
}

function studio(kind: StackKind): FastenerStudio {
    const { configuration } = FASTENERS_MANIFEST.studios[kind];
    return {
        insertableId: `${kind}-row`,
        parameters: parseOnshapeConfiguration({
            ...(configuration as unknown as Omit<
                OnshapeConfigurationResponse,
                "btType"
            >),
            btType: "BTConfigurationResponse-2019"
        }),
        location: { ...FASTENERS_VERSION, elementId: `${kind}Studio` },
        mateConnectorId: `${kind}MC`,
        ...(kind === FastenerKind.WASHER
            ? { topMateConnectorId: "washerTopMC" }
            : {})
    };
}

export const FASTENER_SET: FastenerSet = {
    catalog: catalogSchema.parse({
        ...FASTENERS_MANIFEST,
        rivetSizes: RIVET_SIZES,
        rivets: RIVETS
    }),
    studios: {
        [FastenerKind.SCREW]: studio(FastenerKind.SCREW),
        [FastenerKind.WASHER]: studio(FastenerKind.WASHER),
        [FastenerKind.NUT]: studio(FastenerKind.NUT),
        [FastenerKind.RIVET]: rivetStudio()
    }
};

/** A set loaded from a release before rivets: no rivet studio. */
export const SCREW_ONLY_SET: FastenerSet = {
    ...FASTENER_SET,
    studios: {
        [FastenerKind.SCREW]: FASTENER_SET.studios[FastenerKind.SCREW],
        [FastenerKind.WASHER]: FASTENER_SET.studios[FastenerKind.WASHER],
        [FastenerKind.NUT]: FASTENER_SET.studios[FastenerKind.NUT]
    }
};
