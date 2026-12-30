/**
 * Vendors' storefronts, synced into `featurescripts/stores/<vendor>.json` by `fs stores sync`, so part tables and
 * research read products offline (see docs/featurescripts/stores.md).
 *
 * Shopify stores publish every product, with its variants' SKUs, at `/products.json`. BigCommerce stores publish
 * none: their product sitemap lists each product's page, whose schema.org Product gives its name, SKU, price and
 * description.
 */

import type { Files } from "../util/files.ts";
import { join } from "../util/path.ts";
import { dumpJson } from "../util/py-json.ts";

export enum Platform {
    SHOPIFY = "shopify",
    BIGCOMMERCE = "bigcommerce"
}

export interface Store {
    /** As the part tables name vendors. */
    vendor: string;
    name: string;
    host: string;
    platform: Platform;
}

// McMaster-Carr publishes no catalog and refuses automated reads, so its tables are transcribed by hand
export const STORES: readonly Store[] = [
    { vendor: "WCP", name: "WCP", host: "wcproducts.com", platform: Platform.SHOPIFY },
    { vendor: "ANDYMARK", name: "AndyMark", host: "andymark.com", platform: Platform.SHOPIFY },
    { vendor: "THRIFTYBOT", name: "ThriftyBot", host: "www.thethriftybot.com", platform: Platform.SHOPIFY },
    { vendor: "CTRE", name: "CTR Electronics", host: "store.ctr-electronics.com", platform: Platform.SHOPIFY },
    { vendor: "REV", name: "REV Robotics", host: "www.revrobotics.com", platform: Platform.BIGCOMMERCE },
    { vendor: "GOBILDA", name: "goBILDA", host: "www.gobilda.com", platform: Platform.BIGCOMMERCE }
];

/** The folder the snapshots are in, relative to the code folder. */
export const STORES_FOLDER = "stores";

export interface StoreVariant {
    sku: string;
    /** "Default Title" where a product has one variant. */
    title: string;
    /** US dollars, as the store writes it. */
    price: string;
    available: boolean;
}

export interface StoreProduct {
    title: string;
    url: string;
    /** The store's product type; empty where it has none. */
    type: string;
    tags: string[];
    /** Its description as plain text, a line per paragraph or list item. */
    description: string;
    variants: StoreVariant[];
}

export interface StoreSnapshot {
    vendor: string;
    source: string;
    products: StoreProduct[];
    /** BigCommerce only: the sitemap's pages with no schema.org Product, which a sync skips unless full. */
    withoutProducts?: string[];
}

export class StoreError extends Error {}

export interface Fetched {
    status: number;
    text: string;
}

/** What fetches a store's pages: `fetch`, or a stand-in in tests. */
export type Fetcher = (url: string) => Promise<Fetched>;

// Some stores refuse clients' default user agents
const USER_AGENT = "Mozilla/5.0 (compatible; FRCDesign fs stores sync)";

export const fetchPage: Fetcher = async (url) => {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(60_000) });
    return { status: response.status, text: await response.text() };
};

export function storeOf(vendor: string): Store {
    const store = STORES.find((each) => each.vendor === vendor.toUpperCase());
    if (!store) {
        throw new StoreError(`No store for ${vendor}; stores are ${STORES.map((each) => each.vendor).join(", ")}.`);
    }
    return store;
}

export function snapshotPath(codeFolder: string, vendor: string): string {
    return join(codeFolder, STORES_FOLDER, `${vendor.toLowerCase()}.json`);
}

/** A store's snapshot, or undefined before its first sync. */
export function loadStore(files: Files, codeFolder: string, vendor: string): StoreSnapshot | undefined {
    const path = snapshotPath(codeFolder, vendor);
    return files.stat(path)?.isFile ? (JSON.parse(files.readText(path)) as StoreSnapshot) : undefined;
}

