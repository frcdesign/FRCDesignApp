/**
 * FRCDesignLib's sprockets, for Robot sprocket's Library sprocket. Run `npm run fs -- gen` after editing.
 *
 * Each comes from FRCDesign's Sprockets & Chain Accessories group (vendor/frcdesign-sprockets.json, which `npx tsx
 * featurescripts/chain/sprocketProducts.ts fetch` refreshes): one per configuration with a part number, read from its
 * record's name, as Robot pulley's are (released/belt/pulleyProducts.ts). Double sprockets, for two chains, are left
 * out, as Robot sprocket makes one.
 *
 * `librarySprocketTable` chooses one. In Chain mode, where the chain has set each sprocket's chain and teeth,
 * `sprocketProductTable` chooses only a vendor and a bore, and Robot sprocket matches each sprocket to one.
 */

import { definitionFiles, modulePath, scriptArguments } from "../../fs/src/cli/definitions.ts";
import { Constant, Import } from "../../fs/src/cli/gen.ts";
import { ProductsByBore, boreNamed, productKey, products } from "../../fs/src/cli/library-products.ts";
import * as library from "../../fs/src/cli/library.ts";
import { Node, Table, Value, number } from "../../fs/src/cli/tables.ts";

const SNAPSHOT = modulePath(new URL("vendor/frcdesign-sprockets.json", import.meta.url).href);

if (scriptArguments(import.meta.url)?.join(" ") === "fetch") {
    await library.fetchGroupTo(
        SNAPSHOT,
        "Sprockets & Chain Accessories",
        (name) => name.includes("Sprocket") && !["Custom", "Idler", "Tensioner"].some((left) => name.includes(left))
    );
    process.exit();
}

const CHAIN_TYPES: Record<string, string> = { "#25": "ChainType.ANSI_25", "#35": "ChainType.ANSI_35" };

// `16t Aluminum Sprocket (#25, 1/2" Hex Bore, Double Hub)`, `32t Aluminum Plate Sprocket (#25, 1.125" Round Bore)`
const RECORD = /^(?<teeth>\d+)t (?<kind>[^(]*)Sprocket \((?<chain>#\d+), (?<bore>.+?) Bore\b/;

interface Choice {
    chain: string;
    teeth: number;
}

function sprockets(): ProductsByBore<Choice> {
    const found = new ProductsByBore<Choice>();
    const seen = new Set<string>();
    for (const product of products(Object.values(library.load(definitionFiles(), SNAPSHOT)))) {
        const match = RECORD.exec(product.name)?.groups;
        const bore = match && boreNamed(match.bore!);
        if (!match || bore === undefined || match.kind!.includes("Double") || !(match.chain! in CHAIN_TYPES)) continue;
        // Of the same chain and teeth, the first
        const key = productKey(product.vendor, bore, match.chain!, match.teeth!);
        if (seen.has(key)) continue;
        seen.add(key);
        const teeth = Number(match.teeth);
        found.add(product, bore, { chainType: CHAIN_TYPES[match.chain!]!, teeth: number(teeth) }, { chain: match.chain!, teeth });
    }
    return found;
}

/** A vendor's sprockets with a bore: by chain (where it has several), then teeth, each its `index` in SPROCKET_PRODUCTS. */
function sprocketNode(choices: Choice[]): Node {
    const ofChain = (chain: string): Node => {
        const indexed = choices.map((choice, index) => ({ ...choice, index })).filter((choice) => choice.chain === chain);
        return new Node(
            "teeth",
            [...indexed].sort((a, b) => a.teeth - b.teeth).map(({ teeth, index }) => new Value(`${teeth}T`, { index: number(index) })),
            // Its studio's own default
            { default: `${indexed[0]!.teeth}T` }
        );
    };
    const chains = Object.keys(CHAIN_TYPES).filter((chain) => choices.some((choice) => choice.chain === chain));
    if (chains.length === 1) return ofChain(chains[0]!);
    return new Node(
        "chainType",
        chains.map((chain) => new Value(chain, {}, ofChain(chain))),
        { displayName: "Chain type" }
    );
}

const SPROCKETS = sprockets();

export const CONTENTS = [
    new Import("chain/chainCommon.fs"),
    new Table("librarySprocketTable", SPROCKETS.table(sprocketNode)),
    new Table("sprocketProductTable", SPROCKETS.table()),
    new Constant("SPROCKET_PRODUCTS", SPROCKETS.expression())
];
