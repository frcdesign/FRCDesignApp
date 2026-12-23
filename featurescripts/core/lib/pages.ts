/** Where a library part's vendor sells it: its Description, where its table has no page of its own. */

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
