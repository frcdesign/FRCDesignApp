/**
 * The 3D print adapters robotPrintAdapter cuts pockets for: the list of them, and their profiles.
 * Run `npm run fs -- gen` after editing; adding an adapter only takes an entry in ADAPTERS.
 *
 * Most adapters are a ring of tabs: a tab has parallel sides, an outer arc, and filleted corners, and neighboring tabs
 * are joined by a round relief which both sides are tangent to. Vendor drawings and models are in vendor/.
 *
 * Hex bores always have a corner on the X axis, so switching adapters never turns the shaft; profiles are rotated to
 * match how the vendor's hex sits in the adapter.
 */

import { definitionFiles, modulePath } from "../../../fs/src/cli/definitions.ts";
import { Code, Constant, Import } from "../../../fs/src/cli/gen.ts";
import { Arc, type Entity, Line, MM, ORIGIN, Point, Profile, Sketch, polar, radians, rotated } from "../../../fs/src/cli/sketches.ts";
import { StepFile } from "../../../fs/src/cli/step.ts";
import { Enum, inch, mm, string } from "../../../fs/src/cli/tables.ts";
import { dirname, join } from "../../../fs/src/util/path.ts";

export const VENDOR = join(dirname(modulePath(import.meta.url)), "vendor");

/**
 * The profile of an adapter, given either the tabs' half width or the reliefs' center radius.
 *
 * @param options.firstTab The angle of the first tab's axis.
 */
export function adapter(
    tabs: number,
    options: {
        outerRadius: number;
        fillet: number;
        reliefRadius: number;
        firstTab?: number;
        halfWidth?: number;
        reliefCenter?: number;
    }
): Entity[] {
    const { outerRadius, fillet, reliefRadius, firstTab = 0 } = options;
    let { halfWidth, reliefCenter } = options;
    const pitch = 360 / tabs;
    const sine = Math.sin(radians(pitch / 2));
    if (halfWidth === undefined) {
        halfWidth = reliefCenter! * sine - reliefRadius;
    } else {
        reliefCenter = (halfWidth + reliefRadius) / sine;
    }
    // Fillets are tangent to the outer arc and a side
    const along = Math.sqrt((outerRadius - fillet) ** 2 - (halfWidth - fillet) ** 2);

    const entities: Entity[] = [];
    for (let tab = 0; tab < tabs; tab++) {
        const angle = firstTab + tab * pitch;
        const axis = polar(1, angle);
        const normal = polar(1, angle + 90);
        const corners: [Point, Point, Point][] = [];
        for (const side of [-1, 1]) {
            const center = axis.mul(along).add(normal.mul(side * (halfWidth - fillet)));
            const onSide = center.add(normal.mul(side * fillet));
            const onOuter = center.mul(outerRadius / (outerRadius - fillet));
            corners.push([center, onSide, onOuter]);
        }
        const reliefBefore = polar(reliefCenter!, angle - pitch / 2);
        const reliefAfter = polar(reliefCenter!, angle + pitch / 2);
        const [[low, lowSide, lowOuter], [high, highSide, highOuter]] = corners as [[Point, Point, Point], [Point, Point, Point]];
        const nextNormal = polar(1, angle + pitch + 90);
        entities.push(
            new Line(reliefBefore.add(normal.mul(reliefRadius)), lowSide),
            Arc.between(low, lowSide, lowOuter),
            Arc.between(ORIGIN, lowOuter, highOuter),
            Arc.between(high, highOuter, highSide),
            new Line(highSide, reliefAfter.sub(normal.mul(reliefRadius))),
            Arc.between(reliefAfter, reliefAfter.sub(normal.mul(reliefRadius)), reliefAfter.add(nextNormal.mul(reliefRadius)))
        );
    }
    return entities;
}

