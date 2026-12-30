FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from gearRackTables.ts by `fs gen` -- DO NOT EDIT */

export enum GearRackVendor
{
    annotation { "Name" : "WCP" }
    WCP
}

export enum GearRackPitch
{
    annotation { "Name" : "20 DP" }
    DP_20,
    annotation { "Name" : "10 DP" }
    DP_10
}

/** The gear racks each vendor sells, by the feature's parameters in order. */
export const GEAR_RACKS = {
    GearRackVendor.WCP : {
        GearRackPitch.DP_20 : { "teeth" : 226, "pressureAngle" : 14.5 * degree, "addendum" : 0.05 * inch, "dedendum" : 0.062 * inch, "url" : "https://wcproducts.com/products/20dp-gear-rack-35-5-l-10-32-clearance", "name" : "20DP Gear Rack (35.5\" L, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-0291" },
        GearRackPitch.DP_10 : { "teeth" : 113, "pressureAngle" : 20 * degree, "addendum" : 0.1 * inch, "dedendum" : 0.12 * inch, "url" : "https://wcproducts.com/products/wcp-0543", "name" : "10DP Gear Rack (35.5\" L, #10-32 Clearance)", "vendor" : "West Coast Products", "partNumber" : "WCP-0543" }
    }
};

/** How long every rack comes. */
export const FULL_RACK_LENGTH = 35.5 * inch;
