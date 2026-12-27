/**
 * FRCDesign's library gears, generated for FRCDesignApp: WCP's, AndyMark's and REV's spur gears.
 *
 * `CATALOG`, `AM_CATALOG` and `REV_CATALOG` are every spur gear FRCDesignLib's Gears document has of theirs, as each
 * vendor lists it. `vendor/gear-dimensions.json` holds each one's named dimensions (`Dimensions`), measured once off its
 * vendor's model. WCP's drawings, for the numbers they give, are beside it.
 *
 * The studio asks Vendor, Pitch, Bore and Teeth, each shown only where more than one is made with the choices before it
 * (`LookupTable`). Teeth names a gear's material and variant too: `40T Steel (Pocketed)`, `14T Aluminum (16T CD)`.
 */

import { ConfiguredStudio, Input, LookupTable, Option, readLocations } from "../../fs/src/cli/configured-studios.ts";
import { definitionFiles, modulePath } from "../../fs/src/cli/definitions.ts";
import { Code } from "../../fs/src/cli/gen.ts";
import { Enum, inch, number, string } from "../../fs/src/cli/tables.ts";
import { dirname, join } from "../../fs/src/util/path.ts";
import { KeyMap, pyRound } from "../../fs/src/util/pyformat.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";
import { boreEnum } from "../core/lib/bores.ts";
import { listedPartNumber, productPage, searchUrl } from "../core/lib/pages.ts";
import { publishedMass } from "./lib/weights.ts";

export const INCH = 0.0254;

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
// As their parts' Vendor property has them
const VENDOR_NAMES: Record<string, string> = { WCP: "West Coast Products", AM: "AndyMark", REV: "REV Robotics" };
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
 * Where a gear is sold: its page in its store's snapshot, the WCP page its catalog lists it under (see `CATALOG`), or a
 * search of its vendor's site for its part number.
 */
