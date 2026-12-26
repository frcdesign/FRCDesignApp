/**
 * FRCDesignLib's pulleys and sprockets, for features declaring whichever one matches what they build: every configuration
 * a snapshot indexed with a part number (`products`), and the tables choosing one by vendor and bore (see
 * docs/featurescripts/auto-assembly.md).
 */

import type { LibraryPart } from "./library.ts";
import { Node, Value, inch, mm, string } from "./tables.ts";

/** The vendors part numbers start with, for studios several vendors sell (like Pinion Pulley - 550 Bore). */
const PART_NUMBER_VENDORS: Record<string, string> = { WCP: "WCP", TTB: "TTB", REV: "REV", am: "AM", "217": "VEX" };

/** The library's parameters which pick a lighter model: products are inserted in full. */
export const SIMPLIFIED_PARAMETERS = ["Simplified Model"];

/** A library part, in one configuration. */
export interface Product {
    vendor: string;
    partNumber: string;
    /** Its record's name, like `15t Aluminum Pulley (HTD 5mm, 9mm Wide, 1/2" Hex Bore)`. */
    name: string;
    part: LibraryPart;
    /** Every parameter's value, by id: its record's, or else its default, but a simplification parameter's off. */
    configuration: Record<string, string>;
}

function vendorOf(part: LibraryPart, partNumber: string): string | undefined {
    if (part.vendors?.length === 1) return part.vendors[0];
    return PART_NUMBER_VENDORS[partNumber.split(/[-\s]/, 1)[0]!];
}

/** Each part's products, in its order, once each: one differing only in a simplification parameter is the same. */
export function* products(parts: Iterable<LibraryPart>): Generator<Product> {
    for (const part of parts) {
        const seen = new Set<string>();
        for (const record of part.records ?? []) {
            if (!record.partNumber) continue;
            const configuration: Record<string, string> = {};
            for (const parameter of part.parameters) {
                configuration[parameter.id] = SIMPLIFIED_PARAMETERS.includes(parameter.name)
                    ? "false"
                    : (record.values?.[parameter.id] ?? parameter.default ?? "");
            }
            const key = JSON.stringify(configuration);
            const vendor = vendorOf(part, record.partNumber);
            if (seen.has(key) || vendor === undefined) continue;
            seen.add(key);
            yield { vendor, partNumber: record.partNumber, name: record.name, part, configuration };
        }
    }
}

/** Vendors' names as the tables have them, the most common first. */
const VENDORS: Record<string, string> = {
    WCP: "WCP",
    TTB: "The Thrifty Bot",
    REV: "REV",
    AM: "AndyMark",
    VEX: "VEX",
    LAI: "LAI"
};

interface Bore {
    /** The names records give it. */
    names: string[];
    /** The circle its shaft fits in (a hex's across its corners), or undefined for a motor's pinion. */
    diameter?: string;
}

function hexCorners(width: number): string {
    return inch(Number((width / Math.cos(Math.PI / 6)).toFixed(4)));
}

/** Bores, the most common first. */
const BORES: Record<string, Bore> = {
    '1/2" Hex': { names: ['1/2" Hex', '1/2" Rounded Hex'], diameter: hexCorners(0.5) },
    "8mm SplineXS": { names: ["8mm SplineXS"], diameter: mm(8) },
    "Falcon Spline": { names: ["Falcon Spline"], diameter: mm(8) },
    "8mm CIM/NEO": { names: ["8mm Keyed", "8mm CIM/NEO"], diameter: mm(8) },
    '3/8" Hex': { names: ['3/8" Hex'], diameter: hexCorners(0.375) },
    MAXSpline: { names: ["MAXSpline"], diameter: inch(1.375) },
    SplineXL: { names: ["SplineXL"], diameter: inch(1.375) },
    '1.125" Round': { names: ['1.125" Round', '1.125" Bearing'], diameter: inch(1.125) },
    '0.958" Round': { names: ['0.958" Round'], diameter: inch(0.958) },
    "550": { names: ["550"] },
    "775": { names: ["775"] }
};
// Written out: an object's integer keys come first, whatever their order
const BORE_ORDER = [...Object.keys(BORES).filter((bore) => !/^\d+$/.test(bore)), "550", "775"];

