/** Where a library part's vendor sells it, and whether it still does. */

import { definitionFiles, modulePath } from "../../../fs/src/cli/definitions.ts";
import { discontinuedParts, productPages } from "../../../fs/src/cli/stores.ts";
import { dirname } from "../../../fs/src/util/path.ts";

const CODE_FOLDER = dirname(dirname(dirname(modulePath(import.meta.url))));
const storePage = productPages(definitionFiles(), CODE_FOLDER);
const storeDiscontinued = discontinuedParts(definitionFiles(), CODE_FOLDER);

// The vendors whose ids here aren't their stores'
const STORES: Record<string, string> = { AM: "ANDYMARK", TTB: "THRIFTYBOT" };

/** The page selling a vendor's part number, or undefined where no store's snapshot has one. */
export function productPage(vendor: string, partNumber: string | undefined): string | undefined {
    return storePage(STORES[vendor] ?? vendor, partNumber);
}

/** A part's number as its Part number property has it, marked as FRCDesignLib marks a discontinued part's. */
export function listedPartNumber(vendor: string, partNumber: string): string {
    return storeDiscontinued(STORES[vendor] ?? vendor, partNumber) ? `${partNumber} (Discontinued)` : partNumber;
}

const SEARCHES: Record<string, (partNumber: string) => string> = {
    WCP: (partNumber) => `https://wcproducts.com/search?q=${partNumber}`,
    AM: (partNumber) => `https://andymark.com/search?q=${partNumber}`,
    REV: (partNumber) => `https://www.revrobotics.com/search.php?search_query=${partNumber}&section=product`,
    TTB: (partNumber) => `https://www.thethriftybot.com/search?q=${partNumber}`
};

/** A search of its vendor's site for a part number, which finds its product page. */
export function searchUrl(vendor: string, partNumber: string): string {
    const search = SEARCHES[vendor];
    if (search === undefined) throw new Error(`No search for ${vendor}'s parts`);
    return search(partNumber);
}
