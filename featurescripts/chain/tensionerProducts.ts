/**
 * FRCDesign's tensioners part set's (`featurescripts/tensioners/`), for Robot chain's Inline tensioner. Run `npm run fs
 * -- gen` after editing.
 *
 * A table for each chain they fit, by vendor and then type, each with its studio's configuration (its record's values)
 * and the studio's location once the set is released: before then its product has no document, and Robot chain declares
 * nothing. Custom, for any other, shows Tensioner length.
 */

import * as tensionerSet from "../tensioners/tensionerTables.ts";
import type { Spartan, Tensioner, Turnbuckle } from "../tensioners/tensionerTables.ts";
import { Node, Table, Value, mm } from "../../fs/src/cli/tables.ts";
import { VENDORS, type VendorId } from "../../fs/src/cli/vendors.ts";
import { jsonDumps } from "../../fs/src/util/text.ts";

/** One of a tensioner's pieces, as a box in mm: along the chain from its connector, and its height and depth across it. */
interface Piece {
    from: number;
    to: number;
    /** Across the chain in its plane: centered on it, or `offset` from it. */
    height: number;
    offset?: number;
    /** Along the chain's pins. */
    depth: number;
}

function turnbucklePieces(turnbuckle: Turnbuckle): Piece[] {
    const half = turnbuckle.bodyLength / 2;
    const end = half + turnbuckle.standoff + turnbuckle.tabLength;
    // One nut is on the +X side
    const from = -end - (turnbuckle.nuts === 2 ? turnbuckle.nutThickness : 0);
    return [
        { from: -half, to: half, height: turnbuckle.bodyFlats, depth: turnbuckle.bodyFlats },
        { from, to: end + turnbuckle.nutThickness, height: turnbuckle.tabWidth, depth: turnbuckle.tabThickness }
    ];
}

function spartanPieces(spartan: Spartan): Piece[] {
    const inside = spartan.gap / 2;
    const outside = inside + spartan.base;
    const tip = outside + spartan.toothHeight;
    const screw = {
        from: -outside - spartan.nutThickness,
        to: outside + spartan.headHeight,
        height: spartan.screwDiameter,
        depth: spartan.screwDiameter
    };
    const tooth = { height: spartan.toothWidth, depth: spartan.toothDepth };
    return [
        { from: -outside, to: -inside, height: spartan.length, depth: spartan.width },
        { from: inside, to: outside, height: spartan.length, depth: spartan.width },
        { from: -tip, to: -inside, ...tooth },
        { from: inside, to: tip, ...tooth },
        { ...screw, offset: spartan.holeSpacing / 2 },
        { ...screw, offset: -spartan.holeSpacing / 2 }
    ];
}

function piecesOf(tensioner: Tensioner): Piece[] {
    switch (tensioner.kind) {
        case "spartan":
            return spartanPieces(tensioner);
        case "turnbuckle":
            return turnbucklePieces(tensioner);
        case "cam":
            throw new Error("A cam pushes on a chain, and takes none of its links' place");
    }
}

function product(vendor: string, type: string): string {
    const record = tensionerSet.RECORDS.tensioner!.get([vendor, type])!;
    const location = tensionerSet.LOCATIONS.tensioner;
    const configuration = Object.entries(record.values).map(([id, option]) => `${jsonDumps(id)} : ${jsonDumps(option)}`);
    return (
        `{ "documentId" : ${jsonDumps(location?.documentId ?? "")}, "elementId" : ${jsonDumps(location?.elementId ?? "")}, ` +
        `"configuration" : { ${configuration.join(", ")} }, "name" : ${jsonDumps(record.name)} }`
    );
}

function values(vendor: string, type: string, tensioner: Tensioner): Record<string, string> {
    const size = (value: number): string => mm(Number(value.toFixed(4)));
    const pieces = piecesOf(tensioner).map(
        ({ from, to, height, offset, depth }) =>
            `{ "from" : ${size(from)}, "to" : ${size(to)}, "height" : ${size(height)}, "offset" : ${size(offset ?? 0)}, "depth" : ${size(depth)} }`
    );
    return {
        product: product(vendor, type),
        pieces: `[${pieces.join(", ")}]`
    };
}

/** A type's option, without its chain, in sentence case: "Mini turnbuckle". */
function option(type: string, chain: string): string {
    const name = tensionerSet.TensionerType.names![type]!.slice(chain.length + 1);
    return name.slice(0, 1) + name.slice(1).toLowerCase();
}

/** The set's tensioners for `chain` ("#25"), by vendor and type, or Custom. */
function tensionerNode(chain: string): Node {
    const vendors = tensionerSet.TensionerVendor.values.flatMap((vendor) => {
        const types = tensionerSet.TENSIONERS.items().filter(
            ([[from, type]]) => from === vendor && tensionerSet.TensionerType.names![type]!.startsWith(`${chain} `)
        );
        if (types.length === 0) return [];
        const options = types.map(
            ([[, type], tensioner]) => new Value(option(type, chain), values(vendor, type, tensioner))
        );
        const node = new Node("tensioner", options, {
            ...(options.some(({ name }) => name === "Turnbuckle") ? { default: "Turnbuckle" } : {})
        });
        return [new Value(VENDORS[vendor as VendorId].name, {}, node)];
    });
    return new Node("vendor", [...vendors, new Value("Custom", {}, null, "customTensioner")], { default: "WCP" });
}

export const TABLES = [new Table("tensioner25Table", tensionerNode("#25")), new Table("tensioner35Table", tensionerNode("#35"))];

export const CONTENTS = TABLES;