// Pages selling parts the snapshots don't name, or name wrongly, as where a pack of tube supports shares a sprocket's
// number, REV-21-3717. They win over a snapshot's
const M4_SOCKET_HEAD_LENGTHS = [6, 7, 8, 9, 10, 11, 12, 14, 16];
const REV_35_SPROCKETS = Array.from({ length: 26 }, (_, index) => `REV-21-${3706 + index}`);
const UNLISTED_PAGES: Record<string, Record<string, string>> = {
    GOBILDA: {
        ...Object.fromEntries(
            M4_SOCKET_HEAD_LENGTHS.map((length) => [
                `2800-0004-${String(length).padStart(4, "0")}`,
                `https://www.gobilda.com/m4-x-0-7mm-zinc-plated-socket-head-screw-${length}mm-length/`
            ])
        ),
        "2801-0004-0008": "https://www.gobilda.com/2801-series-zinc-plated-steel-washer-4mm-id-x-8mm-od/",
        "2812-0004-0007": "https://www.gobilda.com/m4-x-0-7mm-nylock-nut/"
    },
    ANDYMARK: Object.fromEntries([
        ...["am-2647", "am-2648", "am-3155", "am-3156", "am-3435", "am-3436", "am-3664", "am-3665"].flatMap((sku) =>
            ["black", "gray"].map((color) => [`${sku}_${color}`, "https://andymark.com/products/stealth-and-sushi-wheels"])
        ),
        ...["am-4685", "am-5437"].map((sku) => [sku, "https://andymark.com/products/flywheels-for-stealth-wheel"])
    ]),
    WCP: {
        ...Object.fromEntries(["WCP-2065", "WCP-2068"].map((sku) => [sku, "https://wcproducts.com/products/tube-plugs"])),
        "WCP-0582": "https://wcproducts.com/products/discontinued-gears-pulleys-sprockets",
        "217-6515": "https://wcproducts.com/products/brushless-motors"
    },
    REV: Object.fromEntries([
        ...["REV-21-2618", "REV-21-2634"].map((sku) => [sku, "https://www.revrobotics.com/MAXLift-Bearing-Blocks/"]),
        ...REV_35_SPROCKETS.map((sku) => [sku, "https://www.revrobotics.com/ION-35-Sprockets/"]),
        ...[2003, 2004, 2005, 2006].map((number) => [`REV-21-${number}`, "https://www.revrobotics.com/.5in-Hex-Shaft-Spacers/"]),
        ...[2085, 2086, 2087, 2088, 2089, 2090, 2092, 2095].map((number) => [`REV-21-${number}`, "https://www.revrobotics.com/10-spacers/"]),
        ["REV-41-1660", "https://www.revrobotics.com/550-motor-pinions/"]
    ]),
    SWYFT: Object.fromEntries([
        ...["SR-HUB-01", "SR-HUB-03", "SR-COLLAR-HEXSPLINE-CLAMP-01", "SR-COLLAR-8mm-SETSCREW", "SHC-0003", "SHC-0004", "SHC-0005"].map((sku) => [
            sku,
            "https://swyftrobotics.com/structure/shaft-collars"
        ]),
        ...["SR-HEXto3DPRINT-01", "SR-AXLE-HEXtoSPLINE-0.5in-1in-AL6061"].map((sku) => [sku, "https://swyftrobotics.com/motion/frc-axle-adapters"]),
        ...["BRG-1001", "BRG-1002", "BRG-8mm-14mm-01"].map((sku) => [sku, "https://swyftrobotics.com/motion/bearings"]),
        ...["1.5", "2.5", "3.5", "4.5"].map((size) => [
            `SR-INTAKEWHEEL-${size}IN-0.5INHEX-02`,
            "https://swyftrobotics.com/motion/swyft-intake-wheels"
        ]),
        ...["4in", "72mm", "96mm"].map((size) => [`SR-FLYWHEEL-${size}`, "https://swyftrobotics.com/motion/steel-flywheels"]),
        ...["01", "11", "12", "13"].map((size) => [`SR-TUBEBLOCK-${size}`, "https://swyftrobotics.com/structure/swyft-tube-endcaps"]),
        ...["07", "10", "12", "15", "20", "25", "30", "35", "40"].map((size) => [
            `SR-STANDOFF-1032-${size}`,
            "https://swyftrobotics.com/structure/10-32-threaded-standoffs"
        ])
    ]),
    LAI: Object.fromEntries([
        ...["240102", "240103", "240104", "240105"].map((sku) => [sku, "https://lastanvil.com/products/1-x-1-x-0-0625-end-cap"]),
        ...["260160", "260161"].map((sku) => [sku, "https://lastanvil.com/products/3dp-hex-inserts"])
    ])
};