/** The bore a record's name gives, or undefined for one the tables don't have. */
export function boreNamed(name: string): string | undefined {
    return BORE_ORDER.find((bore) => BORES[bore]!.names.includes(name));
}

/**
 * Products by vendor, then bore, each with what its feature reads of it besides the library's (`fields`, FeatureScript
 * expressions), and `choice`, for the tables choosing it.
 */
export class ProductsByBore<Choice> {
    private found = new Map<string, Map<string, { product: Product; fields: Record<string, string>; choice: Choice }[]>>();

    add(product: Product, bore: string, fields: Record<string, string>, choice: Choice): void {
        const bores = this.found.get(product.vendor) ?? new Map();
        this.found.set(product.vendor, bores);
        bores.set(bore, [...(bores.get(bore) ?? []), { product, fields, choice }]);
    }

    private vendors(): string[] {
        return Object.keys(VENDORS).filter((vendor) => this.found.has(vendor));
    }

    private bores(vendor: string): string[] {
        return BORE_ORDER.filter((bore) => this.found.get(vendor)!.has(bore));
    }

    /**
     * A table's levels choosing a vendor, then a bore (unless it has one), then `then`'s levels, of the vendor's choices
     * with that bore: its leaves give `vendor` and `bore`, the constant's keys, and `vendorName`.
     */
    table(then: (choices: Choice[]) => Node | null = () => null): Node {
        const entries = this.vendors().map((vendor) => {
            const values = { vendor: string(vendor), vendorName: string(VENDORS[vendor]!) };
            const bores = this.bores(vendor).map(
                (bore) =>
                    new Value(bore, { bore: string(bore) }, then(this.found.get(vendor)!.get(bore)!.map((each) => each.choice)))
            );
            const only = bores[0]!;
            return bores.length === 1
                ? new Value(VENDORS[vendor]!, { ...values, ...only.values }, only.next)
                : new Value(VENDORS[vendor]!, values, new Node("bore", bores));
        });
        return new Node("vendor", entries);
    }

    /** Every product, as a FeatureScript map of vendors to maps of bores to arrays of them. */
    expression(): string {
        const vendors = this.vendors().map((vendor) => {
            const bores = this.bores(vendor).map((bore) => {
                const entries = this.found.get(vendor)!.get(bore)!.map((each) => entry(each.product, bore, each.fields));
                return `            ${string(bore)} : [\n                ${entries.join(",\n                ")}\n            ]`;
            });
            return `        ${string(vendor)} : {\n${bores.join(",\n")}\n        }`;
        });
        return `{\n${vendors.join(",\n")}\n    }`;
    }
}

/** A product as a FeatureScript `Product` (core/autoAssembly.fs), with `fields`, its part number, and its bore's size. */
function entry(product: Product, bore: string, fields: Record<string, string>): string {
    const configuration = Object.entries(product.configuration)
        .map(([id, option]) => `${string(id)} : ${string(option)}`)
        .join(", ");
    const values: Record<string, string> = {
        ...fields,
        name: string(product.name),
        partNumber: string(product.partNumber),
        documentId: string(product.part.documentId),
        elementId: string(product.part.elementId),
        configuration: `{ ${configuration} }`
    };
    const { diameter } = BORES[bore]!;
    if (diameter !== undefined) values.boreDiameter = diameter;
    const pairs = Object.entries(values).map(([name, value]) => `${string(name)} : ${value}`);
    return `{ ${pairs.join(", ")} }`;
}

/** What tells products apart, for leaving out all but the first of each. */
export function productKey(...parts: string[]): string {
    return JSON.stringify(parts);
}