export const WCP_HEX_ADAPTER = adapter(12, { outerRadius: 0.5, fillet: 0.75 * MM, reliefRadius: 1.2 * MM, reliefCenter: 10 * MM });
export const WCP_SPLINE_ADAPTER = adapter(12, {
    outerRadius: 5 / 16,
    fillet: 0.5 * MM,
    // Measured from the original sketch
    reliefRadius: 0.0330070348,
    firstTab: 15,
    halfWidth: 1 / 32
});
export const TTB_HEX_INSERT = adapter(12, { outerRadius: 0.5, fillet: 0.02, reliefRadius: 0.05, halfWidth: 1 / 16 });
// TTB-0356's profile with a tab on the X axis, where its hex's corner is
export const TTB_HEX_7MM_INSERT = rotated(WCP_SPLINE_ADAPTER, -15);
export const TTB_HEX_3_8_INSERT = adapter(12, { outerRadius: 0.375, fillet: 0.02, reliefRadius: 0.035, halfWidth: 0.047 });
// Measured from vendor/LAI_*.step
export const LAST_ANVIL_HEX_INSERT = adapter(12, { outerRadius: 0.5, fillet: 0.75 * MM, reliefRadius: 1 * MM, halfWidth: 1.5 * MM });
export const LAST_ANVIL_HEX_3_8_INSERT = adapter(12, {
    outerRadius: 0.4375,
    fillet: 0.5 * MM,
    reliefRadius: 1.25 * MM,
    halfWidth: 1 * MM
});

/**
 * AndyMark's 3D print inserts (am-5654 to am-5657): 12 tabs, 0.09 wide with R0.02 corners.
 *
 * The drawings don't dimension where the reliefs are, so they're tangent to the tabs like the other adapters.
 */
export function andymarkInsert(diameter: number, reliefRadius: number): Entity[] {
    return adapter(12, { outerRadius: diameter / 2, fillet: 0.02, reliefRadius, halfWidth: 0.045 });
}

export const ANDYMARK_HEX_INSERT = andymarkInsert(1, 0.07); // am-5654
// am-5655 (3/8" hex), am-5656 (8mm keyed), and am-5657 (Kraken spline) share a profile
export const ANDYMARK_SMALL_INSERT = andymarkInsert(0.75, 0.04);

// Ten notches around a circle; the notches are splines in Swyft's model. Its hex has corners at 30 degrees
export const SWYFT_HEX_ADAPTER = rotated(
    StepFile.read(definitionFiles(), join(VENDOR, "SR-HEXto3DPRINT-01_v1.step")).profile(),
    -30
);

/** An order going around the profile from entities[first]. */
export function startingAt(entities: Entity[], first: number): number[] {
    return entities.map((_, index) => (first + index) % entities.length);
}

// Where the profiles originally started (see Profile)
export const WCP_HEX_ADAPTER_ORDER = startingAt(WCP_HEX_ADAPTER, 30);
export const WCP_SPLINE_ADAPTER_ORDER = startingAt(WCP_SPLINE_ADAPTER, 32);
export const TTB_HEX_INSERT_ORDER = startingAt(TTB_HEX_INSERT, 18);

// Bores cut through the print for an adapter's shaft (see robotPrintAdapter's sketchBoreProfile): a hex
// (across flats, with a corner on the X axis), or a clearance circle, which SplineXS adapters can replace with
// a SplineXS profile.

export function hexBore(acrossFlats: number): string {
    return `{ ${string("hexSize")} : ${inch(acrossFlats)} }`;
}

export function circleBore(diameterMm: number): string {
    return `{ ${string("diameter")} : ${mm(diameterMm)} }`;
}

// SplineXS shafts are 8mm across
export const SPLINE_XS_BORE = `{ ${string("diameter")} : ${mm(8.5)}, ${string("splineXs")} : true }`;

/**
 * A 3D print adapter.
 *
 * - vendor: A key of VENDORS.
 * - value: The adapter's value in its vendor's enum. Enum values are stored in documents, so never rename them.
 * - name: The name shown for the adapter.
 * - profile: The generated sketch of its outline.
 * - bore: The bore cut through the print for its shaft (hexBore, circleBore, or SPLINE_XS_BORE).
 * - depth: Its thickness, in inches.
 * - boss: How tall the boss on one side of it is, in inches, if it has one.
 * - url: Its page in its vendor's store, if it has one.
 */
export class Adapter {
    constructor(
        readonly vendor: string,
        readonly value: string,
        readonly name: string,
        readonly profile: string,
        readonly bore: string,
        readonly depth = 0.25,
        readonly boss: number | null = null,
        readonly url?: string
    ) {}

    /** Its name ends with it: `1/2" Hex Adapter (WCP-1121)`. */
    get partNumber(): string {
        return /\(([^()]+)\)$/.exec(this.name)![1]!;
    }

    get splines(): boolean {
        return this.bore === SPLINE_XS_BORE;
    }
}

