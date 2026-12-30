FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/* Generated from springTables.ts by `fs gen` -- DO NOT EDIT */

export enum SpringVendor
{
    annotation { "Name" : "WCP" }
    WCP,
    annotation { "Name" : "AndyMark" }
    ANDYMARK
}

export enum SpringWidth
{
    annotation { "Name" : "1/2 in" }
    IN_1_2,
    annotation { "Name" : "5/8 in" }
    IN_5_8,
    annotation { "Name" : "3/4 in" }
    IN_3_4,
    annotation { "Name" : "1 in" }
    IN_1,
    annotation { "Name" : "1-1/4 in" }
    IN_1_1_4
}

/** The constant force springs each vendor sells, by the feature's parameters in order. */
export const SPRINGS = {
    SpringVendor.WCP : {
        SpringWidth.IN_1_2 : { "width" : 0.5 * inch, "thickness" : 0.0095 * inch, "extension" : 48 * inch, "coilOutside" : 1.0196 * inch, "coilInside" : 0.67 * inch, "holeAt" : 0.375 * inch, "hole" : 0.196 * inch, "name" : "0.50\" Width, 4 lbs Constant Force Spring (48\" Extension)", "vendor" : "West Coast Products", "partNumber" : "WCP-0438", "url" : "https://wcproducts.com/products/wcp-0438" },
        SpringWidth.IN_3_4 : { "width" : 0.75 * inch, "thickness" : 0.0095 * inch, "extension" : 48 * inch, "coilOutside" : 1.0196 * inch, "coilInside" : 0.67 * inch, "holeAt" : 0.375 * inch, "hole" : 0.196 * inch, "name" : "0.75\" Width, 6 lbs Constant Force Spring (48\" Extension)", "vendor" : "West Coast Products", "partNumber" : "WCP-0439", "url" : "https://wcproducts.com/products/wcp-0439" },
        SpringWidth.IN_1 : { "width" : 1 * inch, "thickness" : 0.0095 * inch, "extension" : 48 * inch, "coilOutside" : 1.0196 * inch, "coilInside" : 0.67 * inch, "holeAt" : 0.375 * inch, "hole" : 0.196 * inch, "name" : "1\" Width, 8 lbs Constant Force Spring (48\" Extension)", "vendor" : "West Coast Products", "partNumber" : "WCP-0440", "url" : "https://wcproducts.com/products/wcp-0440" },
        SpringWidth.IN_1_1_4 : { "width" : 1.25 * inch, "thickness" : 0.0095 * inch, "extension" : 48 * inch, "coilOutside" : 1.0196 * inch, "coilInside" : 0.67 * inch, "holeAt" : 0.375 * inch, "hole" : 0.196 * inch, "name" : "1.25\" Width, 10 lbs Constant Force Spring (48\" Extension)", "vendor" : "West Coast Products", "partNumber" : "WCP-0441", "url" : "https://wcproducts.com/products/wcp-0441" }
    },
    SpringVendor.ANDYMARK : {
        SpringWidth.IN_1_2 : { "width" : 0.5 * inch, "thickness" : 0.008 * inch, "extension" : 30 * inch, "coilOutside" : 0.807 * inch, "coilInside" : 0.588 * inch, "holeAt" : 0.375 * inch, "hole" : 0.196 * inch, "name" : "0.5 in. Wide 30 in. Long Constant Force Spring", "vendor" : "AndyMark", "partNumber" : "am-4666", "url" : "https://andymark.com/products/0-5-in-wide-30-in-long-constant-force-spring" },
        SpringWidth.IN_5_8 : { "width" : 0.625 * inch, "thickness" : 0.008 * inch, "extension" : 30 * inch, "coilOutside" : 0.83 * inch, "coilInside" : 0.61 * inch, "holeAt" : 0.375 * inch, "hole" : 0.196 * inch, "name" : "0.625 in. Wide 30 in. Long Constant Force Spring", "vendor" : "AndyMark", "partNumber" : "am-4657", "url" : "https://andymark.com/products/0-625-in-wide-30-in-long-constant-force-spring" }
    }
};
