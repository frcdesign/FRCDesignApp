FeatureScript 2960;
/**
 * Tags parts with what they're cut from, or that they're printed, for FRCDesignApp's BOM: an attribute (`STOCK_ATTRIBUTE`)
 * its cut scan (`src/backend/features/bom/cut-scan.fs`) reads. The BOM lists a tagged part by its stock, like
 * `2x1 1/16" wall box tube` or `1/8" plate`, where one without a tag is only judged by its shape. It measures lengths itself, and
 * takes no notice of a tag its part no longer fits, so a tag needn't change with what's cut from its part later.
 */
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "onshape/std/sheetMetalUtils.fs", version : "2960.0");

export const STOCK_ATTRIBUTE = "frcStock";

/** The attribute's format: a field changing meaning bumps it. */
export const STOCK_VERSION = 1;

/**
 * What a part's cut from. FRCDesignApp reads these by name (`src/backend/features/bom/measure.ts`).
 */
export enum StockForm
{
    /** Sheet or plate, `thickness` thick. */
    PLATE,
    /** Rectangular tube: `width` by `height`, with a `wall`. */
    TUBE,
    ANGLE,
    CHANNEL,
    /** `width` across its flats. */
    HEX,
    /** Any other shape, which its `name` says: `width` by `height`. */
    PROFILE,
    /** 3D printed, from `material`. */
    PRINTED,
    /** Bought or made at its size, like a belt, so there's nothing to cut. */
    FINISHED
}

/**
 * Tags a part with its stock. Tag the body it ends up as: a boolean which splits a body keeps its attributes on only one
 * of the pieces.
 *
 * @param stock {{
 *      @field form {StockForm}
 *      @field thickness {ValueWithUnits} : @optional
 *      @field width {ValueWithUnits} : @optional
 *      @field height {ValueWithUnits} : @optional
 *      @field wall {ValueWithUnits} : @optional
 *      @field name {string} : @optional What it's sold as, e.g. `"2x1 Tube (WCP, 1/16 in. wall)"`.
 *      @field lengths {array} : @optional The lengths it's sold in.
 *      @field material {string} : @optional What it's printed from, by its material's name. The part's only taken to be
 *              printed while that's still its material.
 * }}
 */
export function tagStock(context is Context, body is Query, stock is map)
precondition
{
    stock.form is StockForm;
}
{
    setAttribute(context, {
                "entities" : body,
                "name" : STOCK_ATTRIBUTE,
                "attribute" : mergeMaps(stock, { "version" : STOCK_VERSION })
            });
}

/**
 * Tags a part as 3D printed, from the material it's given.
 */
export function tagPrinted(context is Context, body is Query, printedFrom is Material)
{
    tagStock(context, body, { "form" : StockForm.PRINTED, "material" : printedFrom.name });
}

/** A plate is this many times as big across as it's thick, or it's bar or block. */
const PLATE_WIDTH_RATIO = 4;

/** How much of the prism of its face a plate fills, less the pockets and countersinks in it; a tube's wall is far less. */
const PLATE_FILL_MIN = 0.75;

/**
 * Tags the part `face` is on as plate, if it's one: flat, and as thick everywhere as from its face to its far side. Call it
 * before lightening the part, after which it's too open to tell by its shape. Leaves a part with a tag as it is.
 *
 * @param face : A planar face of a solid part.
 */
export function tagIfPlate(context is Context, face is Query)
{
    const part = qOwnerBody(face);
    // Sheet metal's thickness is its feature's, and its parts are rebuilt as they're cut
    if (getAttribute(context, { "entity" : part, "name" : STOCK_ATTRIBUTE }) != undefined || queryContainsActiveSheetMetal(context, part))
    {
        return;
    }
    const facePlane = evPlane(context, { "face" : face });
    const bounds = evBox3d(context, { "topology" : part, "cSys" : coordSystem(facePlane), "tight" : true });
    const span = bounds.maxCorner - bounds.minCorner;
    const thickness = span[2];
    const area = evArea(context, { "entities" : face });
    const isFlat = min(span[0], span[1]) >= thickness * PLATE_WIDTH_RATIO;
    if (isFlat && evVolume(context, { "entities" : part }) >= area * thickness * PLATE_FILL_MIN)
    {
        tagStock(context, part, { "form" : StockForm.PLATE, "thickness" : thickness });
    }
}