/** A part number however it's cased and packed: REV-21-2286-PK10 is a pack of REV-21-2286. */
const barePart = (partNumber: string): string => partNumber.toUpperCase().replace(/-PK\d+$/, "");

// How a REV page selling several parts names each where it has no options table: a line ending `(REV-21-1915-PK4)`, or
// its `REV-29-1222 STEP File`
const LISTED_PART = /\(([A-Z\d]+(?:-[A-Z\d]+)+)\)$|^([A-Z\d]+(?:-[A-Z\d]+)+) STEP File$/gm;

/** How many of a part's title's words its page's title has. */
function sharedWords(pageTitle: string, partTitle: string): number {
    const words = (title: string) => new Set(title.toLowerCase().match(/[a-z\d#]+/g));
    const page = words(pageTitle);
    return [...words(partTitle)].filter((word) => page.has(word)).length;
}

/**
 * A store's product pages, by bare part number: the page selling it alone, else the one titled most like it, since a
 * kit's page lists its screws too, else the one describing it.
 */
function pagesByPart(vendor: string, products: StoreProduct[]): Map<string, string> {
    const best = new Map<string, { url: string; rank: number }>();
    const add = (partNumber: string, url: string, rank: number) => {
        const part = barePart(partNumber);
        if (part && rank > (best.get(part)?.rank ?? -Infinity)) best.set(part, { url, rank });
    };
    for (const [sku, url] of Object.entries(UNLISTED_PAGES[vendor] ?? {})) add(sku, url, Infinity);
    for (const { url, title, variants, description } of products) {
        for (const variant of variants) {
            add(variant.sku, url, variants.length === 1 ? Infinity : sharedWords(title, variant.title));
        }
        // BigCommerce's product id, not a SKU: the page sells several parts
        if (!/^\d+$/.test(variants[0]?.sku ?? "")) continue;
        for (const match of description.matchAll(LISTED_PART)) add((match[1] ?? match[2])!, url, -1);
    }
    return new Map([...best].map(([part, { url }]) => [part, url]));
}

/**
 * Finds the page selling a vendor's part number, in any pack size, from the stores' snapshots; undefined where none
 * does. Part tables link to it.
 */
export function productPages(
    files: Files,
    codeFolder: string
): (vendor: string, partNumber: string | null | undefined) => string | undefined {
    const stores = new Map<string, Map<string, string>>();
    return (vendor, partNumber) => {
        if (!partNumber) return undefined;
        let pages = stores.get(vendor);
        if (!pages) {
            pages = pagesByPart(vendor, loadStore(files, codeFolder, vendor)?.products ?? []);
            stores.set(vendor, pages);
        }
        return pages.get(barePart(partNumber));
    };
}

/** By vendor, the parts whose stores say they're discontinued only in tables their pages load, so transcribed by hand. */
const DISCONTINUED_FILE = "discontinued.json";

/** Finds whether a vendor has discontinued a part: its store tags or describes it so, or `discontinued.json` lists it. */
export function discontinuedParts(files: Files, codeFolder: string): (vendor: string, partNumber: string) => boolean {
    const path = join(codeFolder, STORES_FOLDER, DISCONTINUED_FILE);
    const listed: Record<string, string[]> = files.stat(path)?.isFile ? JSON.parse(files.readText(path)) : {};
    const stores = new Map<string, Set<string>>();
    return (vendor, partNumber) => {
        let parts = stores.get(vendor);
        if (!parts) {
            const products = (loadStore(files, codeFolder, vendor)?.products ?? []).filter(
                ({ tags, description }) =>
                    tags.includes("Discontinued") || description.includes("This product has been discontinued")
            );
            const skus = products.flatMap(({ variants }) => variants.map(({ sku }) => sku));
            parts = new Set([...skus, ...(listed[vendor] ?? [])].map(barePart));
            stores.set(vendor, parts);
        }
        return parts.has(barePart(partNumber));
    };
}

export function dumpSnapshot(snapshot: StoreSnapshot): string {
    return dumpJson(snapshot, 1) + "\n";
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** HTML as plain text: a line per paragraph, list item, row or break, each trimmed, none empty. */
export function plainText(html: string): string {
    return html
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
        .replace(/<(?:br|\/p|\/li|\/tr|\/h\d|\/div|\/td|\/th)\b[^>]*>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, code: string) => {
            if (code.startsWith("#x") || code.startsWith("#X")) return String.fromCodePoint(parseInt(code.slice(2), 16));
            if (code.startsWith("#")) return String.fromCodePoint(Number(code.slice(1)));
            return ENTITIES[code.toLowerCase()] ?? entity;
        })
        .split("\n")
        .map((line) => line.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .join("\n");
}

async function getText(fetcher: Fetcher, url: string): Promise<string> {
    const { status, text } = await fetcher(url);
    if (status !== 200) throw new StoreError(`${url}: ${status}`);
    return text;
}

/** Every product a Shopify store lists, a page of 250 at a time. */
export async function shopifyProducts(store: Store, fetcher: Fetcher): Promise<StoreProduct[]> {
    const products: StoreProduct[] = [];
    for (let page = 1; ; page++) {
        const listed = JSON.parse(await getText(fetcher, `https://${store.host}/products.json?limit=250&page=${page}`))
            .products as any[];
        if (!listed.length) return products;
        for (const product of listed) {
            products.push({
                title: product.title.trim(),
                url: `https://${store.host}/products/${product.handle}`,
                type: product.product_type ?? "",
                tags: [...(product.tags ?? [])].sort(),
                description: plainText(product.body_html ?? ""),
                variants: (product.variants ?? []).map((variant: any) => ({
                    sku: (variant.sku ?? "").trim(),
                    title: variant.title,
                    price: variant.price,
                    available: Boolean(variant.available)
                }))
            });
        }
    }
}

const locations = (xml: string): string[] =>
    [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]!.replaceAll("&amp;", "&"));

/** The product pages a BigCommerce store's sitemap lists, from each products sitemap its index names. */
export async function bigCommerceProductUrls(store: Store, fetcher: Fetcher): Promise<string[]> {
    const index = locations(await getText(fetcher, `https://${store.host}/xmlsitemap.php`));
    const urls = new Set<string>();
    for (const sitemap of index.filter((url) => url.includes("type=products"))) {
        for (const url of locations(await getText(fetcher, sitemap))) urls.add(url);
    }
    return [...urls];
}

// A part number in a product page's options table, like `REV-29-2971-PK100`
const TABLE_SKU = /^[A-Z][A-Z\d]*(?:-[A-Z\d]+)+$/;

/**
 * The rows of a description's options table, under its `SKU` heading: each SKU, and the line after it as its title.
 * REV lists a page's variants only this way.
 */
export function tableVariants(description: string): { sku: string; title: string }[] {
    const lines = description.split("\n");
    const start = lines.indexOf("SKU");
    if (start < 0) return [];
    const rows: { sku: string; title: string }[] = [];
    for (let index = start + 1; index < lines.length; index++) {
        if (!TABLE_SKU.test(lines[index]!)) continue;
        const title = lines[index + 1];
        rows.push({ sku: lines[index]!, title: title === undefined || TABLE_SKU.test(title) ? "" : title });
    }
    return rows;
}

/**
 * A BigCommerce product page's schema.org Product; undefined where it has none. Its SKU is BigCommerce's product id
 * where the page sells several parts, whose SKUs its options table lists instead, without their prices.
 */
export function bigCommerceProduct(url: string, html: string): StoreProduct | undefined {
    for (const match of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
        let data: any;
        try {
            data = JSON.parse(match[1]!);
        } catch {
            continue;
        }
        if (data?.["@type"] !== "Product") continue;
        const offer = Array.isArray(data.offers) ? data.offers[0] : data.offers;
        const description = plainText(String(data.description ?? "").replace(/\n/g, "<br>"));
        const available = String(offer?.availability ?? "").endsWith("InStock");
        const sku = String(data.mpn ?? data.sku ?? "").trim();
        const rows = /^\d*$/.test(sku) ? tableVariants(description) : [];
        return {
            title: plainText(String(data.name ?? "")),
            url,
            type: "",
            tags: [],
            description,
            variants: rows.length
                ? rows.map((row) => ({ ...row, price: "", available }))
                : [{ sku, title: "Default Title", price: String(offer?.price ?? ""), available }]
        };
    }
    return undefined;
}

export interface SyncOptions {
    fetcher?: Fetcher;
    /** BigCommerce only: fetch every page again, not just those the snapshot lacks. */
    full?: boolean;
    /** Pages fetched at once from a BigCommerce store. */
    concurrency?: number;
    log?: (text: string) => void;
}

/**
 * A store's products as a snapshot, sorted by url so a sync's diff shows what changed. A BigCommerce store's pages
 * already in `previous` are kept as they are unless `full`: its sitemap says nothing of when a page changed.
 */
export async function syncStore(
    store: Store,
    previous: StoreSnapshot | undefined,
    { fetcher = fetchPage, full = false, concurrency = 4, log = () => {} }: SyncOptions = {}
): Promise<StoreSnapshot> {
    if (store.platform === Platform.SHOPIFY) {
        return {
            vendor: store.vendor,
            source: `https://${store.host}/products.json`,
            products: byUrl(await shopifyProducts(store, fetcher))
        };
    }
    const kept = new Map(full ? [] : (previous?.products ?? []).map((product) => [product.url, product]));
    const skipped = new Set(full ? [] : (previous?.withoutProducts ?? []));
    const urls = await bigCommerceProductUrls(store, fetcher);
    const missing = urls.filter((url) => !kept.has(url) && !skipped.has(url));
    log(`${store.name}: ${urls.length} product pages, ${missing.length} to fetch.`);
    const fetched = new Map<string, StoreProduct | undefined>();
    let next = 0;
    const worker = async () => {
        while (next < missing.length) {
            const url = missing[next++]!;
            fetched.set(url, bigCommerceProduct(url, await getText(fetcher, url)));
        }
    };
    await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
    const products = urls.flatMap((url) => {
        const product = kept.get(url) ?? fetched.get(url);
        return product ? [product] : [];
    });
    const withoutProducts = urls.filter((url) => skipped.has(url) || (fetched.has(url) && !fetched.get(url))).sort();
    return {
        vendor: store.vendor,
        source: `https://${store.host}/xmlsitemap.php?type=products, each page's schema.org Product`,
        products: byUrl(products),
        ...(withoutProducts.length ? { withoutProducts } : {})
    };
}

const byUrl = (products: StoreProduct[]): StoreProduct[] =>
    [...products].sort((a, b) => (a.url < b.url ? -1 : a.url > b.url ? 1 : 0));

export interface Found {
    vendor: string;
    product: StoreProduct;
    /** The variants matched, or every one where the product itself matched. */
    variants: StoreVariant[];
}

/**
 * The products whose title or SKUs match every word of `query`, ignoring case; a word matches as a substring. With
 * `inDescription`, a description's text counts too.
 */
export function searchStores(snapshots: StoreSnapshot[], query: string, inDescription = false): Found[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));
    const found: Found[] = [];
    for (const snapshot of snapshots) {
        for (const product of snapshot.products) {
            const text = [product.title, ...product.variants.map((variant) => variant.sku)];
            if (inDescription) text.push(product.description);
            if (!matches(text.join("\n"))) continue;
            const variants = product.variants.filter((variant) =>
                matches([product.title, variant.title, variant.sku].join("\n"))
            );
            found.push({
                vendor: snapshot.vendor,
                product,
                variants: variants.length ? variants : product.variants
            });
        }
    }
    return found;
}
