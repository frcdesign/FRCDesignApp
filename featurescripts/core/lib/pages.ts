/** Where a library part's vendor sells it: its link, and its Description where its table has no page of its own. */

import { definitionFiles, modulePath } from "../../../fs/src/cli/definitions.ts";
import { productPages } from "../../../fs/src/cli/stores.ts";
import { dirname } from "../../../fs/src/util/path.ts";

const storePage = productPages(definitionFiles(), dirname(dirname(dirname(modulePath(import.meta.url)))));

// The vendors whose ids here aren't their stores'
const STORES: Record<string, string> = { AM: "ANDYMARK", TTB: "THRIFTYBOT" };

/** The page selling a vendor's part number, or undefined where no store's snapshot has one. */
export function productPage(vendor: string, partNumber: string | undefined): string | undefined {
    return storePage(STORES[vendor] ?? vendor, partNumber);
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