const ANDYMARK_URL = "https://andymark.com/products/bore-inserts-for-3d-printed-parts";
const TTB_URL = "https://www.thethriftybot.com/products";
const WCP_URL = "https://wcproducts.com/products";

// Every adapter, sorted by vendor and then part number
export const ADAPTERS = [
    // AndyMark's inserts have a 0.03" boss (see vendor/am-5654), so the toothed part is 0.22" thick
    new Adapter("AndyMark", "HEX_INSERT", '1/2" Hex Insert (am-5654)', "ANDYMARK_HEX_INSERT_PROFILE", hexBore(0.5), 0.25, 0.03, ANDYMARK_URL),
    new Adapter("AndyMark", "HEX_3_8_INSERT", '3/8" Hex Insert (am-5655)', "ANDYMARK_SMALL_INSERT_PROFILE", hexBore(0.375), 0.25, 0.03, ANDYMARK_URL),
    // The bore clears the key, which reaches 4.9mm from the center
    new Adapter("AndyMark", "KEYED_8MM_INSERT", "8mm Keyed Insert (am-5656)", "ANDYMARK_SMALL_INSERT_PROFILE", circleBore(10), 0.25, 0.03, ANDYMARK_URL),
    new Adapter("AndyMark", "KRAKEN_INSERT", "Kraken Spline Insert (am-5657)", "ANDYMARK_SMALL_INSERT_PROFILE", SPLINE_XS_BORE, 0.25, 0.03, ANDYMARK_URL),
    // Its store has the part numbers the other way around from FRCDesign: 260161 is 1/2", and 260160 3/8"
    new Adapter("Last Anvil", "HEX_3_8_INSERT", '3/8" Hex Insert (260160)', "LAST_ANVIL_HEX_3_8_INSERT_PROFILE", hexBore(0.375)),
    new Adapter("Last Anvil", "HEX_INSERT", '1/2" Hex Insert (260161)', "LAST_ANVIL_HEX_INSERT_PROFILE", hexBore(0.5)),
    new Adapter("Swyft", "HEX_ADAPTER", '1/2" Hex Adapter (SR-HEXto3DPRINT-01)', "SWYFT_HEX_ADAPTER_PROFILE", hexBore(0.5)),
    new Adapter("TTB", "HEX_INSERT", '1/2" Hex Insert (TTB-0034)', "TTB_HEX_INSERT_PROFILE", hexBore(0.5), 0.25, null, `${TTB_URL}/qty-5-aluminum-insert-for-3d-printed-parts`),
    // The same shape as WCP's SplineXS adapter
    new Adapter("TTB", "SPLINE_INSERT", "SplineXS Insert (TTB-0356)", "WCP_SPLINE_ADAPTER_PROFILE", SPLINE_XS_BORE, 0.25, null, `${TTB_URL}/spline-xs-3d-print-insert`),
    // For goBILDA's 7mm (and 8mm rounded) hex. Its drawing (vendor/TTB-0437) is TTB-0356 with a hex bore
    new Adapter("TTB", "HEX_7MM_INSERT", "7mm Hex Insert (TTB-0437)", "TTB_HEX_7MM_INSERT_PROFILE", hexBore(7 / 25.4), 0.25, null, `${TTB_URL}/7mm-hex-3d-print-insert`),
    // Its drawing (vendor/TTB-0438) doesn't show its thickness
    new Adapter("TTB", "HEX_3_8_INSERT", '3/8" Hex Insert (TTB-0438)', "TTB_HEX_3_8_INSERT_PROFILE", hexBore(0.375), 0.25, null, `${TTB_URL}/3-8-hex-3d-print-insert`),
    new Adapter("WCP", "SPLINE_ADAPTER", "SplineXS Adapter (WCP-1021)", "WCP_SPLINE_ADAPTER_PROFILE", SPLINE_XS_BORE, 0.25, null, `${WCP_URL}/wcp-1021`),
    new Adapter("WCP", "HEX_ADAPTER", '1/2" Hex Adapter (WCP-1121)', "WCP_HEX_ADAPTER_PROFILE", hexBore(0.5), 0.25, null, `${WCP_URL}/wcp-1121`)
];
export const DEFAULT_VENDOR = "TTB";