export function gearUrl(listing: Listing): string {
    const sold = productPage(listing.vendor, listing.partNumber);
    if (sold !== undefined) return sold;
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

// What's built

export type Side = "bottom" | "top";

/** A gear's named dimensions, in inches and degrees, measured once off its vendor's model: about Z, its teeth's middle at the origin. */
export interface Dimensions {
    pressureAngle: number;
    tipRadius: number;
    rootRadius: number;
    // How far its flanks are offset along their normals from a standard tooth's, half the circular pitch thick on the
    // pitch circle: less backlash, and more for a gear thickened to mesh at a wider center distance
    flankOffset: number;
    // A tooth's center, in [0, 360 / teeth)
    toothAngle: number;
    faceWidth: number;
    // Out to `end` from the teeth's middle, its edge chamfered at 45 degrees
    hubs?: Partial<Record<Side, { diameter: number; end: number; chamfer?: number }>>;
    // An annular pocket in from a face to `floor`, out from the teeth's middle
    pockets?: Partial<Record<Side, { innerDiameter: number; outerDiameter: number; floor: number }>>;
    // A hex's, key's, Falcon spline's or round bore's sizes; the splines' and HXL's are core/bore.fs's
    bore?: Sizes;
    // A pattern in `HOLES`, through the web
    holes?: string;
}

/** A hole's circles, `[x, y, radius]`: one, or a slot's two ends. */
export type Hole = [number, number, number][];

const VENDOR_DATA = JSON.parse(definitionFiles().readText(join(dirname(modulePath(import.meta.url)), "vendor", "gear-dimensions.json"))) as {
    holes: Record<string, Hole[]>;
    gears: Record<string, Dimensions>;
};
export const HOLES = VENDOR_DATA.holes;

// The table

export type Key = readonly string[];
const keyOf = (key: Key): string => key.join("\u0000");

/** A gear: what its vendor lists, and its dimensions. */
export class Gear {
    constructor(
        readonly listing: Listing,
        readonly dimensions: Dimensions
    ) {}

    get key(): Key {
        return [this.listing.vendor, `DP_${this.listing.diametralPitch}`, this.listing.bore, teethOption(this.listing)[0]];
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

    /** How far it reaches from its teeth's middle, hub and all. */
    end(side: Side): number {
        return this.dimensions.hubs?.[side]?.end ?? this.dimensions.faceWidth / 2;
    }
}

export const GEAR_LIST = LISTINGS.map((listing) => {
    const dimensions = VENDOR_DATA.gears[listing.partNumber];
    if (dimensions === undefined) throw new Error(`${listing.partNumber} has no dimensions in vendor/gear-dimensions.json`);
    return new Gear(listing, dimensions);
});

export const GEARS = new KeyMap<Key, Gear>(keyOf, GEAR_LIST.map((gear): [Key, Gear] => [gear.key, gear]));
if (GEARS.size !== GEAR_LIST.length) throw new Error("Two gears have the same options");

/** One configuration of the studio: its inputs' options, and the gear it makes. */
export class Record_ {
    constructor(
        readonly values: Record<string, string>,
        readonly gear: Gear
    ) {}

    manifest(): Record<string, unknown> {
        return {
            values: this.values,
            name: this.gear.listing.title,
            vendor: VENDOR_NAMES[this.gear.listing.vendor],
            partNumber: listedPartNumber(this.gear.listing.vendor, this.gear.listing.partNumber),
            material: this.gear.material,
            url: gearUrl(this.gear.listing)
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

const list = (items: string[]): string => `[${items.join(", ")}]`;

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

type Sizes = { [name: string]: number | Sizes };

/** Each value by its name: an angle in degrees, a count of grooves, or a length in inches. */
function sizes(values: Sizes): Record<string, string> {
    const code = (name: string, value: number | Sizes): string => {
        if (typeof value === "object") return fields(sizes(value));
        if (name === "grooves") return number(value);
        return /angle$/i.test(name) ? `${number(value)} * degree` : inch(value);
    };
    return Object.fromEntries(Object.entries(values).map(([name, value]) => [name, code(name, value)]));
}

/** A gear's sizes and properties, as gears.fs reads them. */
export function gearFields({ listing, dimensions }: Gear): string {
    const { hubs, pockets, bore, holes, ...teeth } = dimensions;
    const mass = publishedMass(listing.partNumber);
    return fields({
        name: string(listing.title),
        partNumber: string(listedPartNumber(listing.vendor, listing.partNumber)),
        url: string(gearUrl(listing)),
        material: GearMaterial.get(listing.material),
        ...(mass === undefined ? {} : { mass }),
        teeth: number(listing.teeth),
        ...sizes(teeth),
        ...(hubs === undefined ? {} : { hubs: fields(sizes(hubs as Sizes)) }),
        ...(pockets === undefined ? {} : { pockets: fields(sizes(pockets as Sizes)) }),
        ...(bore === undefined ? {} : { bore: fields(sizes(bore)) }),
        ...(holes === undefined ? {} : { holes: string(holes) })
    });
}

export const CONTENTS = [
    GearVendor,
    GearPitch,
    GearBore,
    GearTeeth,
    GearMaterial,
    new Code(
        "/** Each vendor's name, as its parts have it. */\nexport const GEAR_VENDOR_NAMES = {\n" +
            GearVendor.values.map((id) => `    (${GearVendor.get(id)}) : ${string(VENDOR_NAMES[id]!)}`).join(",\n") +
            "\n};"
    ),
    new Code(
        "/** Each pattern of holes through a web, by the first gear with it: each hole's circles, `[x, y, radius]` in inches, one or a slot's two ends. */\n" +
            "export const GEAR_HOLES = {\n" +
            Object.entries(HOLES)
                .map(([name, holes]) => `    ${string(name)} : ${list(holes.map((hole) => list(hole.map((circle) => list(circle.map(number))))))}`)
                .join(",\n") +
            "\n};"
    ),
    new Code(
        "/** What each vendor makes, by vendor, pitch, bore and teeth: each gear's sizes and properties" +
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
            pitchDiameter: pyRound((gear.listing.teeth / gear.listing.diametralPitch) * INCH, 9),
            ...(gear.listing.centerDistance !== undefined ? { centerDistanceTeeth: gear.listing.centerDistance } : {}),
            width: pyRound((gear.end("bottom") + gear.end("top")) * INCH, 9),
            partNumber: gear.listing.partNumber
        }))
    };
}

export const EXPORTS = { "gears.gen.json": jsonDumps(manifest(), 2) + "\n" };
