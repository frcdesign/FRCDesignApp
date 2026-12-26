/**
 * FRCDesignLib's pulleys, for Robot pulley's Library pulley. Run `npm run fs -- gen` after editing.
 *
 * Each comes from FRCDesign's Pulleys & Belt Accessories group (vendor/frcdesign-pulleys.json, which `npx tsx
 * featurescripts/released/belt/pulleyProducts.ts fetch` refreshes): one per configuration with a part number, read from
 * its record's name, like `15t Aluminum Pulley (HTD 5mm, 9mm Wide, 1/2" Hex Bore)`. A configuration's option ids are
 * what FRCDesign inserts it with, and don't always match their names (a studio's options are often renamed copies), so
 * its record is what says what it is. Idlers and round belt pulleys are left out.
 *
 * `libraryPulleyTable` chooses one: a vendor, a bore, a belt type, and a pulley (its teeth, and its width where it comes
 * in several). In Belt mode, where the belt has set each pulley's type and teeth, `pulleyProductTable` chooses only a
 * vendor and a bore, and Robot pulley matches each pulley to one.
 */

import { definitionFiles, modulePath, scriptArguments } from "../../../fs/src/cli/definitions.ts";
import { Constant, Import } from "../../../fs/src/cli/gen.ts";
import { ProductsByBore, boreNamed, productKey, products } from "../../../fs/src/cli/library-products.ts";
import * as library from "../../../fs/src/cli/library.ts";
import { Node, Table, Value, inch, mm, number } from "../../../fs/src/cli/tables.ts";

const SNAPSHOT = modulePath(new URL("vendor/frcdesign-pulleys.json", import.meta.url).href);

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetchGroupTo(
        SNAPSHOT,
        "Pulleys & Belt Accessories",
        (name) => name.includes("Pulley") && !name.includes("Custom")
    );
    process.exit();
}

/** Belt types as records name them, with their names in the belt tables, the most common first. */
const BELT_TYPES: Record<string, { name: string; beltType: string }> = {
    "HTD 5mm": { name: "5mm HTD", beltType: "BeltType._5_MM_HTD" },
    "GT2 3mm": { name: "3mm GT2", beltType: "BeltType._3_MM_GT2" },
    RT25: { name: "RT25", beltType: "BeltType.RT25" }
};

// `15t Aluminum Pulley (HTD 5mm, 9mm Wide, 1/2" Hex Bore)`, and `..., Lightened)`
const RECORD = /^(?<teeth>\d+)t [^(]*Pulley \((?<type>[^,]+), (?<width>[\d./]+)(?<unit>mm|") Wide, (?<bore>.+?) Bore\b/;

interface Choice {
    beltType: string;
    teeth: number;
    /** Its width, as the belt tables name widths: `9 mm`, `1/2 in.` */
    width: string;
    widthMm: number;
}

/** A width as a record gives it: as an expression, as the belt tables name widths, and in millimeters. */
function parseWidth(text: string, unit: string): { expression: string; name: string; widthMm: number } {
    const [numerator, denominator] = text.split("/").map(Number) as [number, number?];
    const width = numerator / (denominator ?? 1);
    return unit === "mm"
        ? { expression: mm(width), name: `${number(width)} mm`, widthMm: width }
        : { expression: inch(width), name: `${text} in.`, widthMm: width * 25.4 };
}

function pulleys(): ProductsByBore<Choice> {
    const found = new ProductsByBore<Choice>();
    const seen = new Set<string>();
    for (const product of products(Object.values(library.load(definitionFiles(), SNAPSHOT)))) {
        const match = RECORD.exec(product.name)?.groups;
        const bore = match && boreNamed(match.bore!);
        const belt = match && BELT_TYPES[match.type!];
        if (!match || bore === undefined || belt === undefined) continue;
        const width = parseWidth(match.width!, match.unit!);
        // Of the same belt type, teeth, and width, the first
        const key = productKey(product.vendor, bore, belt.name, match.teeth!, width.expression);
        if (seen.has(key)) continue;
        seen.add(key);
        const teeth = Number(match.teeth);
        found.add(
            product,
            bore,
            { beltType: belt.beltType, teeth: number(teeth), width: width.expression },
            { beltType: belt.name, teeth, width: width.name, widthMm: width.widthMm }
        );
    }
    return found;
}

/**
 * A vendor's pulleys with a bore: by belt type (where it has several), then teeth and width, each its `index` in
 * PULLEY_PRODUCTS.
 */
function pulleyNode(choices: Choice[]): Node {
    const ofType = (beltType: string): Node => {
        const indexed = choices.map((choice, index) => ({ ...choice, index })).filter((choice) => choice.beltType === beltType);
        const severalWidths = new Set(indexed.map((choice) => choice.width)).size > 1;
        const name = ({ teeth, width }: Choice): string => (severalWidths ? `${teeth}T ${width}` : `${teeth}T`);
        return new Node(
            "pulley",
            [...indexed]
                .sort((a, b) => a.teeth - b.teeth || a.widthMm - b.widthMm)
                .map((choice) => new Value(name(choice), { index: number(choice.index) })),
            // Its studio's own default
            { default: name(indexed[0]!) }
        );
    };
    const beltTypes = Object.values(BELT_TYPES)
        .map((belt) => belt.name)
        .filter((beltType) => choices.some((choice) => choice.beltType === beltType));
    if (beltTypes.length === 1) return ofType(beltTypes[0]!);
    return new Node(
        "beltType",
        beltTypes.map((beltType) => new Value(beltType, {}, ofType(beltType))),
        { displayName: "Belt type" }
    );
}

const PULLEYS = pulleys();

export const CONTENTS = [
    new Import("released/belt/robotBeltTables.gen.fs"),
    new Table("libraryPulleyTable", PULLEYS.table(pulleyNode)),
    new Table("pulleyProductTable", PULLEYS.table()),
    // Each with its beltType, teeth, and width: its own, not its belt's
    new Constant("PULLEY_PRODUCTS", PULLEYS.expression())
];
