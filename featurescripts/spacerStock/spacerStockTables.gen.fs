FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from spacerStockTables.ts by `fs gen` -- DO NOT EDIT */

export enum SpacerStockVendor
{
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum SpacerStockColor
{
    annotation { "Name" : "Silver" }
    SILVER,
    annotation { "Name" : "Red" }
    RED,
    annotation { "Name" : "Green" }
    GREEN,
    annotation { "Name" : "Purple" }
    PURPLE
}

/** The spacer stock each vendor sells, by the feature's parameters in order. */
export const SPACER_STOCK = {
    SpacerStockVendor.ANDYMARK : {
        SpacerStockColor.SILVER : { "name" : "0.5 in. Hex Aluminum Spacer Stock, Silver", "vendor" : "AndyMark", "partNumber" : "am-3896-3", "url" : "https://andymark.com/products/0-5-in-aluminum-hex-spacer-stock" },
        SpacerStockColor.RED : { "name" : "0.5 in. Hex Aluminum Spacer Stock, Red", "vendor" : "AndyMark", "partNumber" : "am-3896-3_red", "url" : "https://andymark.com/products/0-5-in-aluminum-hex-spacer-stock" },
        SpacerStockColor.GREEN : { "name" : "0.5 in. Hex Aluminum Spacer Stock, Green", "vendor" : "AndyMark", "partNumber" : "am-3896-3_green", "url" : "https://andymark.com/products/0-5-in-aluminum-hex-spacer-stock" },
        SpacerStockColor.PURPLE : { "name" : "0.5 in. Hex Aluminum Spacer Stock, Purple", "vendor" : "AndyMark", "partNumber" : "am-3896-3_purple", "url" : "https://andymark.com/products/0-5-in-aluminum-hex-spacer-stock" }
    }
};
