import { describe, expect, it } from "vitest";
import {
    discontinuedParts,
    type Fetcher,
    plainText,
    productPages,
    searchStores,
    type StoreSnapshot,
    type StoreVariant,
    storeOf,
    syncStore,
    tableVariants
} from "../src/cli/stores.ts";
import { MemoryFiles } from "../src/util/files.ts";

/** Answers each url from `pages`, and records it; any other url is a 404. */
function fakeFetcher(pages: Record<string, string>): Fetcher & { urls: string[] } {
    const urls: string[] = [];
    const fetcher = (url: string) => {
        urls.push(url);
        return Promise.resolve(url in pages ? { status: 200, text: pages[url]! } : { status: 404, text: "" });
    };
    return Object.assign(fetcher, { urls });
}

const shopifyProduct = (handle: string, title: string, sku: string) => ({
    handle,
    title,
    product_type: "Hardware",
    tags: ["b", "a"],
    body_html: "<p>Strong &amp; light.</p><ul><li>Material: Aluminum</li></ul>",
    variants: [{ sku, title: "Default Title", price: "4.99", available: true }]
});

const productPage = (name: string, sku: string | number, description = "") =>
    `<html><script type="application/ld+json">{"@type": "BreadcrumbList"}</script>` +
    `<script type="application/ld+json">${JSON.stringify({
        "@type": "Product",
        name,
        sku,
        description,
        offers: { price: "6.5", availability: "https://schema.org/InStock" }
    })}</script></html>`;

