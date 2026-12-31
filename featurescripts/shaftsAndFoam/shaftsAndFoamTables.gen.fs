FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from shaftsAndFoamTables.ts by `fs gen` -- DO NOT EDIT */

export enum OutputShaftVendor
{
    annotation { "Name" : "WCP" }
    WCP
}

export enum OutputShaftEnd
{
    annotation { "Name" : "Hex" }
    HEX,
    annotation { "Name" : "1/2 in round" }
    ROUND
}

export enum OutputShaftLength
{
    annotation { "Name" : "4 in" }
    IN_4,
    annotation { "Name" : "6 in" }
    IN_6,
    annotation { "Name" : "8 in" }
    IN_8
}

export enum LiveAxleVendor
{
    annotation { "Name" : "WCP" }
    WCP
}

export enum LiveAxleLength
{
    annotation { "Name" : "1-1/4 in" }
    IN_1_25,
    annotation { "Name" : "3 in" }
    IN_3
}

export enum BumperFoamVendor
{
    annotation { "Name" : "ThriftyBot" }
    THRIFTYBOT,
    annotation { "Name" : "WCP" }
    WCP
}

/** The output shafts each vendor sells, by the feature's parameters in order. */
export const OUTPUT_SHAFTS = {
    OutputShaftVendor.WCP : {
        OutputShaftEnd.HEX : {
            OutputShaftLength.IN_4 : { "length" : 4 * inch, "turned" : 0.125 * inch, "name" : "4\" Long x 1/2\" Rounded Hex Shaft (1/2\" Snapring Groove)", "vendor" : "West Coast Products", "partNumber" : "WCP-1367", "url" : "https://wcproducts.com/products/wcp-1367" },
            OutputShaftLength.IN_6 : { "length" : 6 * inch, "turned" : 0.125 * inch, "name" : "6\" Long x 1/2\" Rounded Hex Shaft (1/2\" Snapring Groove)", "vendor" : "West Coast Products", "partNumber" : "WCP-1368", "url" : "https://wcproducts.com/products/wcp-1368" },
            OutputShaftLength.IN_8 : { "length" : 8 * inch, "turned" : 0.125 * inch, "name" : "8\" Long x 1/2\" Rounded Hex Shaft (1/2\" Snapring Groove)", "vendor" : "West Coast Products", "partNumber" : "WCP-1369", "url" : "https://wcproducts.com/products/wcp-1369" }
        },
        OutputShaftEnd.ROUND : {
            OutputShaftLength.IN_4 : { "length" : 4 * inch, "turned" : 0.4375 * inch, "name" : "4\" Long x 1/2\" Rounded Hex Shaft (1/2\" Round, 1/2\" Snapring Groove)", "vendor" : "West Coast Products", "partNumber" : "WCP-1504", "url" : "https://wcproducts.com/products/wcp-1504" },
            OutputShaftLength.IN_6 : { "length" : 6 * inch, "turned" : 0.4375 * inch, "name" : "6\" Long x 1/2\" Rounded Hex Shaft (1/2\" Round, 1/2\" Snapring Groove)", "vendor" : "West Coast Products", "partNumber" : "WCP-1505", "url" : "https://wcproducts.com/products/wcp-1505" },
            OutputShaftLength.IN_8 : { "length" : 8 * inch, "turned" : 0.4375 * inch, "name" : "8\" Long x 1/2\" Rounded Hex Shaft (1/2\" Round, 1/2\" Snapring Groove)", "vendor" : "West Coast Products", "partNumber" : "WCP-1506", "url" : "https://wcproducts.com/products/wcp-1506" }
        }
    }
};

/** The live axle inserts each vendor sells, by the feature's parameters in order. */
export const LIVE_AXLE_INSERTS = {
    LiveAxleVendor.WCP : {
        LiveAxleLength.IN_1_25 : { "length" : 1.4375 * inch, "name" : "1-1/4\" Long x 1/2\" Hex OD Live Axle Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-1397", "url" : "https://wcproducts.com/products/wcp-1397" },
        LiveAxleLength.IN_3 : { "length" : 3.0625 * inch, "tapped" : 0.75 * inch, "name" : "3\" Long x 1/2\" Hex OD Live Axle Insert", "vendor" : "West Coast Products", "partNumber" : "WCP-1396", "url" : "https://wcproducts.com/products/wcp-1396" }
    }
};

/** The bumper foam each vendor sells, by the feature's parameters in order. */
export const BUMPER_FOAM = {
    BumperFoamVendor.THRIFTYBOT : { "thickness" : 3 * inch, "height" : 4.5 * inch, "name" : "Thrifty Bumper Foam - 3lb Cross-Linked XPE (3\" x 4.5\")", "vendor" : "The Thrifty Bot", "partNumber" : "TTB-0326", "url" : "https://www.thethriftybot.com/products/thrifty-bumper-foam-qty-4" },
    BumperFoamVendor.WCP : { "thickness" : 2.5 * inch, "height" : 5 * inch, "name" : "Sharp Corner Crosslinked Polyethylene Bumper Foam (3lb, 2.5\" x 5\" x 36\")", "vendor" : "West Coast Products", "partNumber" : "WCP-2497", "url" : "https://wcproducts.com/products/wcp-2497" }
};
