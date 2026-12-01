/**
 * Nut strip lookup tables for robotNutStrip. Run `npm run fs -- gen` after editing.
 *
 * Each nut strip has two rows of tapped through holes along its length, one through its width (the X row) and one
 * through its height (the Y row). Each row's first hole is `xHoleStart` or `yHoleStart` from the strip's start, and its
 * holes are `spacing` apart; holes stop as close to the strip's end as the closest row starts to its start. Strips with
 * `centerHole` also have a tapped through hole down their length.
 *
 * `stock` lists the lengths each nut strip is sold in, shortest first, with their part numbers and pages. A strip is
 * given the part number of the shortest stock it can be cut from; strips longer than any stock link to the vendor's
 * `url` instead.
 */

import { Import } from "../../../fs/src/cli/gen.ts";
import { Node, Table, Value, inch, mm, string } from "../../../fs/src/cli/tables.ts";

// Appearances: robotProperties.fs's colors, for raw aluminum, other aluminum, and black anodized
export const LIGHT_GRAY = "LIGHT_GRAY";
export const MEDIUM_GRAY = "MEDIUM_GRAY";
export const BLACK = "BLACK";

/** A thread, with size and pitch as in the std hole tables. */
export function thread(name: string, size: string, pitch: string, majorDiameter: string, tapDrillDiameter: string): Value {
    return new Value(name, {
        threadName: string(name),
        size: string(size),
        pitch: string(pitch),
        majorDiameter,
        tapDrillDiameter
    });
}

export const NUMBER_8_32 = thread("#8-32", "#8", "32 tpi", inch(0.164), inch(0.136));
export const NUMBER_10_32 = thread("#10-32", "#10", "32 tpi", inch(0.19), inch(0.159));
export const M3 = thread("M3 x 0.5", "M3", "0.5 mm", mm(3), mm(2.5));

export function withCenterHole(thread: Value): Value {
    return new Value(thread.name, { ...thread.values, centerHole: "true" }, thread.next);
}

/** A thread sold in (length, part number, url) lengths. */
export function withStock(thread: Value, ...lengths: [string, string, string][]): Value {
    const sorted = [...lengths].sort((a, b) => inches(a[0]) - inches(b[0]));
    const stock = sorted
        .map(
            ([length, partNumber, url]) =>
                `{ ${string("length")} : ${length}, ${string("partNumber")} : ${string(partNumber)}, ${string("url")} : ${string(url)} }`
        )
        .join(", ");
    return new Value(thread.name, { ...thread.values, stock: `[${stock}]` }, thread.next);
}

function inches(length: string): number {
    const [value, unit] = length.split(" * ") as [string, string];
    return Number(value) / (unit === "millimeter" ? 25.4 : 1);
}

export function wcp(partNumber: string): string {
    return `https://wcproducts.com/products/${partNumber.toLowerCase()}`;
}

/** A square nut strip `width` across. */
export function size(
    name: string,
    width: string,
    spacing: string,
    xHoleStart: string,
    yHoleStart: string,
    threads: Value[],
    defaultThread: string | null = null
): Value {
    return new Value(
        name,
        { sizeName: string(name), width, height: width, spacing, xHoleStart, yHoleStart },
        new Node("thread", threads, { default: defaultThread })
    );
}

/** A vendor's nut strips, by size, but where it sells one size: then by that size's next choice. */
export function vendor(name: string, url: string, sizes: Value[], appearance: string, defaultSize: string | null = null): Value {
    const values = { vendor: string(name), url: string(url), appearance };
    if (sizes.length === 1 && sizes[0]!.next !== null) {
        // Values closer to the root win
        return new Value(name, { ...sizes[0]!.values, ...values }, sizes[0]!.next);
    }
    return new Value(name, values, new Node("size", sizes, { default: defaultSize }));
}