describe("fs stores", () => {
    it("reads every page of a Shopify store's products, sorted by url", async () => {
        const fetcher = fakeFetcher({
            "https://wcproducts.com/products.json?limit=250&page=1": JSON.stringify({
                products: [shopifyProduct("wcp-0449", 'Rivet (100-Pack)', "WCP-0449")]
            }),
            "https://wcproducts.com/products.json?limit=250&page=2": JSON.stringify({
                products: [shopifyProduct("wcp-0445", "Rivet", "WCP-0445")]
            }),
            "https://wcproducts.com/products.json?limit=250&page=3": JSON.stringify({ products: [] })
        });

        const snapshot = await syncStore(storeOf("wcp"), undefined, { fetcher });

        expect(snapshot.products.map((product) => product.variants[0]!.sku)).toEqual(["WCP-0445", "WCP-0449"]);
        expect(snapshot.products[0]).toEqual({
            title: "Rivet",
            url: "https://wcproducts.com/products/wcp-0445",
            type: "Hardware",
            tags: ["a", "b"],
            description: "Strong & light.\nMaterial: Aluminum",
            variants: [{ sku: "WCP-0445", title: "Default Title", price: "4.99", available: true }]
        });
    });

    it("reads a BigCommerce store's product pages from its sitemap, fetching only new ones unless full", async () => {
        const rivets = "https://www.revrobotics.com/rivets/";
        const screw = "https://www.revrobotics.com/rev-29-2941/";
        const guide = "https://www.revrobotics.com/guide/";
        const fetcher = fakeFetcher({
            "https://www.revrobotics.com/xmlsitemap.php":
                "<sitemapindex><sitemap><loc>https://www.revrobotics.com/xmlsitemap.php?type=products&amp;page=1</loc></sitemap>" +
                "<sitemap><loc>https://www.revrobotics.com/xmlsitemap.php?type=pages&amp;page=1</loc></sitemap></sitemapindex>",
            "https://www.revrobotics.com/xmlsitemap.php?type=products&page=1": `<urlset><url><loc>${rivets}</loc></url><url><loc>${screw}</loc></url><url><loc>${guide}</loc></url></urlset>`,
            [guide]: "<html>No product here</html>",
            [rivets]: productPage(
                "3/16in Rivets",
                763,
                "Product Options\nSKU\nPRODUCT NAME\nREV-29-2971-PK100\n3/16in Rivet - 0.126-0.250in Grip Length\nSTEP FILE"
            ),
            [screw]: productPage("#10-32 Screws", "REV-29-2941-PK50")
        });
        const previous: StoreSnapshot = {
            vendor: "REV",
            source: "",
            products: [{ title: "Old", url: screw, type: "", tags: [], description: "", variants: [] }]
        };

        const snapshot = await syncStore(storeOf("REV"), previous, { fetcher });

        expect(fetcher.urls).not.toContain(screw);
        expect(snapshot.products.map((product) => product.title)).toEqual(["Old", "3/16in Rivets"]);
        expect(snapshot.withoutProducts).toEqual([guide]);
        // A page with no product isn't fetched again
        fetcher.urls.length = 0;
        await syncStore(storeOf("REV"), snapshot, { fetcher });
        expect(fetcher.urls.filter((url) => !url.includes("xmlsitemap"))).toEqual([]);
        // A page selling several parts lists their SKUs in its options table, not its schema.org Product
        expect(snapshot.products[1]!.variants).toEqual([
            {
                sku: "REV-29-2971-PK100",
                title: "3/16in Rivet - 0.126-0.250in Grip Length",
                price: "",
                available: true
            }
        ]);

        const full = await syncStore(storeOf("REV"), previous, { fetcher, full: true });
        expect(full.products.find((product) => product.url === screw)!.variants).toEqual([
            { sku: "REV-29-2941-PK50", title: "Default Title", price: "6.5", available: true }
        ]);
    });

    it("reads options tables' rows and HTML's text", () => {
        expect(tableVariants("Intro\nSKU\nPRODUCT NAME\nREV-41-1717\n15 Tooth\nREV-41-1720\nREV-41-1721\n26 Tooth")).toEqual([
            { sku: "REV-41-1717", title: "15 Tooth" },
            { sku: "REV-41-1720", title: "" },
            { sku: "REV-41-1721", title: "26 Tooth" }
        ]);
        expect(tableVariants("No table")).toEqual([]);
        expect(plainText("<div>a&nbsp;&#8220;b&#x201d;</div><script>x()</script><br>  c  ")).toBe("a “b”\nc");
    });

    it("searches titles and SKUs for every word, and descriptions when asked", () => {
        const snapshot: StoreSnapshot = {
            vendor: "WCP",
            source: "",
            products: [
                {
                    title: "3/16 Blind Rivet",
                    url: "u",
                    type: "",
                    tags: [],
                    description: "Aluminum",
                    variants: [
                        { sku: "WCP-0449", title: ".125-.250", price: "5.99", available: true },
                        { sku: "WCP-0450", title: ".250-.438", price: "6.99", available: true }
                    ]
                }
            ]
        };
        expect(searchStores([snapshot], "rivet 0450")[0]!.variants.map((variant) => variant.sku)).toEqual(["WCP-0450"]);
        expect(searchStores([snapshot], "blind rivet")[0]!.variants).toHaveLength(2);
        expect(searchStores([snapshot], "aluminum")).toEqual([]);
        expect(searchStores([snapshot], "aluminum", true)).toHaveLength(1);
        expect(() => storeOf("mcmaster")).toThrow(/No store for mcmaster/);
    });

    it("links a part to the page selling it, not one listing it with other things", () => {
        const variant = (sku: string, title = "Default Title") => ({ sku, title, price: "", available: true });
        const product = (url: string, title: string, variants: StoreVariant[], description = "") => ({
            url,
            title,
            type: "",
            tags: [],
            description,
            variants
        });
        const nut = variant("REV-29-1016-PK100", "#10-32 Nylock Nut - 100 Pack");
        const screw = variant("REV-29-2914-PK50", "Socket Head Screw #10-32 x 1/2in");
        const snapshot: StoreSnapshot = {
            vendor: "REV",
            source: "",
            products: [
                product("kit", "ION Motor Mounting Blocks", [nut, screw]),
                product("screws", "#10-32 Socket Head Screws", [screw, variant("REV-29-2916-PK50")]),
                product("nut", "#10-32 Nylock Nuts", [variant("REV-29-1016-PK100")]),
                product("shaft", "MAXSpline Shaft", [variant("932")], "Fits bearings (REV-21-1915-PK4) and bushings."),
                product("supports", "MAXTube Internal Supports", [variant("REV-21-3717-PK30")]),
                product("bearings", "ION Bearings", [variant("871")], "Hex Bearing - 4 Pack (REV-21-1915-PK4)")
            ]
        };
        const page = productPages(new MemoryFiles({ "/code/stores/rev.json": JSON.stringify(snapshot) }), "/code");

        expect(page("REV", "REV-29-1016-PK100")).toBe("nut");
        expect(page("REV", "REV-29-2914-PK50")).toBe("screws");
        // In any pack size, on a page whose description alone lists its parts
        expect(page("REV", "REV-21-1915")).toBe("bearings");
        expect(page("REV", "REV-00-0000")).toBeUndefined();
        expect(page("SDS", "R8ZZ")).toBeUndefined();
        // A page the snapshot can't name the part of
        expect(page("GOBILDA", "2800-0004-0010")).toContain("10mm-length");
        // A sprocket whose number a pack of something else shares
        expect(page("REV", "REV-21-3717")).toContain("ION-35-Sprockets");
    });

    it("finds a discontinued part by its store's tag, its description, or the hand-kept list", () => {
        const product = (sku: string, tags: string[], description: string) => ({
            url: "",
            title: "",
            type: "",
            tags,
            description,
            variants: [{ sku, title: "", price: "", available: true }]
        });
        const snapshot: StoreSnapshot = {
            vendor: "REV",
            source: "",
            products: [
                product("REV-1", ["Discontinued"], ""),
                product("REV-2-PK10", [], "This product has been discontinued and replaced by REV-3."),
                product("REV-3", ["New"], "Replaces a discontinued part.")
            ]
        };
        const files = { "/code/stores/rev.json": JSON.stringify(snapshot), "/code/stores/discontinued.json": '{ "WCP": ["WCP-1"] }' };
        const isDiscontinued = discontinuedParts(new MemoryFiles(files), "/code");
        expect(["REV-1", "REV-2", "REV-3"].map((part) => isDiscontinued("REV", part))).toEqual([true, true, false]);
        expect([isDiscontinued("WCP", "WCP-1"), isDiscontinued("WCP", "WCP-2")]).toEqual([true, false]);
    });
});