// Each vendor: its value in the PrintAdapterVendor enum, its adapter enum, and that enum's parameter
export const VENDORS: [string, [string, string, string]][] = [
    ["AndyMark", ["ANDYMARK", "AndyMarkAdapter", "andyMarkAdapter"]],
    ["Last Anvil", ["LAST_ANVIL", "LastAnvilAdapter", "lastAnvilAdapter"]],
    ["Swyft", ["SWYFT", "SwyftAdapter", "swyftAdapter"]],
    ["TTB", ["TTB", "TtbAdapter", "ttbAdapter"]],
    ["WCP", ["WCP", "WcpAdapter", "wcpAdapter"]]
];
const vendorEntry = (vendor: string): [string, string, string] => VENDORS.find(([name]) => name === vendor)![1];

export const PrintAdapterVendor = new Enum(
    "PrintAdapterVendor",
    VENDORS.map(([, [value]]) => value),
    Object.fromEntries(VENDORS.map(([vendor, [value]]) => [value, vendor]))
);
export const vendorEnums = new Map(
    VENDORS.map(([vendor, [, enumName]]) => {
        const adapters = ADAPTERS.filter((adapter) => adapter.vendor === vendor);
        return [
            vendor,
            new Enum(
                enumName,
                adapters.map((adapter) => adapter.value),
                Object.fromEntries(adapters.map((adapter) => [adapter.value, adapter.name]))
            )
        ];
    })
);

export function vendorIs(vendor: string): string {
    return `definition.adapterVendor == ${PrintAdapterVendor.get(vendorEntry(vendor)[0])}`;
}

/**
 * A predicate which is true when the chosen adapter is one of those chosen() picks.
 *
 * Preconditions show parameters based on these, rather than on hidden parameters set by editing logic (see
 * docs/featurescripts/featurescript-style.md).
 */
export function uiPredicate(name: string, description: string, chosen: (adapter: Adapter) => boolean): string {
    const terms: string[] = [];
    for (const [vendor, [, , parameter]] of VENDORS) {
        const adapters = ADAPTERS.filter((adapter) => adapter.vendor === vendor);
        const picked = adapters.filter(chosen);
        if (picked.length === adapters.length) terms.push(vendorIs(vendor));
        else if (picked.length) {
            const options = picked
                .map((adapter) => `definition.${parameter} == ${vendorEnums.get(vendor)!.get(adapter.value)}`)
                .join(" || ");
            terms.push(picked.length > 1 ? `(${vendorIs(vendor)} && (${options}))` : `(${vendorIs(vendor)} && ${options})`);
        }
    }
    const condition = terms.join(" ||\n        ") || "false";
    return `/**
 * ${description}
 */
export predicate ${name}(definition is map)
{
    ${condition};
}`;
}

export const branches = VENDORS.map(
    ([vendor, [, enumName, parameter]]) =>
        `if (${vendorIs(vendor)})\n` +
        "    {\n" +
        '        annotation { "Name" : "Adapter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }\n' +
        `        definition.${parameter} is ${enumName};\n` +
        "    }"
).join("\n    else ");
export const selectionPredicate = `/**
 * The vendor and adapter parameters. Use getPrintAdapter to get the chosen adapter.
 */
export predicate printAdapterSelectionPredicate(definition is map)
{
    annotation { "Name" : "Vendor", "Default" : ${PrintAdapterVendor.get(vendorEntry(DEFAULT_VENDOR)[0])}, "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
    definition.adapterVendor is PrintAdapterVendor;

    ${branches}
}`;

export function adapterData(adapter: Adapter): string {
    const entries: [string, string][] = [
        [string("vendor"), string(adapter.vendor)],
        [string("partNumber"), string(adapter.partNumber)],
        [string("profile"), adapter.profile],
        [string("depth"), inch(adapter.depth)],
        [string("bore"), adapter.bore]
    ];
    if (adapter.boss !== null) entries.push([string("boss"), inch(adapter.boss)]);
    if (adapter.url) entries.push([string("url"), string(adapter.url)]);
    return "{ " + entries.map(([key, value]) => `${key} : ${value}`).join(", ") + " }";
}

