/**
 * FRCDesign's library gears, generated for FRCDesignApp: WCP's, AndyMark's and REV's spur gears, each as its vendor's
 * STEP file has it.
 *
 * `CATALOG`, `AM_CATALOG` and `REV_CATALOG` are every spur gear FRCDesignLib's Gears document has of theirs, as each
 * vendor lists it. WCP's gears on its SplineXS, 3/8 in. hex, 1/2 in. hex (plain and pocketed) and HXL 20 DP pages are
 * measured into `vendor/wcp-gears.json` (`measure`): `npx tsx featurescripts/gears/gearTables.ts measure <folder of STEP
 * files>` measures them again. Every other gear's teeth are fitted, and the rest of it cut into layers, into
 * `vendor/gear-sections.json` (`measureSectioned`): `npx tsx featurescripts/gears/gearTables.ts sections <folder of STEP
 * files> [part number...]`. Each of those is built turned about its axis, from the dimensions its kind reads off its
 * layers (`lib/kinds.ts`, `lib/turned.ts`). The STEP files are WCP's `https://wcproducts.info/files/frc/cad/<part number>.step`,
 * AndyMark's from documents.andymark.com, and REV's `https://www.revrobotics.com/content/cad/<part number>.STEP`.
 * WCP's drawings, for the numbers they give, are in `vendor/`.
 *
 * The studio asks Vendor, Pitch, Bore and Teeth, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names a gear's material and variant too: `40T Steel (Pocketed)`, `14T Aluminum (16T CD)`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Arc, type Entity, FitSpline, Line, Point } from "../../fs/src/cli/sketches.ts";
import { type Instance, type Ref, StepFile } from "../../fs/src/cli/step.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { type SectionEntity, type SectionLayer } from "../core/lib/sections.ts";
import { boreEnum } from "../core/lib/bores.ts";
import { searchUrl } from "../core/lib/pages.ts";
import { kindOf } from "./lib/kinds.ts";
import { fitHull, list, measureTurned, type Turned, turnedFields } from "./lib/turned.ts";
import { publishedMass } from "./lib/weights.ts";

export const FOLDER = dirname(modulePath(import.meta.url));
export const MEASUREMENTS = join(FOLDER, "vendor", "wcp-gears.json");
export const SECTIONS_PATH = join(FOLDER, "vendor", "gear-sections.json");

export const INCH = 0.0254;
// WCP's 20 DP gears' (`measure`'s); a sectioned gear's is fitted to it
export const PRESSURE_ANGLE = 14.5;

/** Every gear of WCP's, as its pages list it. Its title says its teeth, material, pitch, bore and variant. */
export const CATALOG: [string, string][] = [
    // https://wcproducts.com/products/splinexs-bore-gears
    ["WCP-1006", '8t Steel Spur Gear (20 DP, 10t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1007", '9t Steel Spur Gear (20 DP, 10t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1008", '10t Steel Spur Gear (20 DP, 12t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1009", '11t Steel Spur Gear (20 DP, 12t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1010", '12t Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1011", '12t Steel Spur Gear (20 DP, 14t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1012", '13t Steel Spur Gear (20 DP, 14t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1013", '14t Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1014", '14t Steel Spur Gear (20 DP, 16t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1015", '15t Steel Spur Gear (20 DP, 16t Center Distance, 8mm SplineXS Bore)'],
    ["WCP-1016", '16t Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1345", '8t x 1/2" Wide Steel Spur Gear (20 DP, 10t CD, 8mm SplineXS Bore)'],
    ["WCP-1346", '9t x 1/2" Wide Steel Spur Gear (20 DP, 10t CD, 8mm SplineXS Bore)'],
    ["WCP-1347", '10t x 1/2" Wide Steel Spur Gear (20 DP, 12t CD, 8mm SplineXS Bore)'],
    ["WCP-1348", '11t x 1/2" Wide Steel Spur Gear (20 DP, 12t CD, 8mm SplineXS Bore)'],
    ["WCP-1349", '12t x 1/2" Wide Steel Spur Gear (20 DP, 14t CD, 8mm SplineXS Bore)'],
    ["WCP-1350", '12t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1351", '13t x 1/2" Wide Steel Spur Gear (20 DP, 14t CD, 8mm SplineXS Bore)'],
    ["WCP-1352", '14t x 1/2" Wide Steel Spur Gear (20 DP, 16t CD, 8mm SplineXS Bore)'],
    ["WCP-1353", '14t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1382", '15t x 1/2" Wide Steel Spur Gear (20 DP, 16t CD, 8mm SplineXS Bore)'],
    ["WCP-1383", '16t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1384", '18t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1385", '20t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1386", '22t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    ["WCP-1387", '24t x 1/2" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)'],
    // https://wcproducts.com/products/aluminum-3-8-hex-bore-gears
    ["WCP-0680", '14t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1718", '14t Aluminum Spur Gear (20 DP, 16t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0681", '16t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1720", '16t Aluminum Spur Gear (20 DP, 18t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0682", '18t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0683", '20t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0684", '22t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0685", '24t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0686", '26t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0687", '28t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0688", '30t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0689", '32t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0690", '34t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0691", '36t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0692", '38t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0693", '40t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0694", '42t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0695", '44t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0696", '46t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0114", '48t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0698", '50t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0699", '52t Aluminum Spur Gear (20 DP, 3/8" Hex Bore)'],
    // https://wcproducts.com/products/aluminum-hex-bore-gears
    ...[18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70, 72, 74,
        76, 78, 80, 82, 84].map((teeth, i): [string, string] => [
        ["WCP-0700", "WCP-0701", "WCP-0702", "WCP-0703", "WCP-0704", "WCP-0705", "WCP-0706", "WCP-0707", "WCP-0708",
            "WCP-0709", "WCP-0710", "WCP-0711", "WCP-0712", "WCP-0713", "WCP-0714", "WCP-0188", "WCP-0715", "WCP-0716",
            "WCP-0717", "WCP-0718", "WCP-0719", "WCP-0720", "WCP-0721", "WCP-0722", "WCP-0171", "WCP-0723", "WCP-0172",
            "WCP-0724", "WCP-0725", "WCP-0726", "WCP-0727", "WCP-0728", "WCP-0729", "WCP-0730"][i]!,
        `${teeth}t Aluminum Spur Gear (20 DP, 1/2" Hex Bore)`
    ]),
    // https://wcproducts.com/products/aluminum-hex-bore-pocketed-gears: the part numbers are Web-Pocketed Gears.PDF's, and
    // the titles follow WCP's steel pocketed gears'
    ...(
        [
            [40, "WCP-0116"], [42, "WCP-0117"], [44, "WCP-0118"], [46, "WCP-0136"], [48, "WCP-0137"], [50, "WCP-0119"],
            [52, "WCP-0138"], [54, "WCP-0120"], [56, "WCP-0139"], [58, "WCP-0140"], [60, "WCP-0121"], [62, "WCP-0141"],
            [64, "WCP-0122"], [66, "WCP-0142"], [68, "WCP-0143"], [70, "WCP-0144"], [72, "WCP-0123"], [74, "WCP-0145"],
            [76, "WCP-0146"], [78, "WCP-0147"], [80, "WCP-0148"], [82, "WCP-0149"], [84, "WCP-0124"]
        ] as const
    ).map(([teeth, part]): [string, string] => [part, `${teeth}t Pocketed Aluminum Spur Gear (20 DP, 1/2" Hex Bore)`]),
    // https://wcproducts.com/products/steel-3-8-hex-bore-gears
    ["WCP-0731", '14t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1717", '14t Steel Spur Gear (20 DP, 16t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0732", '16t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-1719", '16t Steel Spur Gear (20 DP, 18t Center Distance, 3/8" Hex Bore)'],
    ["WCP-0432", '18t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0433", '20t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0434", '22t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0538", '24t Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0539", '26t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0546", '28t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0547", '30t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0540", '32t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0548", '34t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0549", '36t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0550", '38t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0551", '40t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    ["WCP-0541", '42t Pocketed Steel Spur Gear (20 DP, 3/8" Hex Bore)'],
    // https://wcproducts.com/products/steel-hex-bore-gears
    ["WCP-2705", '14t Steel Spur Gear (20 DP, 16t Center Distance, 1/2" Rounded Hex Bore)'],
    ["WCP-2706", '15t Steel Spur Gear (20 DP, 16t Center Distance, 1/2" Rounded Hex Bore)'],
    ["WCP-0290", '16t Steel Spur Gear (20 DP, 1/2" Rounded Hex Bore)'],
    ["WCP-0733", '18t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0734", '20t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0735", '22t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0736", '24t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0737", '26t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0738", '28t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0175", '36t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ["WCP-0176", '38t Steel Spur Gear (20 DP, 1/2" Hex Bore)'],
    ...(
        [
            [30, "WCP-0553"], [32, "WCP-0554"], [34, "WCP-0542"], [36, "WCP-0555"], [38, "WCP-0556"], [40, "WCP-0177"],
            [42, "WCP-0178"], [44, "WCP-0179"], [46, "WCP-0180"], [48, "WCP-0181"], [50, "WCP-0182"], [52, "WCP-0183"],
            [58, "WCP-0186"]
        ] as const
    ).map(([teeth, part]): [string, string] => [part, `${teeth}t Pocketed Steel Spur Gear (20 DP, 1/2" Hex Bore)`]),
    ...(
        [
            [52, "WCP-1143"], [54, "WCP-1144"], [56, "WCP-1145"], [58, "WCP-1146"], [60, "WCP-1147"], [62, "WCP-1148"],
            [64, "WCP-1149"], [66, "WCP-1430"], [68, "WCP-1431"], [70, "WCP-1432"], [72, "WCP-1433"], [74, "WCP-1434"],
            [76, "WCP-1435"], [78, "WCP-1436"], [80, "WCP-1437"], [82, "WCP-1438"], [84, "WCP-1439"]
        ] as const
    ).map(([teeth, part]): [string, string] => [
        part,
        `${teeth}t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2" Hex Bore)`
    ]),
    // https://wcproducts.com/collections/hxl/products/aluminum-hxl-bore-gears and .../steel-hxl-bore-gears: WCP-1936 to
    // WCP-1962, and WCP-1963 to WCP-1989, from 32T to 84T. Steel ones are pocketed from 46T and have MotionX holes from
    // 52T (Web-Steel HXL Bore Gears.pdf), though their titles don't say so
    ...(["Aluminum", "Steel"] as const).flatMap((material, set) =>
        Array.from({ length: 27 }, (_, i): [string, string] => [
            `WCP-${1936 + 27 * set + i}`,
            `${32 + 2 * i}t ${material} Spur Gear (20 DP, HXL Bore)`
        ])
    ),
    // https://wcproducts.com/products/20dp-motor-gears: its CIM/NEO, Falcon, 550/775 and BAG pinions
    ["WCP-0898", '9t Steel Spur Gear (20 DP, 10t Center Distance, 8mm Round Bore)'],
    ["WCP-0899", '10t Steel Spur Gear (20 DP, 12t Center Distance, 8mm Key Bore)'],
    ["WCP-0900", '11t Steel Spur Gear (20 DP, 12t Center Distance, 8mm Key Bore)'],
    ["WCP-0901", '12t Steel Spur Gear (20 DP, 8mm Key Bore)'],
    ["WCP-1136", '12t Steel Spur Gear (20 DP, 14t Center Distance, 8mm Key Bore)'],
    ["WCP-0902", '13t Steel Spur Gear (20 DP, 14t Center Distance, 8mm Key Bore)'],
    ["WCP-0903", '14t Steel Spur Gear (20 DP, 8mm Key Bore)'],
    ["WCP-1234", '14t Steel Spur Gear (20 DP, 16t Center Distance, 8mm Key Bore)'],
    ["WCP-1235", '15t Steel Spur Gear (20 DP, 16t Center Distance, 8mm Key Bore)'],
    ["WCP-1236", '16t Steel Spur Gear (20 DP, 8mm Key Bore)'],
    ["WCP-0489", '8t Steel Spur Gear (20 DP, 10t Center Distance, Falcon Bore)'],
    ["WCP-0490", '9t Steel Spur Gear (20 DP, 10t Center Distance, Falcon Bore)'],
    ["WCP-0491", '10t Steel Spur Gear (20 DP, 12t Center Distance, Falcon Bore)'],
    ["WCP-0492", '11t Steel Spur Gear (20 DP, 12t Center Distance, Falcon Bore)'],
    ["WCP-0493", '12t Steel Spur Gear (20 DP, Falcon Bore)'],
    ["WCP-0494", '13t Steel Spur Gear (20 DP, 14t Center Distance, Falcon Bore)'],
    ["WCP-0495", '14t Steel Spur Gear (20 DP, Falcon Bore)'],
    ["WCP-1150", '6t Steel Spur Gear (20 DP, 8t Center Distance, RS550/775 Bore)'],
    ["WCP-1151", '8t Steel Spur Gear (20 DP, 10t Center Distance, RS550/775 Bore)'],
    ["WCP-0904", '6t Steel Spur Gear (20 DP, 8t Center Distance, BAG Bore)'],
    ["WCP-0905", '8t Steel Spur Gear (20 DP, 10t Center Distance, BAG Bore)'],
    // https://wcproducts.com/products/10dp-gears
    ["WCP-1005", '10t Steel Spur Gear (10 DP, 8mm SplineXS Bore)'],
    ["WCP-0750", '10t Steel Spur Gear (10 DP, 1/2" Hex Bore)'],
    ["WCP-0552", '10t Aluminum Spur Gear (10 DP, 1/2" Hex Bore)'],
    // https://wcproducts.com/products/32dp-gears
    ["WCP-0739", '12t Steel Spur Gear (32 DP, RS775 Bore)'],
    ["WCP-1464", '15t Steel Spur Gear (32 DP, 8mm SplineXS Bore)'],
    ["WCP-0740", '20t Steel Spur Gear (32 DP, CIM Motor)'],
    ["WCP-0741", '20t Steel Spur Gear (32 DP, 3/8" Hex Bore)'],
    ["WCP-0746", '40t Steel Spur Gear (32 DP, 3/8" Hex Bore)'],
    ["WCP-0747", '60t Steel Spur Gear (32 DP, 3/8" Hex Bore)'],
    ["WCP-0748", '80t Steel Spur Gear (32 DP, 3/8" Hex Bore)'],
    ["WCP-0749", '100t Steel Spur Gear (32 DP, 3/8" Hex Bore)'],
    // https://wcproducts.com/products/steel-splinexl-gears and .../aluminum-splinexl-gears: WCP-1082 to WCP-1107, and
    // WCP-1191 to WCP-1216, from 34T to 84T. The aluminum page lists only some now; FRCDesignLib has them all
    ...(["Steel", "Aluminum"] as const).flatMap((material, set) =>
        Array.from({ length: 26 }, (_, i): [string, string] => [
            `WCP-${[1082, 1191][set]! + i}`,
            `${34 + 2 * i}t ${material} Spur Gear (20 DP, SplineXL Bore)`
        ])
    )
];

/** A part number, teeth, bore, material and whether it's pocketed: AndyMark's and REV's listings, tersely. */
type Row = [string, number, string, string, boolean?];

/**
 * AndyMark's gears, from its Standard 20 DP Gears, Standard 32 DP Gears, 20 DP Pinion Gears and 32 DP Pinion Gears
 * pages (https://andymark.com/products/<page>): 4140 steel, zinc plated, or aluminum.
 */
export const AM_CATALOG: { pitch: number; rows: Row[] }[] = [
    {
        pitch: 20,
        rows: [
            ...(
                [
                    ["am-3484", 14], ["am-4389", 15], ["am-4665", 16], ["am-4390", 17], ["am-3534", 18], ["am-3645", 19],
                    ["am-3820", 20], ["am-3646", 21], ["am-3485", 24], ["am-3647", 28], ["am-4720", 50]
                ] as const
            ).map(([part, teeth]): Row => [part, teeth, "HEX_3_8", "STEEL"]),
            ...(
                [
                    ["am-4391", 25], ["am-4392", 28], ["am-5134", 29], ["am-3536", 30], ["am-5136", 32], ["am-3537", 34],
                    ["am-4186", 35], ["am-5138", 36], ["am-3538", 38], ["am-3976", 40], ["am-5139", 43], ["am-5140", 45],
                    ["am-5141", 46], ["am-5142", 48], ["am-4367", 50], ["am-4733", 52], ["am-5143", 56]
                ] as const
            ).map(([part, teeth]): Row => [part, teeth, "HEX_3_8", "STEEL", true]),
            ...(
                [["am-5146", 35], ["am-5149", 43], ["am-5152", 45], ["am-5154", 50], ["am-5156", 56]] as const
            ).map(([part, teeth]): Row => [part, teeth, "HEX_3_8", "ALUMINUM", true]),
            ...(
                [
                    ["am-4212", 18], ["am-5131", 19], ["am-4213", 20], ["am-5132", 21], ["am-4214", 24], ["am-3535", 25],
                    ["am-5133", 28], ["am-5135", 29], ["am-4709", 36], ["am-4710", 40], ["am-4711", 43], ["am-4712", 45],
                    ["am-4713", 46], ["am-4714", 48], ["am-4715", 50]
                ] as const
            ).map(([part, teeth]): Row => [part, teeth, "HEX_1_2", "STEEL"]),
            ...(
                [
                    ["am-4215", 30], ["am-3815", 32], ["am-5137", 34], ["am-3486", 35], ["am-3816", 36], ["am-3718", 38],
                    ["am-3487", 40], ["am-4393", 43], ["am-4394", 45], ["am-3819", 46], ["am-4395", 48], ["am-3488", 50],
                    ["am-3821", 52], ["am-3822", 56]
                ] as const
            ).map(([part, teeth]): Row => [part, teeth, "HEX_1_2", "STEEL", true]),
            ...(
                [["am-5147", 35], ["am-5148", 40], ["am-5151", 43], ["am-5153", 45], ["am-5155", 50], ["am-5157", 56]] as const
            ).map(([part, teeth]): Row => [part, teeth, "HEX_1_2", "ALUMINUM", true]),
            ...(
                [["am-0741", 12], ["am-0034", 14], ["am-0259", 15], ["am-4075", 16], ["am-2357", 17], ["am-4880", 18]] as const
            ).map(([part, teeth]): Row => [part, teeth, "KEY_8MM", "STEEL"]),
            ["am-4146", 12, "FALCON", "STEEL"],
            ["am-4147", 14, "FALCON", "STEEL"]
        ]
    },
    {
        pitch: 32,
        rows: [
            ["am-4324", 19, "HEX_3_8", "STEEL"],
            ["am-4325", 20, "HEX_3_8", "STEEL"],
            ["am-4326", 32, "HEX_3_8", "STEEL"],
            ["am-4327", 35, "HEX_3_8", "STEEL"],
            ["am-4328", 40, "HEX_3_8", "STEEL", true],
            ["am-3694", 45, "HEX_3_8", "STEEL", true],
            ["am-3533", 85, "HEX_3_8", "STEEL", true],
            ["am-4330", 32, "HEX_1_2", "STEEL"],
            ["am-4331", 35, "HEX_1_2", "STEEL"],
            ["am-4332", 40, "HEX_1_2", "STEEL"],
            ["am-4333", 45, "HEX_1_2", "STEEL"],
            ["am-4334", 60, "HEX_1_2", "STEEL", true],
            ["am-4335", 85, "HEX_1_2", "STEEL", true],
            ["am-3482", 15, "ROUND_8MM", "STEEL"],
            ["am-4323", 20, "KEY_8MM", "STEEL"],
            ["am-4148", 15, "FALCON", "STEEL"],
            ["am-4032", 12, "RS550", "STEEL"],
            ["am-4319", 14, "RS550", "STEEL"],
            ["am-4320", 15, "RS550", "STEEL"],
            ["am-3657", 12, "RS775", "STEEL"],
            ["am-4321", 14, "RS775", "STEEL"],
            ["am-4322", 15, "RS775", "STEEL"]
        ]
    }
];

/**
 * REV's gears, from its 20DP Gears - 1/2in Hex, 20DP Gear - 15T Spline, NEO Pinions and 550 Motor Pinions pages: 4140
 * steel, and a brass 32 DP pinion. Its 14T and 15T rounded hex gears mesh at a 16T's center distance; its 10T to 12T
 * NEO pinions share a 12T's pitch circle, and its 13T a 14T's.
 */
export const REV_CATALOG: { pitch: number; rows: Row[]; centerDistances?: Record<string, number> }[] = [
    {
        pitch: 20,
        rows: [
            ["REV-21-3361", 14, "HEX_1_2", "STEEL"],
            ["REV-21-3362", 15, "HEX_1_2", "STEEL"],
            ["REV-21-2196", 16, "HEX_1_2", "STEEL"],
            ...Array.from({ length: 26 }, (_, i): Row => [`REV-21-${1920 + i}`, 18 + 2 * i, "HEX_1_2", "STEEL", i >= 6]),
            ["REV-21-1947", 72, "HEX_1_2", "STEEL", true],
            ["REV-21-1951", 80, "HEX_1_2", "STEEL", true],
            ["REV-21-4008", 18, "SPLINE_XS", "STEEL"],
            ["REV-21-4007", 20, "SPLINE_XS", "STEEL"],
            ["REV-21-4006", 22, "SPLINE_XS", "STEEL"],
            ["REV-21-4005", 24, "SPLINE_XS", "STEEL"],
            ["REV-21-1998", 10, "KEY_8MM", "STEEL"],
            ["REV-21-1999", 11, "KEY_8MM", "STEEL"],
            ["REV-21-2000", 12, "KEY_8MM", "STEEL"],
            ["REV-21-2001", 13, "KEY_8MM", "STEEL"],
            ["REV-21-2002", 14, "KEY_8MM", "STEEL"]
        ],
        centerDistances: { "REV-21-3361": 16, "REV-21-3362": 16, "REV-21-1998": 12, "REV-21-1999": 12, "REV-21-2001": 14 }
    },
    { pitch: 32, rows: [["REV-41-1660", 12, "RS550", "BRASS"]] }
];

export const GearVendor = new Enum("GearVendor", ["WCP", "AM", "REV"], { WCP: "WCP", AM: "AndyMark", REV: "REV" });
export const GearPitch = new Enum("GearPitch", ["DP_10", "DP_20", "DP_32"], { DP_10: "10 DP", DP_20: "20 DP", DP_32: "32 DP" });
export const GearBore = boreEnum("GearBore", ["SPLINE_XS", "SPLINE_XL", "HEX_3_8", "HEX_1_2", "HXL", "KEY_8MM", "ROUND_8MM", "FALCON", "RS550", "RS550_775", "RS775", "BAG"]);
export const GearMaterial = new Enum("GearMaterial", ["ALUMINUM", "STEEL", "BRASS"], { ALUMINUM: "Aluminum", STEEL: "Steel", BRASS: "Brass" });

/** What a vendor lists of a gear. */
export interface Listing {
    vendor: string;
    partNumber: string;
    title: string;
    teeth: number;
    diametralPitch: number;
    bore: string;
    material: string;
    // The teeth of the gear whose center distance it meshes at
    centerDistance?: number;
    pocketed: boolean;
    motionX: boolean;
    rounded: boolean;
    wide: boolean;
}

// How WCP's titles name each bore, the first that matches
const WCP_BORES: [string, string][] = [
    ["SplineXS", "SPLINE_XS"],
    ["SplineXL", "SPLINE_XL"],
    ["HXL", "HXL"],
    ['3/8" Hex', "HEX_3_8"],
    ['1/2"', "HEX_1_2"],
    ["8mm Key", "KEY_8MM"],
    ["CIM Motor", "KEY_8MM"],
    ["8mm Round", "ROUND_8MM"],
    ["Falcon", "FALCON"],
    ["RS550/775", "RS550_775"],
    ["RS775", "RS775"],
    ["BAG", "BAG"]
];

/** A WCP gear's listing, from its title. */
export function readListing(partNumber: string, title: string): Listing {
    const teeth = /^(\d+)t /.exec(title);
    const material = /\b(Aluminum|Steel)\b/.exec(title);
    const pitch = /(\d+) DP/.exec(title);
    const bore = WCP_BORES.find(([name]) => title.includes(name));
    if (teeth === null || material === null || pitch === null || bore === undefined) throw new Error(`Can't read ${title}`);
    const centerDistance = /(\d+)t (?:Center Distance|CD)/.exec(title);
    return {
        vendor: "WCP",
        partNumber,
        title,
        teeth: Number(teeth[1]),
        diametralPitch: Number(pitch[1]),
        bore: bore[1],
        material: material[1]!.toUpperCase(),
        ...(centerDistance ? { centerDistance: Number(centerDistance[1]) } : {}),
        pocketed: title.includes("Pocketed"),
        motionX: title.includes("MotionX"),
        rounded: title.includes("Rounded Hex"),
        wide: title.includes('1/2" Wide')
    };
}

// How AndyMark and REV name each bore, in their gears' names
const AM_BORES: Record<string, string> = {
    HEX_3_8: "0.375 in. Hex Bore",
    HEX_1_2: "0.5 in. Hex Bore",
    KEY_8MM: "8 mm Key Bore",
    ROUND_8MM: "8 mm Round Bore",
    FALCON: "Falcon Spline Bore",
    RS550: "0.125 in. Round Bore",
    RS775: "5 mm Round Bore"
};
const REV_BORES: Record<string, string> = { HEX_1_2: "1/2in Hex", SPLINE_XS: "15T Spline", KEY_8MM: "8mm Keyed", RS550: "550 Motor" };
const REV_ROUNDED = new Set(["REV-21-3361", "REV-21-3362", "REV-21-2196"]);

/** An AndyMark gear's listing: its name as AndyMark's, `40 Tooth 20 DP 0.5 in. Hex Bore Steel Pocketed Gear`. */
function amListing(pitch: number, [partNumber, teeth, bore, material, pocketed]: Row): Listing {
    const made = material === "ALUMINUM" ? "Aluminum" : "Steel";
    return {
        vendor: "AM",
        partNumber,
        title: `${teeth} Tooth ${pitch} DP ${AM_BORES[bore]} ${made} ${pocketed ? "Pocketed " : ""}Gear`,
        teeth,
        diametralPitch: pitch,
        bore,
        material,
        pocketed: pocketed ?? false,
        motionX: false,
        rounded: false,
        wide: false
    };
}

/** A REV gear's listing: its name as REV's, `20DP Gear - 1/2in Hex - 18T`. */
function revListing(pitch: number, [partNumber, teeth, bore, material, pocketed]: Row, centerDistance?: number): Listing {
    const rounded = REV_ROUNDED.has(partNumber);
    const cd = centerDistance === undefined ? "" : ` (${centerDistance}T C-C)`;
    return {
        vendor: "REV",
        partNumber,
        title: `${pitch}DP ${material === "BRASS" ? "Brass " : ""}Gear - ${rounded ? "1/2in Rounded Hex" : REV_BORES[bore]} - ${teeth}T${cd}`,
        teeth,
        diametralPitch: pitch,
        bore,
        material,
        ...(centerDistance === undefined ? {} : { centerDistance }),
        pocketed: pocketed ?? false,
        motionX: false,
        rounded,
        wide: false
    };
}

export const LISTINGS = [
    ...CATALOG.map(([partNumber, title]) => readListing(partNumber, title)),
    ...AM_CATALOG.flatMap(({ pitch, rows }) => rows.map((row) => amListing(pitch, row))),
    ...REV_CATALOG.flatMap(({ pitch, rows, centerDistances }) => rows.map((row) => revListing(pitch, row, centerDistances?.[row[0]])))
];

/**
 * Where a gear is sold: the WCP page its catalog lists it under (see `CATALOG`), or a search of its vendor's site for
 * its part number.
 */
export function gearUrl(listing: Listing): string {
    if (listing.vendor !== "WCP") return searchUrl(listing.vendor, listing.partNumber);
    const page = (slug: string): string => `https://wcproducts.com/products/${slug}`;
    if (listing.diametralPitch === 10) return page("10dp-gears");
    if (listing.diametralPitch === 32) return page("32dp-gears");
    const material = listing.material === "ALUMINUM" ? "aluminum" : "steel";
    switch (listing.bore) {
        case "SPLINE_XS":
            return page("splinexs-bore-gears");
        case "SPLINE_XL":
            return page(`${material}-splinexl-gears`);
        case "HEX_3_8":
            return page(`${material}-3-8-hex-bore-gears`);
        case "HEX_1_2":
            return page(listing.pocketed && material === "aluminum" ? "aluminum-hex-bore-pocketed-gears" : `${material}-hex-bore-gears`);
        case "HXL":
            return `https://wcproducts.com/collections/hxl/products/${material}-hxl-bore-gears`;
        default:
            return page("20dp-motor-gears");
    }
}

/** A listing's Teeth option: its teeth, material and variant, as `T14_STEEL_CD16_ROUNDED` and `14T Steel (16T CD, Rounded Hex)`. */
export function teethOption(listing: Listing): [string, string] {
    const variants: [string, string][] = [];
    if (listing.centerDistance !== undefined) variants.push([`CD${listing.centerDistance}`, `${listing.centerDistance}T CD`]);
    if (listing.pocketed) variants.push(["POCKETED", "Pocketed"]);
    if (listing.motionX) variants.push(["MOTION_X", "MotionX"]);
    if (listing.rounded) variants.push(["ROUNDED", "Rounded Hex"]);
    if (listing.wide) variants.push(["WIDE", "1/2 in Wide"]);
    const id = [`T${listing.teeth}`, listing.material, ...variants.map(([id]) => id)].join("_");
    const name = `${listing.teeth}T ${GearMaterial.names![listing.material]}` + (variants.length ? ` (${variants.map(([, name]) => name).join(", ")})` : "");
    return [id, name];
}

const teethOptions = new Map<string, [string, string, number, string]>();
for (const listing of LISTINGS) {
    const [id, name] = teethOption(listing);
    teethOptions.set(id, [id, name, listing.teeth, listing.material]);
}
const sortedTeeth = [...teethOptions.values()].sort(
    (a, b) => a[2] - b[2] || a[3].localeCompare(b[3]) || a[0].length - b[0].length || a[0].localeCompare(b[0])
);
export const GearTeeth = new Enum(
    "GearTeeth",
    sortedTeeth.map(([id]) => id),
    Object.fromEntries(sortedTeeth.map(([id, name]) => [id, name]))
);

// Measuring

/** A gear's shape, in inches and degrees, as its STEP file has it, centered on the origin along Z. */
export interface Measured {
    teeth: number;
    tipRadius: number;
    rootRadius: number;
    // How far its flanks are offset along their normals from a standard tooth's (half the circular pitch thick on the
    // pitch circle): less backlash, and more for a gear thickened to mesh at a wider center distance
    flankOffset: number;
    // A tooth's center, in [0, 360 / teeth)
    toothAngle: number;
    faceWidth: number;
    hubDiameter?: number;
    hubLength?: number;
    bore: { shape: "hex" | "splineXs"; across?: number; roundedDiameter?: number; angle?: number };
    // A slot from the axis out to `outerRadius`, `depth` into the top or bottom end: the hub's, or a face's
    notch?: { angle: number; top: boolean; depth: number; outerRadius: number };
    // Between its walls; a one-sided pocket opens up or down, its web on the other end
    pocket?: { sides: 1 | 2; web: number; opensUp?: boolean; innerDiameter: number; outerDiameter: number; fillet: number };
    // MotionX holes, each a loop of entities: [x, y] points of a line, arc (start, middle, end) or spline
    holes?: { line?: number[][]; arc?: number[][]; spline?: number[][] }[][];
    // Engraved text: where each run of letters is, on which face
    // `logo` where it's WCP's spaced out logo, split by the gap after its W
    text: { angle: number; radius: number; height: number; letters: number; z: number; logo?: boolean }[];
}

const round4 = (value: number): number => pyRound(value, 4);
const round2 = (value: number): number => pyRound(value, 2);
const degrees = (radians: number): number => (((radians * 180) / Math.PI) % 360 + 360) % 360;

interface Face {
    id: number;
    instance: Instance;
    type: string;
    normal: number[];
    origin: number[];
    radius: number;
    minor: number;
    vertices: number[][];
}

/** A STEP file's gear of `teeth`, measured (see `Measured`). */
export function measure(step: StepFile, teeth: number, diametralPitch = 20): Measured {
    // `StepFile`'s loop and edge readers
    const reader = step as unknown as {
        outerLoop(id: number, face: Instance): Instance;
        edge(ref: Ref, tolerance: number): Entity;
    };
    const faces: Face[] = [];
    for (const [id, instances] of step.entities) {
        const instance = instances[0]!;
        if (instance.type !== "ADVANCED_FACE") continue;
        const surface = step.get(instance.args[2]!);
        const face: Face = { id, instance, type: surface.type, normal: [], origin: [], radius: 0, minor: 0, vertices: [] };
        if (["PLANE", "CYLINDRICAL_SURFACE", "TOROIDAL_SURFACE"].includes(surface.type)) {
            const placement = step.get(surface.args[1]!);
            face.normal = step.direction(placement.args[2]!);
            face.origin = step.point(placement.args[1]!);
            if (surface.type !== "PLANE") face.radius = (surface.args[2] as number) * step.inchesPerUnit;
            if (surface.type === "TOROIDAL_SURFACE") face.minor = (surface.args[3] as number) * step.inchesPerUnit;
        }
        for (const bound of instance.args[1] as Ref[]) {
            const loop = step.get(step.get(bound).args[1]!);
            if (loop.type !== "EDGE_LOOP") continue;
            for (const oriented of loop.args[1] as Ref[]) {
                const edge = step.get(step.get(oriented).args[3]!);
                face.vertices.push(step.point(edge.args[1]!), step.point(edge.args[2]!));
            }
        }
        faces.push(face);
    }
    const radial = (v: readonly number[]): number => Math.hypot(v[0]!, v[1]!);
    const reach = (face: Face): number => Math.max(...face.vertices.map(radial));
    const alongZ = (face: Face): boolean => face.normal.length > 0 && Math.abs(Math.abs(face.normal[2]!) - 1) < 1e-6;
    const onAxis = (face: Face): boolean => alongZ(face) && radial(face.origin) < 1e-4;
    const planes = faces.filter((face) => face.type === "PLANE" && alongZ(face));
    const sides = faces.filter((face) => face.type === "PLANE" && Math.abs(face.normal[2]!) < 1e-6);
    const cylinders = faces.filter((face) => face.type === "CYLINDRICAL_SURFACE" && onAxis(face));
    const z = (face: Face): number => face.origin[2]!;
    const distance = (face: Face): number => Math.abs(face.normal[0]! * face.origin[0]! + face.normal[1]! * face.origin[1]!);

    // Teeth: their faces are the planes reaching furthest out
    const outmost = Math.max(...planes.map(reach));
    const toothFaces = planes.filter((face) => reach(face) > outmost - 0.05);
    const half = Math.max(...toothFaces.map((face) => Math.abs(z(face))));
    const top = Math.max(...planes.map((face) => Math.abs(z(face))));
    const length = (point: Point): number => Math.hypot(point.x, point.y);
    // The teeth's outline: the end whose outer loop keeps furthest from the axis, as a notch can join an end's to its bore
    const outlines = toothFaces
        .filter((face) => Math.abs(Math.abs(z(face)) - half) < 1e-4)
        .map((face) => {
            const outline: [Point, Point][] = [];
            for (const ref of reader.outerLoop(face.id, face.instance).args[1] as Ref[]) {
                const points = densePoints(reader.edge(ref, 1e-5));
                for (let i = 0; i + 1 < points.length; i++) outline.push([points[i]!, points[i + 1]!]);
            }
            return outline;
        });
    const nearest = (outline: [Point, Point][]): number => Math.min(...outline.map(([point]) => length(point)));
    const segments = outlines.reduce((a, b) => (nearest(b) > nearest(a) ? b : a));
    const tipRadius = Math.max(...segments.map(([point]) => length(point)));
    const rootRadius = Math.min(...segments.map(([point]) => length(point)));
    const pitchRadius = teeth / diametralPitch / 2;
    const tips = segments.filter(([point]) => length(point) > tipRadius - 0.001).map(([point]) => Math.atan2(point.y, point.x));
    const crossings: number[] = [];
    for (const [a, b] of segments) {
        const [ra, rb] = [length(a), length(b)];
        if ((ra - pitchRadius) * (rb - pitchRadius) < 0) {
            const t = (pitchRadius - ra) / (rb - ra);
            crossings.push(Math.atan2(a.y + t * (b.y - a.y), a.x + t * (b.x - a.x)));
        }
    }
    crossings.sort((a, b) => a - b);
    const spans: [number, number][] = [];
    crossings.forEach((start, i) => {
        const stop = i + 1 < crossings.length ? crossings[i + 1]! : crossings[0]! + 2 * Math.PI;
        const holdsTip = tips.some((tip) => {
            while (tip < start) tip += 2 * Math.PI;
            return tip < stop;
        });
        if (holdsTip) spans.push([start, stop]);
    });
    const thickness = spans.reduce((sum, [a, b]) => sum + (b - a) * pitchRadius, 0) / spans.length;
    // A normal offset turns an involute about its base circle, thickening the tooth twice it over cos α on the pitch circle
    const flankOffset = ((thickness - Math.PI / (2 * diametralPitch)) / 2) * Math.cos((PRESSURE_ANGLE * Math.PI) / 180);
    const centers = spans.map(([a, b]) => degrees((a + b) / 2) % (360 / teeth)).sort((a, b) => a - b);

    // Hub: the largest cylinder reaching its ends
    const hubFaces = cylinders.filter((face) => face.vertices.some((v) => Math.abs(Math.abs(v[2]!) - top) < 2e-3));
    const hubRadius = hubFaces.length ? Math.max(...hubFaces.map((face) => face.radius)) : undefined;
    const hasHub = hubRadius !== undefined && top > half + 0.005;

    // Bore: a hex's flats run most of the way through (a notch in a face cuts one short), six at one distance, the nearest
    // such (MotionX slots' sides are planes through it too, further out)
    const throughPlanes = new Map<number, Map<string, Face>>();
    for (const face of sides) {
        const zs = face.vertices.map((v) => v[2]!);
        if (Math.max(...zs) - Math.min(...zs) <= top || distance(face) < 0.1 || distance(face) > rootRadius - 0.05) continue;
        const at = round2(distance(face));
        if (!throughPlanes.has(at)) throughPlanes.set(at, new Map());
        throughPlanes.get(at)!.set(face.normal.map((n) => n.toFixed(3)).join(), face);
    }
    const flats = [...[...throughPlanes].sort(([a], [b]) => a - b).find(([, byNormal]) => byNormal.size === 6)?.[1].values() ?? []];
    let bore: Measured["bore"] = { shape: "splineXs" };
    if (flats.length === 6) {
        const across = (2 * flats.reduce((sum, face) => sum + distance(face), 0)) / 6;
        const flat = degrees(Math.atan2(flats[0]!.normal[1]!, flats[0]!.normal[0]!)) % 60;
        const rounded = cylinders.find((face) => face.radius > across / 2 + 0.005 && face.radius < across / Math.sqrt(3) - 0.002);
        bore = {
            shape: "hex",
            across: round4(across),
            ...(rounded ? { roundedDiameter: round4(2 * rounded.radius) } : {}),
            // A corner's angle: 30 degrees from a flat's normal
            angle: round2((flat + 30) % 60)
        };
    }

    // Notch: a slot 1/16 in. wide, out from the bore, a little way into an end (letters' sides are far shallower)
    const notchFaces = sides.filter((face) => {
        const zs = face.vertices.map((v) => v[2]!);
        return Math.abs(distance(face) - 0.03125) < 0.001 && Math.max(...zs) - Math.min(...zs) > 0.01 && Math.max(...zs.map(Math.abs)) > top - 1e-3;
    });
    let notch: Measured["notch"];
    if (notchFaces.length) {
        const vertices = notchFaces.flatMap((face) => face.vertices);
        const x = vertices.reduce((sum, v) => sum + v[0]!, 0);
        const y = vertices.reduce((sum, v) => sum + v[1]!, 0);
        const zs = vertices.map((v) => Math.abs(v[2]!));
        notch = {
            angle: round2(degrees(Math.atan2(y, x))),
            top: vertices.some((v) => v[2]! > 0 && Math.abs(v[2]! - top) < 1e-3),
            depth: round4(Math.max(...zs) - Math.min(...zs)),
            outerRadius: round4(Math.max(...vertices.map(radial)))
        };
    }

    // Pocket: filleted all round, so its fillets are tori, between its walls
    const tori = faces.filter((face) => face.type === "TOROIDAL_SURFACE");
    let pocket: Measured["pocket"];
    if (tori.length) {
        // The web's faces reach past the fillets' centers, where a notch's floor doesn't
        const centers = Math.min(...tori.map((face) => face.radius));
        const webs = [...new Set(planes.filter((face) => reach(face) > centers).map((face) => round4(z(face))))].filter(
            (level) => Math.abs(level) < half - 0.01
        );
        const fillet = tori[0]!.minor;
        const twoSided = webs.length === 2 && Math.abs(webs[0]! + webs[1]!) < 1e-3;
        // A one-sided pocket's web is on the end it doesn't open from
        const web = webs.reduce((a, b) => (Math.abs(a) > Math.abs(b) ? a : b));
        pocket = {
            sides: twoSided ? 2 : 1,
            web: round4(twoSided ? 2 * Math.abs(webs[0]!) : half - Math.abs(web)),
            ...(twoSided ? {} : { opensUp: web < 0 }),
            innerDiameter: round4(2 * (Math.min(...tori.map((face) => face.radius)) - fillet)),
            outerDiameter: round4(2 * (Math.max(...tori.map((face) => face.radius)) + fillet)),
            fillet: round4(fillet)
        };
    }

    // MotionX: holes through the web, off the axis, seen in whichever end the web's on
    let holes: Measured["holes"];
    if (faces.some((face) => face.type === "CYLINDRICAL_SURFACE" && alongZ(face) && radial(face.origin) > 0.5 && face.radius > 0.07)) {
        const ends = planes.filter((face) => Math.abs(Math.abs(z(face)) - half) < 1e-4).sort((a, b) => reach(b) - reach(a));
        for (const face of ends) {
            const outer = reader.outerLoop(face.id, face.instance);
            const found: NonNullable<Measured["holes"]> = [];
            for (const bound of face.instance.args[1] as Ref[]) {
                const loop = step.get(step.get(bound).args[1]!);
                if (loop === outer || loop.type !== "EDGE_LOOP") continue;
                const entities = (loop.args[1] as Ref[]).map((ref) => reader.edge(ref, 1e-4));
                // Not the bore's (a notch can join it to the face), out past its corners
                const boreReach = bore.across === undefined ? 0.2 : bore.across / Math.sqrt(3);
                if (Math.min(...entities.flatMap((entity) => densePoints(entity).map(length))) < boreReach + 0.02) continue;
                // A #10 hole's round (0.098 in.), where the bore's corners and the engraved letters' curves are smaller
                if (!entities.some((entity) => entity instanceof Arc && arcRadius(entity) > 0.09 && arcRadius(entity) < 0.2)) continue;
                const xy = (point: Point): number[] => [round4(point.x), round4(point.y)];
                found.push(
                    entities.map((entity) =>
                        entity instanceof Line
                            ? { line: [xy(entity.start), xy(entity.end)] }
                            : entity instanceof Arc
                              ? { arc: [xy(entity.start), xy(entity.mid), xy(entity.end)] }
                              : { spline: (entity as FitSpline).points.map(xy) }
                    )
                );
            }
            if (found.length > (holes?.length ?? 0)) holes = found;
        }
    }

    // Text: letters engraved a little into an end, each a face; a run of them is split where they're far apart
    const letters = planes.filter((face) =>
        [half, -half, top, -top].some((level) => Math.abs(z(face) - level) < 0.004 && Math.abs(z(face) - level) > 1e-5)
    );
    const text: Measured["text"] = [];
    const logos = new Set<unknown>();
    for (const level of new Set(letters.map((face) => round4(z(face))))) {
        const each = letters
            .filter((face) => round4(z(face)) === level)
            .map((face) => {
                const x = face.vertices.reduce((sum, v) => sum + v[0]!, 0) / face.vertices.length;
                const y = face.vertices.reduce((sum, v) => sum + v[1]!, 0) / face.vertices.length;
                const radii = face.vertices.map(radial);
                return { angle: Math.atan2(y, x), radius: Math.hypot(x, y), inner: Math.min(...radii), outer: Math.max(...radii) };
            })
            .sort((a, b) => a.angle - b.angle);
        const gapBefore = (i: number): number =>
            ((each[i]!.angle - each[(i + each.length - 1) % each.length]!.angle + 4 * Math.PI) % (2 * Math.PI) || 2 * Math.PI) *
            each[i]!.radius;
        let start = 0;
        each.forEach((_, i) => {
            if (gapBefore(i) > gapBefore(start)) start = i;
        });
        const runs: (typeof each)[] = [[]];
        for (let k = 0; k < each.length; k++) {
            const i = (start + k) % each.length;
            const run = runs[runs.length - 1]!;
            const height = run.length ? Math.max(...run.map((l) => l.outer)) - Math.min(...run.map((l) => l.inner)) : 0;
            if (run.length && gapBefore(i) > 1.6 * height) runs.push([]);
            runs[runs.length - 1]!.push(each[i]!);
        }
        // WCP's W is wide, so the gap after it splits its logo: join a letter and two beside it back up
        for (let i = 0; i + 1 < runs.length; i++) {
            const [a, b] = [runs[i]!, runs[i + 1]!];
            const apart = ((b[0]!.angle - a[a.length - 1]!.angle + 4 * Math.PI) % (2 * Math.PI)) * a[0]!.radius;
            if (a.length + b.length === 3 && Math.min(a.length, b.length) === 1 && apart < 0.2 + 3 * (a[0]!.outer - a[0]!.inner)) {
                runs.splice(i, 2, [...a, ...b]);
                logos.add(runs[i]!);
            }
        }
        for (const run of runs) {
            const sin = run.reduce((sum, letter) => sum + Math.sin(letter.angle), 0);
            const cos = run.reduce((sum, letter) => sum + Math.cos(letter.angle), 0);
            const inner = Math.min(...run.map((letter) => letter.inner));
            const outer = Math.max(...run.map((letter) => letter.outer));
            // A letter's height, across the circle: the run's is more, as it curves round
            const heights = run.map((letter) => letter.outer - letter.inner).sort((a, b) => a - b);
            text.push({
                angle: round2(degrees(Math.atan2(sin, cos))),
                radius: round4((inner + outer) / 2),
                height: round4(heights[Math.floor(heights.length / 2)]!),
                letters: run.length,
                z: round4(level),
                ...(logos.has(run) ? { logo: true } : {})
            });
        }
    }
    text.sort((a, b) => a.z - b.z || a.angle - b.angle);

    return {
        teeth,
        tipRadius: round4(tipRadius),
        rootRadius: round4(rootRadius),
        flankOffset: round4(flankOffset),
        toothAngle: round2(centers[Math.floor(centers.length / 2)]!),
        faceWidth: round4(2 * half),
        ...(hasHub ? { hubDiameter: round4(2 * hubRadius), hubLength: round4(2 * top) } : {}),
        bore,
        ...(notch ? { notch } : {}),
        ...(pocket ? { pocket } : {}),
        ...(holes ? { holes } : {}),
        text
    };
}

/** The center of the circle through an arc's points. */
function arcCenter({ start: a, mid: b, end: c }: Arc): Point {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    const square = (p: Point): number => p.x * p.x + p.y * p.y;
    return new Point(
        (square(a) * (b.y - c.y) + square(b) * (c.y - a.y) + square(c) * (a.y - b.y)) / d,
        (square(a) * (c.x - b.x) + square(b) * (a.x - c.x) + square(c) * (b.x - a.x)) / d
    );
}

function arcRadius(arc: Arc): number {
    const center = arcCenter(arc);
    return Math.hypot(arc.start.x - center.x, arc.start.y - center.y);
}

/** Points along an edge, close enough to measure it by. */
function densePoints(entity: Entity): Point[] {
    if (entity instanceof Line) return [entity.start, entity.end];
    if (entity instanceof FitSpline) return [...entity.points];
    if (!(entity instanceof Arc)) return [];
    const { start: a, mid: b, end: c } = entity;
    const center = arcCenter(entity);
    const radius = arcRadius(entity);
    const angle = (p: Point): number => Math.atan2(p.y - center.y, p.x - center.x);
    const from = angle(a);
    const turn = (p: Point): number => (((angle(p) - from) % (2 * Math.PI)) + 4 * Math.PI) % (2 * Math.PI);
    let sweep = turn(c);
    if (turn(b) > sweep) sweep -= 2 * Math.PI;
    return Array.from({ length: 41 }, (_, i) => {
        const t = from + (sweep * i) / 40;
        return new Point(center.x + radius * Math.cos(t), center.y + radius * Math.sin(t));
    });
}

// Measuring a vendor's gear in sections: its teeth fitted from a section across them, and everything inside their
// roots and beyond their faces cut into layers, as the pulleys' molded cores are (pulleyTables.ts). Node only: it reads
// STEP files with OpenCascade

/** A gear's teeth, in inches and degrees, about Z, its teeth's faces centered on the origin. */
export interface TeethForm {
    teeth: number;
    diametralPitch: number;
    // Fitted to its flanks' involutes: their base circle, about the pitch circle
    pressureAngle: number;
    tipRadius: number;
    rootRadius: number;
    // As `Measured`'s: from a standard tooth, half the circular pitch thick on the pitch circle
    flankOffset: number;
    // A tooth's center, in [0, 360 / teeth)
    toothAngle: number;
    faceWidth: number;
}

/** A gear measured from its vendor's STEP file: its teeth, and its layers (mm), inside `coreRadius` across its teeth. */
export interface Sectioned extends TeethForm {
    // Its ends, from its teeth's middle
    bottom: number;
    top: number;
    coreRadius: number;
    layers: SectionLayer[];
    cones: Cone[];
    // Its vendor's model's, in cubic inches: what it's built to
    volume: number;
}

/**
 * A cone about the axis (mm, from its teeth's middle): a chamfer or countersink. `hole` where its material is outside
 * it, as a bore's countersink, and inside it, as a hub's chamfer. The layers it's in are its fuller end's section, and
 * the feature cuts the rest away: the ring between that end's radius and the cone.
 */
export interface Cone {
    bottom: number;
    top: number;
    bottomRadius: number;
    topRadius: number;
    hole: boolean;
}

const MM_PER_INCH = 25.4;
// Layers thinner than this (mm) join the one below: WCP's engraving is 0.0254 mm deep
const THIN_LAYER = 0.05;
// How far inside its roots a gear's core reaches across its teeth (mm): its teeth, and the rest beyond, are Robot gear's
const CORE_INSET = 0.25;

export interface SectionedListing {
    partNumber: string;
    teeth: number;
    diametralPitch: number;
}

/**
 * Measures each of `listings` from `<stepFolder>/<part number>.step`, calling `save` with each as it's measured.
 */
export async function measureSectioned(
    stepFolder: string,
    listings: readonly SectionedListing[],
    // `middle`: its teeth's middle along Z, in inches, from the STEP file's origin
    save: (partNumber: string, measured: Sectioned, middle: number) => void
): Promise<void> {
    const nodeFs = await import("node:fs");
    const { join } = await import("../../fs/src/util/path.ts");
    const { loadGeometryKernel } = await import("../../fs/src/eval/geometry-node.ts");
    const geometry = await import("../../fs/src/eval/geometry.ts");
    await loadGeometryKernel();
    // opencascade.js's typings give its enums and overloads poorly
    const oc = geometry.occ() as any;
    const progress = () => new oc.Message_ProgressRange_1();
    const round = (value: number): number => pyRound(value, 4);
    const point = (p: any): [number, number] => [round(p.X()), round(p.Y())];

    const entity = (edge: any, reversed: boolean): SectionEntity => {
        const curve = new oc.BRepAdaptor_Curve_2(oc.TopoDS.Edge_1(edge));
        let [first, last] = [curve.FirstParameter(), curve.LastParameter()];
        if (reversed) [first, last] = [last, first];
        const at = (t: number) => point(curve.Value(t));
        const type = curve.GetType();
        if (type === oc.GeomAbs_CurveType.GeomAbs_Line) return { line: [...at(first), ...at(last)] };
        if (type === oc.GeomAbs_CurveType.GeomAbs_Circle) {
            const circle = curve.Circle();
            if (Math.abs(Math.abs(last - first) - 2 * Math.PI) < 1e-9) return { circle: [...point(circle.Location()), round(circle.Radius())] };
            return { arc: [...at(first), ...at((first + last) / 2), ...at(last)] };
        }
        return { spline: Array.from({ length: 13 }, (_, i) => at(first + ((last - first) * i) / 12)) };
    };
    const wires = (face: any): any[] => {
        const outer = oc.BRepTools.OuterWire(oc.TopoDS.Face_1(face));
        const found = [outer];
        const explorer = new oc.TopExp_Explorer_2(face, oc.TopAbs_ShapeEnum.TopAbs_WIRE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
        for (; explorer.More(); explorer.Next()) if (!explorer.Current().IsSame(outer)) found.push(explorer.Current());
        return found;
    };
    const edges = (wire: any): [any, boolean][] => {
        const found: [any, boolean][] = [];
        const explorer = new oc.BRepTools_WireExplorer_2(oc.TopoDS.Wire_1(wire));
        for (; explorer.More(); explorer.Next()) found.push([explorer.Current(), explorer.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED]);
        return found;
    };
    const loops = (face: any): SectionEntity[][] => wires(face).map((wire) => edges(wire).map(([edge, reversed]) => entity(edge, reversed)));
    const planeHeight = (face: any): number | undefined => {
        const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
        if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Plane) return undefined;
        const plane = surface.Plane();
        return Math.abs(Math.abs(plane.Axis().Direction().Z()) - 1) < 1e-9 ? plane.Location().Z() : undefined;
    };
    // The faces of `shape`'s section at `z`, out to `radius`: what of a disk there is inside it
    const section = (shape: any, z: number, radius: number): any[] => {
        const axes = new oc.gp_Ax2_3(new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1));
        const wire = new oc.BRepBuilderAPI_MakeWire_2(new oc.BRepBuilderAPI_MakeEdge_8(new oc.gp_Circ_2(axes, radius)).Edge()).Wire();
        const disk = new oc.BRepBuilderAPI_MakeFace_16(new oc.gp_Pln_3(new oc.gp_Pnt_3(0, 0, z), new oc.gp_Dir_4(0, 0, 1)), wire, true).Face();
        return geometry.subshapes(new oc.BRepAlgoAPI_Common_3(shape, disk, progress()).Shape(), "FACE");
    };

    for (const listing of listings) {
        oc.FS.writeFile("/gear.step", nodeFs.readFileSync(join(stepFolder, `${listing.partNumber}.step`)));
        const reader = new oc.STEPControl_Reader_1();
        reader.ReadFile("/gear.step");
        reader.TransferRoots(progress());
        let shape = geometry.compound(geometry.subshapes(reader.OneShape(), "SOLID"));

        // Turn its axis to Z, and center it there: the axis most of its round faces turn about. Its bounds won't do:
        // a gear of odd teeth isn't centered in them
        const votes = [0, 0, 0];
        const places = new Map<string, { axis: number; at: number[]; count: number }>();
        for (const face of geometry.subshapes(shape, "FACE")) {
            const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
            const type = surface.GetType();
            const axis =
                type === oc.GeomAbs_SurfaceType.GeomAbs_Cylinder
                    ? surface.Cylinder().Axis()
                    : type === oc.GeomAbs_SurfaceType.GeomAbs_Torus
                      ? surface.Torus().Axis()
                      : type === oc.GeomAbs_SurfaceType.GeomAbs_Cone
                        ? surface.Cone().Axis()
                        : undefined;
            if (axis === undefined) continue;
            const direction = [axis.Direction().X(), axis.Direction().Y(), axis.Direction().Z()];
            const along = direction.findIndex((value) => Math.abs(Math.abs(value) - 1) < 1e-6);
            if (along < 0) continue;
            votes[along]!++;
            const location = axis.Location();
            // Where it crosses the plane across it, in the turned gear's X and Y
            const at = [[location.Y(), location.Z()], [location.Z(), location.X()], [location.X(), location.Y()]][along]!;
            const key = `${along} ${at.map((value) => value.toFixed(3)).join()}`;
            const place = places.get(key) ?? { axis: along, at, count: 0 };
            place.count++;
            places.set(key, place);
        }
        const axis = votes.indexOf(Math.max(...votes));
        const center = [...places.values()].filter((place) => place.axis === axis).reduce((a, b) => (b.count > a.count ? b : a)).at;
        // A turn taking `axis` to Z: X, Y, Z go round
        const turn = new oc.gp_Trsf_1();
        if (axis === 0) turn.SetValues(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0);
        if (axis === 1) turn.SetValues(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0);
        shape = new oc.BRepBuilderAPI_Transform_2(shape, turn, true).Shape();
        const centered = new oc.gp_Trsf_1();
        centered.SetTranslation_1(new oc.gp_Vec_4(-center[0]!, -center[1]!, 0));
        shape = new oc.BRepBuilderAPI_Transform_2(shape, centered, true).Shape();
        const [lo, hi] = geometry.shapeBounds([shape]);

        // Its faces across the axis: their heights, and how far out each reaches
        const heights: number[] = [];
        const ends: { z: number; reach: number }[] = [];
        for (const face of geometry.subshapes(shape, "FACE")) {
            const z = planeHeight(face);
            if (z === undefined) continue;
            if (!heights.some((each) => Math.abs(each - z) < 1e-4)) heights.push(z);
            const reach = Math.max(
                ...geometry.subshapes(face, "VERTEX").map((vertex: any) => {
                    const p = oc.BRep_Tool.Pnt(oc.TopoDS.Vertex_1(vertex));
                    return Math.hypot(p.X(), p.Y());
                })
            );
            ends.push({ z, reach });
        }
        // Its cones about the axis: where each ends becomes a layer's end too
        const cones: Cone[] = [];
        for (const face of geometry.subshapes(shape, "FACE")) {
            const surface = new oc.BRepAdaptor_Surface_2(oc.TopoDS.Face_1(face), true);
            if (surface.GetType() !== oc.GeomAbs_SurfaceType.GeomAbs_Cone) continue;
            const cone = surface.Cone();
            const axis = cone.Axis();
            if (Math.abs(Math.abs(axis.Direction().Z()) - 1) > 1e-6 || Math.hypot(axis.Location().X(), axis.Location().Y()) > 1e-3) continue;
            const [faceLo, faceHi] = geometry.shapeBounds([face]);
            // Its radius grows along its axis by the tangent of its half angle
            const radius = (z: number): number =>
                cone.RefRadius() + Math.tan(cone.SemiAngle()) * (z - axis.Location().Z()) * axis.Direction().Z();
            // A cone's face normal points away from its axis: reversed, its material is outside it
            cones.push({
                bottom: faceLo[2],
                top: faceHi[2],
                bottomRadius: radius(faceLo[2]),
                topRadius: radius(faceHi[2]),
                hole: face.Orientation_1() === oc.TopAbs_Orientation.TopAbs_REVERSED
            });
            for (const z of [faceLo[2], faceHi[2]]) if (!heights.some((each) => Math.abs(each - z) < 1e-4)) heights.push(z);
        }
        heights.sort((a, b) => a - b);
        const outerRadius = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
        // Where to cut a layer: by its middle, or by a cone in it, at the cone's fuller end. A countersink's layer is
        // cut just past its narrow end, in the bore beyond: a bore's splines meet it there, and the next layer's section
        // is alike, so the two join. Its own side of the teeth's faces, as a layer across them is cut to the core
        const cutAt = (bottom: number, top: number): number => {
            // A countersink first: a chamfer on the teeth is cut from them, not from the core
            const inLayer = cones.filter((each) => each.bottom < top - 1e-6 && each.top > bottom + 1e-6);
            const cone = inLayer.find((each) => each.hole) ?? inLayer[0];
            if (cone === undefined) return (bottom + top) / 2;
            const smallerAtBottom = cone.bottomRadius < cone.topRadius;
            const atBottom = cone.hole ? smallerAtBottom : !smallerAtBottom;
            const inside = atBottom ? bottom + Math.min(0.01, (top - bottom) / 4) : top - Math.min(0.01, (top - bottom) / 4);
            if (!cone.hole) return inside;
            const beyond = atBottom ? cone.bottom - 0.01 : cone.top + 0.01;
            const inTeeth = (z: number): boolean => z >= faceBottom - 1e-6 && z <= faceTop + 1e-6;
            return beyond > heights[0]! && beyond < heights.at(-1)! && inTeeth(beyond) === inTeeth((bottom + top) / 2) ? beyond : inside;
        };

        // Its teeth: between the faces reaching out to their tips, their ends, and the cones chamfering their tips. Failing
        // those, between the layers whose sections reach furthest out
        const bound = Math.max(hi[0], hi[1], -lo[0], -lo[1]);
        let teethEnds = [
            ...ends.filter((end) => end.reach > bound - 0.1).map((end) => end.z),
            ...cones.filter((cone) => Math.max(cone.bottomRadius, cone.topRadius) > bound - 0.1).flatMap((cone) => [cone.bottom, cone.top])
        ];
        if (teethEnds.length < 2) {
            const reaches = heights.slice(0, -1).map((bottom, i) => {
                const faces = section(shape, (bottom + heights[i + 1]!) / 2, outerRadius);
                const points = faces.flatMap((face: any) => edges(wires(face)[0]).flatMap(([edge]) => geometry.edgePolyline(edge, 0.01)));
                return { bottom, top: heights[i + 1]!, reach: Math.max(0, ...points.map((p) => Math.hypot(p[0], p[1]))) };
            });
            const tip = Math.max(...reaches.map((layer) => layer.reach));
            teethEnds = reaches.filter((layer) => layer.reach > tip - 0.1).flatMap((layer) => [layer.bottom, layer.top]);
        }
        const [faceBottom, faceTop] = [Math.min(...teethEnds), Math.max(...teethEnds)];
        const middle = (faceBottom + faceTop) / 2;
        const across = heights
            .slice(0, -1)
            .map((bottom, i) => ({ bottom, top: heights[i + 1]! }))
            .filter((layer) => layer.bottom >= faceBottom - 1e-6 && layer.top <= faceTop + 1e-6);
        // The teeth's outline: the outer loop of the outermost face (a pocket parts a hub from its teeth), from the
        // thickest layer across them whose section reaches their tips: OpenCascade's section of one sometimes leaves
        // the teeth out
        const reach = (points: [number, number][]): number => Math.max(...points.map(([x, y]) => Math.hypot(x, y)));
        let outline: [number, number][] = [];
        for (const layer of [...across].sort((a, b) => b.top - b.bottom - (a.top - a.bottom))) {
            const outlines = section(shape, (layer.bottom + layer.top) / 2, outerRadius).map((face: any) =>
                edges(wires(face)[0])
                    .flatMap(([edge, reversed]) => {
                        const points = geometry.edgePolyline(edge, 0.002);
                        return reversed ? points.reverse() : points;
                    })
                    .map((p): [number, number] => [p[0] / MM_PER_INCH, p[1] / MM_PER_INCH])
            );
            outline = outlines.reduce((a: [number, number][], b: [number, number][]) => (reach(b) > reach(a) ? b : a), []);
            if (outline.length && reach(outline) > (bound - 0.1) / MM_PER_INCH) break;
        }
        const teeth = measureTeeth(outline, listing.teeth, listing.diametralPitch);
        if (Object.values(teeth).some((value) => Number.isNaN(value))) throw new Error(`${listing.partNumber}'s teeth didn't measure: ${JSON.stringify(teeth)}`);

        // Its core: across its teeth, inside their roots; beyond them, all of it
        const coreRadius = teeth.rootRadius * MM_PER_INCH - CORE_INSET;
        const layers: SectionLayer[] = [];
        for (let i = 0; i + 1 < heights.length; i++) {
            const [bottom, top] = [heights[i]! - middle, heights[i + 1]! - middle];
            if (top - bottom < THIN_LAYER) {
                const previous = layers.at(-1);
                if (previous !== undefined) previous.top = round(top);
                continue;
            }
            const across = heights[i]! >= faceBottom - 1e-6 && heights[i + 1]! <= faceTop + 1e-6;
            // A gear is solid at every height: OpenCascade's section sometimes comes back empty, so try a little higher
            const at = cutAt(heights[i]!, heights[i + 1]!);
            let faces: SectionEntity[][][] = [];
            for (let attempt = 0; attempt < 4 && !faces.length; attempt++) {
                faces = section(shape, at + attempt * 0.002, across ? coreRadius : outerRadius).map(loops);
            }
            if (!faces.length) throw new Error(`${listing.partNumber}'s section at ${at} mm is empty`);
            // Alike to 0.01 mm, a layer joins the one below: sections cut a little apart differ in their splines' last
            // places, and joining their near alike faces leaves slivers
            const alike = (a: unknown): string => JSON.stringify(a, (_, value) => (typeof value === "number" ? Math.round(value * 100) : value));
            const previous = layers.at(-1);
            if (previous !== undefined && alike(previous.faces) === alike(faces)) previous.top = round(top);
            else layers.push({ bottom: round(bottom), top: round(top), faces });
        }
        // A thin first layer joins the one above it
        if (layers.length && layers[0]!.bottom > heights[0]! - middle + 1e-6) layers[0]!.bottom = round(heights[0]! - middle);

        save(listing.partNumber, {
            ...teeth,
            faceWidth: round((faceTop - faceBottom) / MM_PER_INCH),
            bottom: round((heights[0]! - middle) / MM_PER_INCH),
            top: round((heights.at(-1)! - middle) / MM_PER_INCH),
            coreRadius: round(coreRadius / MM_PER_INCH),
            // One of each: a cone is often in pieces, as each tooth's chamfered tip
            cones: [
                ...new Map(
                    cones.map((cone) => {
                        const each = {
                            bottom: round(cone.bottom - middle),
                            top: round(cone.top - middle),
                            bottomRadius: round(cone.bottomRadius),
                            topRadius: round(cone.topRadius),
                            hole: cone.hole
                        };
                        return [JSON.stringify(each), each];
                    })
                ).values()
            ],
            volume: round(meshVolume(geometry, shape) / MM_PER_INCH ** 3),
            layers
        }, middle / MM_PER_INCH);
    }
}

/**
 * A shape's volume, from its mesh: OpenCascade's integral of WCP's STEP files' is 11% to 15% short (WCP-0901's
 * 0.1263 cubic inches, where its section times its length is 0.1416).
 */
export function meshVolume(geometry: typeof import("../../fs/src/eval/geometry.ts"), shape: unknown): number {
    geometry.meshShape(shape as never, 0.005);
    let volume = 0;
    for (const face of geometry.subshapes(shape as never, "FACE")) {
        const { points, triangles } = geometry.faceMesh(face);
        for (const [a, b, c] of triangles) {
            const [p, q, r] = [points[a]!, points[b]!, points[c]!];
            volume += (p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0])) / 6;
        }
    }
    return Math.abs(volume);
}

const involute = (angle: number): number => Math.tan(angle) - angle;

/**
 * A gear's teeth, from its outline across them (inches, closed, in order): its tips and roots, the pressure angle whose
 * involutes its flanks fit best, its flanks' offset from a standard tooth's, and where its first tooth is.
 */
export function measureTeeth(outline: readonly [number, number][], teeth: number, diametralPitch: number): Omit<TeethForm, "faceWidth"> {
    const radius = ([x, y]: readonly [number, number]): number => Math.hypot(x, y);
    const tipRadius = Math.max(...outline.map(radius));
    const rootRadius = Math.min(...outline.map(radius));
    const pitchRadius = teeth / diametralPitch / 2;
    const segments = outline.map((p, i): [[number, number], [number, number]] => [p, outline[(i + 1) % outline.length]!]);
    const tips = outline.filter((p) => radius(p) > tipRadius - 0.001).map(([x, y]) => Math.atan2(y, x));

    // Each tooth's angular span at `r`: from one crossing of the circle to the next, about a tip
    const spans = (r: number): [number, number][] => {
        const crossings: number[] = [];
        for (const [a, b] of segments) {
            const [ra, rb] = [radius(a), radius(b)];
            if ((ra - r) * (rb - r) < 0) {
                const t = (r - ra) / (rb - ra);
                crossings.push(Math.atan2(a[1] + t * (b[1] - a[1]), a[0] + t * (b[0] - a[0])));
            }
        }
        crossings.sort((a, b) => a - b);
        const found: [number, number][] = [];
        crossings.forEach((start, i) => {
            const stop = i + 1 < crossings.length ? crossings[i + 1]! : crossings[0]! + 2 * Math.PI;
            if (tips.some((tip) => { while (tip < start) tip += 2 * Math.PI; return tip < stop; })) found.push([start, stop]);
        });
        return found;
    };
    const thickness = (r: number): number => {
        const found = spans(r);
        return found.reduce((sum, [a, b]) => sum + (b - a), 0) / found.length;
    };

    // An involute flank's half angle less its involute function is the same at every radius: the base circle where it's
    // most nearly so is the flanks'
    // Above the base circle of any standard angle, where small gears' flanks are still involute
    const low = Math.max(rootRadius + 0.35 * (tipRadius - rootRadius), 0.985 * pitchRadius);
    const high = tipRadius - 0.15 * (tipRadius - rootRadius);
    const radii = Array.from({ length: 9 }, (_, i) => low + ((high - low) * i) / 8);
    const half = radii.map((r) => thickness(r) / 2);
    const spread = (base: number): number => {
        const values = radii.map((r, i) => half[i]! + involute(Math.acos(Math.min(1, base / r))));
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        return values.reduce((sum, value) => sum + (value - mean) ** 2, 0);
    };
    let best = 0.8 * pitchRadius;
    for (let base = 0.8 * pitchRadius; base < Math.min(0.995 * pitchRadius, low); base += pitchRadius / 4000) if (spread(base) < spread(best)) best = base;
    const fitted = (Math.acos(best / pitchRadius) * 180) / Math.PI;
    // FRC gears are cut at 14.5 or 20 degrees: the nearer. A large gear's flanks are nearly straight, so its fit is loose
    const pressureAngle = Math.abs(fitted - 14.5) < Math.abs(fitted - 20) ? 14.5 : 20;

    const alpha = (pressureAngle * Math.PI) / 180;
    const flankOffset = ((thickness(pitchRadius) * pitchRadius - Math.PI / (2 * diametralPitch)) / 2) * Math.cos(alpha);
    const centers = spans(pitchRadius)
        .map(([a, b]) => ((((((a + b) / 2) * 180) / Math.PI) % 360) + 360) % 360 % (360 / teeth))
        .sort((a, b) => a - b);
    return {
        teeth,
        diametralPitch,
        pressureAngle,
        tipRadius: pyRound(tipRadius, 4),
        rootRadius: pyRound(rootRadius, 4),
        flankOffset: pyRound(flankOffset, 4),
        toothAngle: pyRound(centers[Math.floor(centers.length / 2)]!, 2)
    };
}

/** WCP's 20 DP gears on its SplineXS, hex and HXL pages, which `measure` reads; every other gear is sectioned. */
export function isMeasured(listing: Listing): boolean {
    return listing.vendor === "WCP" && listing.diametralPitch === 20 && ["SPLINE_XS", "HEX_3_8", "HEX_1_2", "HXL"].includes(listing.bore);
}

const command = scriptArguments(import.meta.url);
if (command?.[0] === "measure") {
    const files = definitionFiles();
    const measured: Record<string, Measured> = {};
    for (const listing of LISTINGS.filter(isMeasured)) {
        const partNumber = listing.partNumber;
        measured[partNumber] = measure(StepFile.read(files, join(command[1]!, `${partNumber}.step`)), listing.teeth);
        console.log(partNumber);
    }
    const { writeFileSync } = await import("node:fs");
    writeFileSync(MEASUREMENTS, jsonDumps(measured, 1) + "\n");
    process.exit();
}
if (command?.[0] === "sections") {
    const nodeFs = await import("node:fs");
    const tryLock = (path: string): boolean => {
        try {
            nodeFs.closeSync(nodeFs.openSync(path, "wx"));
            return true;
        } catch {
            return false;
        }
    };
    const files = definitionFiles();
    const wanted = LISTINGS.filter((listing) => !isMeasured(listing) && (command.length < 3 || command.slice(2).includes(listing.partNumber)));
    // WCP's engraving, where `engravingText` reads it: its STEP files are about Z, as `measure` reads them
    const engraving = (listing: Listing): Measured["text"] => {
        if (listing.vendor !== "WCP") return [];
        const runs = measure(StepFile.read(files, join(command[1]!, `${listing.partNumber}.step`)), listing.teeth, listing.diametralPitch).text;
        try {
            for (const run of runs) engravingText(listing, run, runs);
            return runs;
        } catch (error) {
            console.log(`${listing.partNumber}: no engraving, ${(error as Error).message}`);
            return [];
        }
    };
    await measureSectioned(command[1]!, wanted, (partNumber, measured, middle) => {
        const listing = wanted.find((each) => each.partNumber === partNumber)!;
        const text = engraving(listing).map((run) => ({ ...run, z: pyRound(run.z - middle, 4) }));
        // Locked, so several processes can measure at once: each takes seconds a gear
        const lock = `${SECTIONS_PATH}.lock`;
        while (!tryLock(lock)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
        try {
            const saved: Record<string, SectionedGear> = nodeFs.existsSync(SECTIONS_PATH) ? JSON.parse(nodeFs.readFileSync(SECTIONS_PATH, "utf8")) : {};
            saved[partNumber] = { ...measured, text };
            const sorted = Object.fromEntries(Object.entries(saved).sort(([a], [b]) => a.localeCompare(b)));
            nodeFs.writeFileSync(SECTIONS_PATH, jsonDumps(sorted) + "\n");
        } finally {
            nodeFs.rmSync(lock);
        }
        console.log(`${partNumber}: ${measured.pressureAngle} degrees, ${measured.layers.length} layers, ${text.length} engraved`);
    });
    process.exit();
}

export const MEASURED = JSON.parse(definitionFiles().readText(MEASUREMENTS)) as Record<string, Measured>;
export const SECTIONED: Record<string, Sectioned> =
    definitionFiles().stat(SECTIONS_PATH) !== null ? JSON.parse(definitionFiles().readText(SECTIONS_PATH)) : {};

// What WCP engraves

/**
 * The text of each run of letters WCP engraves on a gear, told apart by how many letters it has: its teeth (`14T`), the
 * center distance it meshes at (`16T-CD`: a standard gear's is its own), its pitch alone (`20DP`) or with its teeth
 * (`24T - 20DP`), and WCP's logo, which is on the back of a gear with its teeth on the front, or beside its teeth and
 * pitch. Where the logo and the teeth are both on one face, the teeth are beside the pitch.
 */
export function engravingText(listing: Listing, run: Measured["text"][number], runs: Measured["text"]): string {
    const apart = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180);
    const pitch = `${listing.diametralPitch}DP`;
    switch (run.letters) {
        case 3: {
            if (run.logo || run.z < 0 || runs.some((other) => other.letters === 8)) return "WCP";
            const pitchRun = runs.find((other) => other.letters === 4 && other.z === run.z);
            const rival = runs.find((other) => other !== run && other.letters === 3 && other.z === run.z && !other.logo);
            if (pitchRun && rival && apart(rival.angle, pitchRun.angle) < apart(run.angle, pitchRun.angle)) return "WCP";
            return `${listing.teeth}T`;
        }
        case 4:
            return pitch;
        case 6:
            return `${listing.centerDistance ?? listing.teeth}T-CD`;
        case 8:
            return listing.rounded ? `${listing.teeth}T-${pitch}` : `${listing.teeth}T - ${pitch}`;
    }
    throw new Error(`Can't tell what ${listing.partNumber}'s ${run.letters} letters at ${run.angle} degrees say`);
}

// The table

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A sectioned gear, as `sections` saves it: its engraving too, about its teeth's middle. */
export type SectionedGear = Sectioned & { text: Measured["text"] };

/** A gear: what its vendor lists, and what its STEP file measures, by `measure` or in sections. */
export class Gear {
    constructor(
        readonly listing: Listing,
        readonly measured: Measured | undefined,
        readonly sectioned: SectionedGear | undefined
    ) {}

    get key(): Key {
        return [this.listing.vendor, `DP_${this.listing.diametralPitch}`, this.listing.bore, teethOption(this.listing)[0]];
    }

    get name(): string {
        return this.listing.title;
    }

    get vendorName(): string {
        return GearVendor.names![this.listing.vendor]!;
    }

    // WCP's aluminum is 7075; AndyMark doesn't say, so its is 6061, as gears.fs's
    get material(): string {
        switch (this.listing.material) {
            case "ALUMINUM":
                return this.listing.vendor === "WCP" ? "Aluminum - 7075" : "Aluminum - 6061";
            case "BRASS":
                return "Brass";
        }
        return "Steel";
    }

    get pitchDiameter(): number {
        return this.listing.teeth / this.listing.diametralPitch;
    }

    get faceWidth(): number {
        return (this.measured ?? this.sectioned)!.faceWidth;
    }

    // Its overall width, hub and all
    get width(): number {
        return this.measured ? Math.max(this.measured.faceWidth, this.measured.hubLength ?? 0) : this.sectioned!.top - this.sectioned!.bottom;
    }

    get text(): Measured["text"] {
        return (this.measured ?? this.sectioned)!.text;
    }

    /** Its turned shape, where a kind (lib/kinds.ts) builds it. */
    get turned(): Turned | undefined {
        const kind = kindOf(this.listing.partNumber);
        if (kind === undefined || this.sectioned === undefined) return undefined;
        const turned = measureTurned(this.sectioned, this.listing.partNumber);
        kind.check(turned, this.listing.partNumber);
        const fillet = kind.pocketFillet?.(this.listing.partNumber);
        for (const pocket of Object.values(turned.pockets)) if (fillet !== undefined) pocket.fillet = fillet;
        return turned;
    }
}

export const GEAR_LIST = LISTINGS.map((listing) => {
    const measured = isMeasured(listing) ? MEASURED[listing.partNumber] : undefined;
    const sectioned = isMeasured(listing) ? undefined : (SECTIONED[listing.partNumber] as SectionedGear | undefined);
    if (measured === undefined && sectioned === undefined) {
        throw new Error(`${listing.partNumber} isn't measured: run gearTables.ts ${isMeasured(listing) ? "measure" : "sections"}`);
    }
    return new Gear(listing, measured, sectioned);
});

export const GEARS = new KeyMap<Key, Gear>(keyOf, GEAR_LIST.map((gear): [Key, Gear] => [gear.key, gear]));
if (GEARS.size !== GEAR_LIST.length) throw new Error("Two gears have the same options");

/**
 * The MotionX holes each gear has, one pattern for those cut alike, named for the first gear with it: each hole a #10
 * circle, the hull of two circles (turned.ts's `fitHull`), or where it meets another cut, its outline, in mm.
 */
export const MOTION_X = new Map<string, { name: string; shapes: number[][][] }>();
for (const gear of GEAR_LIST) {
    const holes = gear.measured?.holes;
    if (holes === undefined) continue;
    const text = JSON.stringify(holes);
    if (!MOTION_X.has(text)) MOTION_X.set(text, { name: gear.listing.partNumber, shapes: holes.map(motionXShape) });
}

/** A measured MotionX hole's shape, in mm: its circles, or its lines' ends and arcs' start, middle and end. */
function motionXShape(loop: NonNullable<Measured["holes"]>[number]): number[][] {
    const mm = (points: number[][]): number[] => points.flat().map((value) => pyRound(value * INCH * 1000, 3));
    const entities = loop.map((entity): SectionEntity => {
        if (entity.line) return { line: mm(entity.line) as [number, number, number, number] };
        if (entity.arc) return { arc: mm(entity.arc) as [number, number, number, number, number, number] };
        throw new Error("A MotionX hole has a spline");
    });
    return fitHull(chained(entities)) ?? entities.map((entity) => ("line" in entity ? entity.line : (entity as { arc: number[] }).arc));
}

/** A loop of lines and arcs in order, each turned to start where the one before it ends. */
function chained(loop: SectionEntity[]): SectionEntity[] {
    const ends = (entity: SectionEntity): number[] => ("line" in entity ? entity.line : (entity as { arc: number[] }).arc);
    const reversed = (entity: SectionEntity): SectionEntity =>
        "line" in entity
            ? { line: [entity.line[2], entity.line[3], entity.line[0], entity.line[1]] }
            : { arc: [...(entity as { arc: number[] }).arc.slice(4), (entity as { arc: number[] }).arc[2]!, (entity as { arc: number[] }).arc[3]!, ...(entity as { arc: number[] }).arc.slice(0, 2)] as [number, number, number, number, number, number] };
    const rest = loop.slice(1);
    const ordered = [loop[0]!];
    while (rest.length) {
        const end = ends(ordered.at(-1)!).slice(-2);
        const near = (x: number, y: number): boolean => Math.hypot(x - end[0]!, y - end[1]!) < 0.01;
        const next = rest.findIndex((entity) => near(ends(entity)[0]!, ends(entity)[1]!) || near(...(ends(entity).slice(-2) as [number, number])));
        if (next < 0) throw new Error("A MotionX hole's loop isn't closed");
        const [entity] = rest.splice(next, 1);
        ordered.push(near(ends(entity!)[0]!, ends(entity!)[1]!) ? entity! : reversed(entity!));
    }
    return ordered;
}

function motionXName(gear: Gear): string | undefined {
    return gear.measured?.holes && MOTION_X.get(JSON.stringify(gear.measured.holes))!.name;
}

/** One configuration of the studio: its inputs' options, and the gear it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly gear: Gear
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.gear.name,
            vendor: this.gear.vendorName,
            partNumber: this.gear.listing.partNumber,
            material: this.gear.material
        };
    }
}
export { Record_ as Record };

export const COLUMNS = ["vendor", "pitch", "bore", "teeth"];
export const ENUMS: Record<string, [string, Enum]> = {
    vendor: ["Vendor", GearVendor],
    pitch: ["Pitch", GearPitch],
    bore: ["Bore", GearBore],
    teeth: ["Teeth", GearTeeth]
};
// The most used: WCP's 20T steel gear on 1/2 in. hex (WCP-0734)
export const DEFAULTS = ["WCP", "DP_20", "HEX_1_2", "T20_STEEL"];

export const TABLE = new LookupTable(COLUMNS, GEARS.keys());

function listInput(id: string, defaultValue: string): Input {
    const [name, enumeration] = ENUMS[id]!;
    const options = enumeration.values.map((value) => new Option({ id: value, name: enumeration.names![value]!, value }));
    return TABLE.input(new Input({ id, name, parameter: id, options, enumName: enumeration.name, default: defaultValue }));
}

export const STUDIOS = {
    gear: new ConfiguredStudio({
        name: "gear",
        feature: "libraryGear",
        inputs: COLUMNS.map((id, index) => listInput(id, DEFAULTS[index]!)),
        tab: "Gear",
        mateConnector: "mateConnector",
        topMateConnector: "topMateConnector",
        bottomMateConnector: "bottomMateConnector"
    })
};
export const RECORDS: Record<string, KeyMap<Key, Record_>> = {
    gear: new KeyMap(
        keyOf,
        GEARS.items().map(([key, gear]): [Key, Record_] => [key, new Record_(TABLE.shown(key), gear)])
    )
};

// Where the studio was last released: `fs release gears` records it beside this file
export const LOCATIONS = readLocations(definitionFiles(), modulePath(import.meta.url));

// FeatureScript

function fields(values: Record<string, string>): string {
    return "{ " + Object.entries(values).map(([key, value]) => `${string(key)} : ${value}`).join(", ") + " }";
}

function nested(table: [Key, string][], enums: Enum[], indent = 0): string {
    const groups = new Map<string, [Key, string][]>();
    for (const [key, value] of table) {
        if (!groups.has(key[0]!)) groups.set(key[0]!, []);
        groups.get(key[0]!)!.push([key.slice(1), value]);
    }
    const pad = " ".repeat(indent);
    const entries = [...groups].map(
        ([first, rest]) =>
            `${pad}    ${enums[0]!.get(first)} : ` +
            (enums.length === 1 ? rest.find(([key]) => key.length === 0)![1] : nested(rest, enums.slice(1), indent + 4))
    );
    return "{\n" + entries.join(",\n") + `\n${pad}}`;
}

const angle = (value: number): string => `${number(value)} * degree`;

function textFields(gear: Gear): string {
    const text = gear.text.map((run) =>
        fields({
            text: string(engravingText(gear.listing, run, gear.text)),
            angle: angle(run.angle),
            radius: inch(run.radius),
            height: inch(run.height),
            z: inch(run.z),
            top: String(run.z > 0)
        })
    );
    return text.length ? `[${text.join(", ")}]` : "[]";
}

/** A gear's sizes and properties, as gears.fs reads them. */
export function gearFields(gear: Gear): string {
    const mass = publishedMass(gear.listing.partNumber);
    const properties = {
        name: string(gear.name),
        vendor: string(gear.vendorName),
        partNumber: string(gear.listing.partNumber),
        url: string(gearUrl(gear.listing)),
        material: GearMaterial.get(gear.listing.material),
        ...(mass === undefined ? {} : { mass })
    };
    const s = gear.sectioned;
    const turned = gear.turned;
    if (s !== undefined && turned !== undefined) {
        return fields({
            ...properties,
            kind: string(kindOf(gear.listing.partNumber)!.id),
            teeth: number(s.teeth),
            diametralPitch: number(s.diametralPitch),
            pressureAngle: angle(s.pressureAngle),
            tipRadius: inch(s.tipRadius),
            rootRadius: inch(s.rootRadius),
            flankOffset: inch(s.flankOffset),
            toothAngle: angle(s.toothAngle),
            ...turnedFields(turned),
            text: textFields(gear)
        });
    }
    if (s !== undefined) throw new Error(`${gear.listing.partNumber} is sectioned, but no kind builds it`);
    const m = gear.measured!;
    const bore: Record<string, string> = { angle: angle(m.bore.angle ?? 0) };
    if (m.bore.across !== undefined) bore.across = inch(m.bore.across);
    if (m.bore.roundedDiameter !== undefined) bore.roundedDiameter = inch(m.bore.roundedDiameter);
    const motionX = motionXName(gear);
    return fields({
        ...properties,
        teeth: number(m.teeth),
        diametralPitch: number(gear.listing.diametralPitch),
        pressureAngle: angle(PRESSURE_ANGLE),
        tipRadius: inch(m.tipRadius),
        rootRadius: inch(m.rootRadius),
        flankOffset: inch(m.flankOffset),
        toothAngle: angle(m.toothAngle),
        faceWidth: inch(m.faceWidth),
        ...(m.hubLength !== undefined ? { hubDiameter: inch(m.hubDiameter!), hubLength: inch(m.hubLength) } : {}),
        bore: fields(bore),
        ...(m.notch
            ? {
                  notch: fields({
                      angle: angle(m.notch.angle),
                      top: String(m.notch.top),
                      depth: inch(m.notch.depth),
                      outerRadius: inch(m.notch.outerRadius)
                  })
              }
            : {}),
        ...(m.pocket
            ? {
                  pocket: fields({
                      sides: number(m.pocket.sides),
                      ...(m.pocket.opensUp !== undefined ? { opensUp: String(m.pocket.opensUp) } : {}),
                      innerDiameter: inch(m.pocket.innerDiameter),
                      web: inch(m.pocket.web),
                      outerDiameter: inch(m.pocket.outerDiameter),
                      fillet: inch(m.pocket.fillet)
                  })
              }
            : {}),
        ...(motionX ? { motionX: string(motionX) } : {}),
        text: textFields(gear)
    });
}

export const CONTENTS = [
    GearVendor,
    GearPitch,
    GearBore,
    GearTeeth,
    GearMaterial,
    new Code(
        "/** Each MotionX pattern, by name: its holes in millimeters, each its circles `[x, y, radius]` or its outline's lines and arcs. */\n" +
            "export const MOTION_X_HOLES = {\n" +
            [...MOTION_X.values()]
                .map(({ name, shapes }) => `    ${string(name)} : ${list(shapes.map((shape) => list(shape.map((circle) => list(circle.map(number))))))}`)
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** What each vendor makes, by vendor, pitch, bore and teeth: each gear's sizes and properties, from its STEP file" +
            " (see gearTables.ts). */\nexport const GEARS = " +
            nested(
                GEARS.items().map(([key, gear]): [Key, string] => [key, gearFields(gear)]),
                [GearVendor, GearPitch, GearBore, GearTeeth]
            ) +
            ";"
    )
];

// FRCDesign's manifest

/** The part set's manifest, for FRCDesign: its studio and records, and its catalog. */
export function manifest(): Record<string, unknown> {
    return {
        source: "featurescripts/gears/gearTables.ts",
        studios: Object.fromEntries(
            Object.entries(STUDIOS).map(([name, studio]) => [
                name,
                {
                    ...studio.manifest(),
                    location: LOCATIONS[name] ?? null,
                    records: RECORDS[name]!.values().map((record) => record.manifest())
                }
            ])
        ),
        vendors: GearVendor.values.map((id) => ({ id, name: GearVendor.names![id] })),
        gears: GEAR_LIST.map((gear) => ({
            vendor: gear.listing.vendor,
            pitch: `DP_${gear.listing.diametralPitch}`,
            bore: gear.listing.bore,
            teeth: teethOption(gear.listing)[0],
            material: gear.listing.material,
            toothCount: gear.listing.teeth,
            diametralPitch: gear.listing.diametralPitch,
            pitchDiameter: pyRound(gear.pitchDiameter * INCH, 9),
            ...(gear.listing.centerDistance !== undefined ? { centerDistanceTeeth: gear.listing.centerDistance } : {}),
            width: pyRound(gear.width * INCH, 9),
            partNumber: gear.listing.partNumber
        }))
    };
}

export const EXPORTS = { "gears.gen.json": jsonDumps(manifest(), 2) + "\n" };