// https://wcproducts.com/products/nut-strips
// The rows alternate: one starts 1/4 in. from the end, the other 1/2 in. (drawing: Web-Aluminum Nut Strip.pdf)
// Raw aluminum
// Part numbers from the drawing; each has its own page
export const WCP = vendor(
    "WCP",
    "https://wcproducts.com/products/nut-strips",
    [
        size("1/2 in.", inch(0.5), inch(0.5), inch(0.25), inch(0.5), [
            withStock(
                NUMBER_10_32,
                [inch(1.25), "WCP-2495", wcp("WCP-2495")],
                [inch(3), "WCP-1553", wcp("WCP-1553")],
                [inch(6), "WCP-0336", wcp("WCP-0336")]
            ),
            withStock(NUMBER_8_32, [inch(6), "WCP-0335", wcp("WCP-0335")])
        ]),
        size("3/8 in.", inch(0.375), inch(0.5), inch(0.25), inch(0.5), [
            withStock(NUMBER_10_32, [inch(3), "WCP-1554", wcp("WCP-1554")], [inch(6), "WCP-1555", wcp("WCP-1555")])
        ])
    ],
    LIGHT_GRAY
);

// https://lastanvil.com/products/nut-strip
// The rows alternate like WCP's (both STEP files); the #10-32 strip also has a hole down its center
// Raw aluminum (the #10-32 strip is sandblasted, the #8-32 strip unfinished)
// SKUs from the product page's variants
export const LAST_ANVIL_URL = "https://lastanvil.com/products/nut-strip";
export const LAST_ANVIL = vendor(
    "Last Anvil",
    LAST_ANVIL_URL,
    [
        size("1/2 in.", inch(0.5), inch(0.5), inch(0.25), inch(0.5), [
            withStock(withCenterHole(NUMBER_10_32), [inch(6), "240111", LAST_ANVIL_URL + "?variant=42303475417294"]),
            withStock(NUMBER_8_32, [inch(6), "240349", LAST_ANVIL_URL + "?variant=42833788764366"])
        ])
    ],
    LIGHT_GRAY
);

// https://www.revrobotics.com/3-8in-nut-strips/
// The rows line up (their holes cross), starting 0.24 in. from the end (REV-21-3420's STEP file)
// Black anodized
// REV's parts don't have their own pages (and are sold in 2-packs)
export const REV_FRC_URL = "https://www.revrobotics.com/3-8in-nut-strips/";
export const REV_FRC = vendor(
    "REV",
    REV_FRC_URL,
    [
        size("3/8 in.", inch(0.375), inch(0.5), inch(0.24), inch(0.24), [
            withStock(
                NUMBER_10_32,
                // 1.48 in. to 6.48 in., with 3 to 13 holes in each row (drawing: 0.375in-Nut-Strip-DR.pdf)
                ...Array.from({ length: 6 }, (_, i): [string, string, string] => [
                    inch(1.48 + i),
                    `REV-21-${3420 + 2 * i}-PK2`,
                    REV_FRC_URL
                ])
            )
        ])
    ],
    BLACK
);

// https://www.revrobotics.com/m3-nut-strips/
// The rows alternate every 8 mm: one starts 8 mm from the end, the other 16 mm (REV-41-1731's STEP file), and a
// tapped hole runs down the center
// Matte gray in REV's photos
export const REV_FTC_URL = "https://www.revrobotics.com/m3-nut-strips/";
export const REV_FTC = vendor(
    "REV",
    REV_FTC_URL,
    [
        size("8 mm", mm(8), mm(16), mm(8), mm(16), [
            withStock(
                withCenterHole(M3),
                [mm(32), "REV-41-1731", REV_FTC_URL],
                [mm(40), "REV-41-1732", REV_FTC_URL],
                [mm(56), "REV-41-1733", REV_FTC_URL],
                [mm(136), "REV-41-1738", REV_FTC_URL]
            )
        ])
    ],
    MEDIUM_GRAY
);

export const CONTENTS = [
    new Import("core/robotProperties.fs"),
    new Table("frcNutStripTable", new Node("vendor", [WCP, REV_FRC, LAST_ANVIL])),
    new Table("ftcNutStripTable", new Node("vendor", [REV_FTC]))
];