export const adaptersByVendor = VENDORS.map(
    ([vendor, [value]]) =>
        `        ${PrintAdapterVendor.get(value)} : {\n` +
        ADAPTERS.filter((adapter) => adapter.vendor === vendor)
            .map((adapter) => `            ${vendorEnums.get(vendor)!.get(adapter.value)} : ${adapterData(adapter)}`)
            .join(",\n") +
        "\n        }"
).join(",\n");
export const parametersByVendor = VENDORS.map(
    ([, [value, , parameter]]) => `        ${PrintAdapterVendor.get(value)} : ${string(parameter)}`
).join(",\n");
export const printAdapterType = `/**
 * A 3D print adapter (see printAdapterProfiles.ts).
 *
 * @type {{
 *      @field vendor {string} :
 *      @field partNumber {string} : Its vendor's.
 *      @field url {string} : @optional Its page in its vendor's store.
 *      @field profile {SketchDataArray} : Its outline.
 *      @field depth {ValueWithUnits} : Its thickness.
 *      @field boss {ValueWithUnits} : @optional How tall the boss on one side of it is, if it has one.
 *      @field bore {map} : The bore cut through the print for its shaft: a hex (\`hexSize\` across flats, with a corner
 *              on the X axis, which the profile is timed to), or a clearance circle (\`diameter\`), which SplineXS
 *              adapters (\`splineXs\`) can replace with a SplineXS profile.
 * }}
 */
export type PrintAdapter typecheck canBePrintAdapter;

export predicate canBePrintAdapter(value)
{
    value is map;
    value.vendor is string;
    value.partNumber is string;
    value.profile is SketchDataArray;
    isLength(value.depth);
    value.boss == undefined || isLength(value.boss);
    value.bore is map;
}`;

export const getPrintAdapter = `/**
 * The adapter chosen by printAdapterSelectionPredicate's parameters.
 */
export function getPrintAdapter(definition is map) returns PrintAdapter
{
    const vendor = definition.adapterVendor;
    // Each vendor's adapters are chosen with a parameter of their own
    const adapter = definition[PRINT_ADAPTER_PARAMETERS[vendor]];
    return PRINT_ADAPTERS[vendor][adapter] as PrintAdapter;
}`;

export const CONTENTS = [
    new Import("core/sketchData.fs"),
    PrintAdapterVendor,
    ...vendorEnums.values(),
    new Code(selectionPredicate),
    new Code(uiPredicate("printAdapterHasBoss", "Whether the chosen adapter has a boss on one side.", (adapter) => adapter.boss !== null)),
    new Code(uiPredicate("printAdapterHasSplineXsBore", "Whether the chosen adapter fits a SplineXS shaft.", (adapter) => adapter.splines)),
    new Sketch("WCP_HEX_ADAPTER_PROFILE", new Profile(WCP_HEX_ADAPTER, WCP_HEX_ADAPTER_ORDER)),
    new Sketch("WCP_SPLINE_ADAPTER_PROFILE", new Profile(WCP_SPLINE_ADAPTER, WCP_SPLINE_ADAPTER_ORDER)),
    new Sketch("TTB_HEX_INSERT_PROFILE", new Profile(TTB_HEX_INSERT, TTB_HEX_INSERT_ORDER)),
    new Sketch("TTB_HEX_7MM_INSERT_PROFILE", new Profile(TTB_HEX_7MM_INSERT)),
    new Sketch("TTB_HEX_3_8_INSERT_PROFILE", new Profile(TTB_HEX_3_8_INSERT)),
    new Sketch("LAST_ANVIL_HEX_INSERT_PROFILE", new Profile(LAST_ANVIL_HEX_INSERT)),
    new Sketch("LAST_ANVIL_HEX_3_8_INSERT_PROFILE", new Profile(LAST_ANVIL_HEX_3_8_INSERT)),
    new Sketch("ANDYMARK_HEX_INSERT_PROFILE", new Profile(ANDYMARK_HEX_INSERT)),
    new Sketch("ANDYMARK_SMALL_INSERT_PROFILE", new Profile(ANDYMARK_SMALL_INSERT)),
    new Sketch("SWYFT_HEX_ADAPTER_PROFILE", new Profile(SWYFT_HEX_ADAPTER)),
    // Each vendor's adapter parameter
    new Constant("PRINT_ADAPTER_PARAMETERS", "{\n" + parametersByVendor + "\n    }"),
    // Every adapter, by vendor and then value
    new Constant("PRINT_ADAPTERS", "{\n" + adaptersByVendor + "\n    }"),
    new Code(printAdapterType),
    new Code(getPrintAdapter)
];
