# Vendors' stores

Part tables and COTS research read vendors' products from snapshots of their storefronts, in `featurescripts/stores/`.
`fs stores sync` writes them, and `fs stores search` finds products in them, so nobody browses a store to find a part
number. Neither calls Onshape.

```
npm run fs -- stores sync                 # every store
npm run fs -- stores sync WCP REV         # some
npm run fs -- stores sync GOBILDA --full  # fetch every product page again
npm run fs -- stores search 3/16 rivet    # titles and SKUs with every word
npm run fs -- stores search bearing --vendor ANDYMARK --descriptions
```

The code is `fs/src/cli/stores.ts`, and `fs/tests/stores.test.ts` tests it against a fake store.

## The stores

`STORES` lists them, by the vendor code part tables use:

| Vendor       | Store                       | Platform    |
| ------------ | --------------------------- | ----------- |
| `WCP`        | `wcproducts.com`            | Shopify     |
| `ANDYMARK`   | `andymark.com`              | Shopify     |
| `THRIFTYBOT` | `www.thethriftybot.com`     | Shopify     |
| `CTRE`       | `store.ctr-electronics.com` | Shopify     |
| `REV`        | `www.revrobotics.com`       | BigCommerce |
| `GOBILDA`    | `www.gobilda.com`           | BigCommerce |

Not synced:

- McMaster-Carr publishes no catalog, and its pages refuse automated reads. They open in a person's own Chrome, driven
  with Claude in Chrome. Its rows are transcribed from its tables there, as
  `featurescripts/fasteners/vendor/mcmaster-inch.json` and `featurescripts/bearings/vendor/mcmaster-bearings.json` are.
- Swyft's store is its own Next.js site, with no product feed.

## How each platform is read

- **Shopify** publishes every product, with each variant's SKU, price and availability, at
  `https://{store}/products.json?limit=250&page={n}`. A sync reads every page, a few requests a store.
- **BigCommerce** publishes no feed. Its sitemap index (`/xmlsitemap.php`) names its product sitemaps, which list each
  product's page. Each page holds a schema.org `Product` in JSON-LD: its name, SKU, price, availability and
  description. A page selling several parts gives BigCommerce's numeric product id as its SKU. REV lists those parts in
  an options table in the description instead, a SKU then its title; `tableVariants` reads it, without prices.
- A BigCommerce sitemap says nothing of when a page changed. A sync fetches only pages its snapshot lacks, four at a
  time; `--full` fetches every one again. Pages with no `Product` are kept in `withoutProducts`, so they're skipped too.

## A snapshot

`featurescripts/stores/<vendor>.json`, sorted by url, so a sync's diff shows what the store changed:

- `vendor` and `source`;
- `products`: each one's `title`, `url`, `type`, `tags`, `description` as plain text (a line per paragraph or list
  item), and `variants`: each `sku`, `title` ("Default Title" for a product's only one), `price` in dollars as the
  store writes it, and `available`;
- `withoutProducts`, for a BigCommerce store.

A part table reads one with `loadStore` (`definitionFiles()`, the code folder, the vendor), so `fs gen` stays offline.
`fastenerTables.ts` reads its stores' screws, nuts and rivets this way (`storeSnapshot`, `storeProducts`, `storeStock`, `storeRivets`).

A sync changes what tables read, so run `fs gen` after one and review what moved: a new length or part number is the
store's, but a title the table's pattern misreads shows up as an odd option, like `313/1000 in` from WCP's `.313"`.

## Links

A part's link is the page selling it, never a search: tables look it up by part number with `productPages`, which finds
any pack size of it, or a page listing several parts. `UNLISTED_PAGES` names the pages a snapshot can't. A part no page
sells keeps the link its table has, or none, and FRCDesignApp makes one from its part number
(`getVendorPartUrl`).

## Discontinued parts

`discontinuedParts` says whether a vendor has discontinued a part: its store tags it `Discontinued` (AndyMark) or says so
in its description (REV, goBILDA), or `stores/discontinued.json` lists it. That file is transcribed by hand from WCP's
Discontinued pages, whose tables no sync can read; they load by script, so read them in a browser.

- A part its maker discontinued stays, marked as FRCDesignLib marks one: `217-6515 (Discontinued)` as its part number
  (`listedPartNumber`).
- A part only a reseller discontinued is dropped, since it's still sold elsewhere: AndyMark's screws, say, which
  McMaster-Carr sells. A released set lists it as dropped (`LookupTable`'s `dropped`), so a document holding it fails with
  a message rather than building the vendor's one other part.
