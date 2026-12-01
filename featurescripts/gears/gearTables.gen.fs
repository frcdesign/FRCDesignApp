FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/sketchData.fs", version : "");

/* Generated from gearTables.ts by `fs gen` -- DO NOT EDIT */

export enum GearVendor
{
    annotation { "Name" : "WCP" }
    WCP
}

export enum GearBore
{
    annotation { "Name" : "SplineXS" }
    SPLINE_XS,
    annotation { "Name" : "3/8 in hex" }
    HEX_3_8,
    annotation { "Name" : "1/2 in hex" }
    HEX_1_2,
    annotation { "Name" : "HXL" }
    HXL
}

export enum GearTeeth
{
    annotation { "Name" : "8T (10T CD)" }
    T8_CD10,
    annotation { "Name" : "8T (10T CD, 1/2 in Wide)" }
    T8_CD10_WIDE,
    annotation { "Name" : "9T (10T CD)" }
    T9_CD10,
    annotation { "Name" : "9T (10T CD, 1/2 in Wide)" }
    T9_CD10_WIDE,
    annotation { "Name" : "10T (12T CD)" }
    T10_CD12,
    annotation { "Name" : "10T (12T CD, 1/2 in Wide)" }
    T10_CD12_WIDE,
    annotation { "Name" : "11T (12T CD)" }
    T11_CD12,
    annotation { "Name" : "11T (12T CD, 1/2 in Wide)" }
    T11_CD12_WIDE,
    annotation { "Name" : "12T" }
    T12,
    annotation { "Name" : "12T (14T CD)" }
    T12_CD14,
    annotation { "Name" : "12T (1/2 in Wide)" }
    T12_WIDE,
    annotation { "Name" : "12T (14T CD, 1/2 in Wide)" }
    T12_CD14_WIDE,
    annotation { "Name" : "13T (14T CD)" }
    T13_CD14,
    annotation { "Name" : "13T (14T CD, 1/2 in Wide)" }
    T13_CD14_WIDE,
    annotation { "Name" : "14T" }
    T14,
    annotation { "Name" : "14T (16T CD)" }
    T14_CD16,
    annotation { "Name" : "14T (1/2 in Wide)" }
    T14_WIDE,
    annotation { "Name" : "14T (16T CD, 1/2 in Wide)" }
    T14_CD16_WIDE,
    annotation { "Name" : "14T (16T CD, Rounded Hex)" }
    T14_CD16_ROUNDED,
    annotation { "Name" : "15T (16T CD)" }
    T15_CD16,
    annotation { "Name" : "15T (16T CD, 1/2 in Wide)" }
    T15_CD16_WIDE,
    annotation { "Name" : "15T (16T CD, Rounded Hex)" }
    T15_CD16_ROUNDED,
    annotation { "Name" : "16T" }
    T16,
    annotation { "Name" : "16T (18T CD)" }
    T16_CD18,
    annotation { "Name" : "16T (1/2 in Wide)" }
    T16_WIDE,
    annotation { "Name" : "16T (Rounded Hex)" }
    T16_ROUNDED,
    annotation { "Name" : "18T" }
    T18,
    annotation { "Name" : "18T (1/2 in Wide)" }
    T18_WIDE,
    annotation { "Name" : "20T" }
    T20,
    annotation { "Name" : "20T (1/2 in Wide)" }
    T20_WIDE,
    annotation { "Name" : "22T" }
    T22,
    annotation { "Name" : "22T (1/2 in Wide)" }
    T22_WIDE,
    annotation { "Name" : "24T" }
    T24,
    annotation { "Name" : "24T (1/2 in Wide)" }
    T24_WIDE,
    annotation { "Name" : "26T" }
    T26,
    annotation { "Name" : "26T (Pocketed)" }
    T26_POCKETED,
    annotation { "Name" : "28T" }
    T28,
    annotation { "Name" : "28T (Pocketed)" }
    T28_POCKETED,
    annotation { "Name" : "30T" }
    T30,
    annotation { "Name" : "30T (Pocketed)" }
    T30_POCKETED,
    annotation { "Name" : "32T" }
    T32,
    annotation { "Name" : "32T (Pocketed)" }
    T32_POCKETED,
    annotation { "Name" : "34T" }
    T34,
    annotation { "Name" : "34T (Pocketed)" }
    T34_POCKETED,
    annotation { "Name" : "36T" }
    T36,
    annotation { "Name" : "36T (Pocketed)" }
    T36_POCKETED,
    annotation { "Name" : "38T" }
    T38,
    annotation { "Name" : "38T (Pocketed)" }
    T38_POCKETED,
    annotation { "Name" : "40T" }
    T40,
    annotation { "Name" : "40T (Pocketed)" }
    T40_POCKETED,
    annotation { "Name" : "42T" }
    T42,
    annotation { "Name" : "42T (Pocketed)" }
    T42_POCKETED,
    annotation { "Name" : "44T" }
    T44,
    annotation { "Name" : "44T (Pocketed)" }
    T44_POCKETED,
    annotation { "Name" : "46T" }
    T46,
    annotation { "Name" : "46T (Pocketed)" }
    T46_POCKETED,
    annotation { "Name" : "48T" }
    T48,
    annotation { "Name" : "48T (Pocketed)" }
    T48_POCKETED,
    annotation { "Name" : "50T" }
    T50,
    annotation { "Name" : "50T (Pocketed)" }
    T50_POCKETED,
    annotation { "Name" : "52T" }
    T52,
    annotation { "Name" : "52T (Pocketed)" }
    T52_POCKETED,
    annotation { "Name" : "52T (Pocketed, MotionX)" }
    T52_POCKETED_MOTION_X,
    annotation { "Name" : "54T" }
    T54,
    annotation { "Name" : "54T (Pocketed, MotionX)" }
    T54_POCKETED_MOTION_X,
    annotation { "Name" : "56T" }
    T56,
    annotation { "Name" : "56T (Pocketed, MotionX)" }
    T56_POCKETED_MOTION_X,
    annotation { "Name" : "58T" }
    T58,
    annotation { "Name" : "58T (Pocketed)" }
    T58_POCKETED,
    annotation { "Name" : "58T (Pocketed, MotionX)" }
    T58_POCKETED_MOTION_X,
    annotation { "Name" : "60T" }
    T60,
    annotation { "Name" : "60T (Pocketed, MotionX)" }
    T60_POCKETED_MOTION_X,
    annotation { "Name" : "62T" }
    T62,
    annotation { "Name" : "62T (Pocketed, MotionX)" }
    T62_POCKETED_MOTION_X,
    annotation { "Name" : "64T" }
    T64,
    annotation { "Name" : "64T (Pocketed, MotionX)" }
    T64_POCKETED_MOTION_X,
    annotation { "Name" : "66T" }
    T66,
    annotation { "Name" : "66T (Pocketed, MotionX)" }
    T66_POCKETED_MOTION_X,
    annotation { "Name" : "68T" }
    T68,
    annotation { "Name" : "68T (Pocketed, MotionX)" }
    T68_POCKETED_MOTION_X,
    annotation { "Name" : "70T" }
    T70,
    annotation { "Name" : "70T (Pocketed, MotionX)" }
    T70_POCKETED_MOTION_X,
    annotation { "Name" : "72T" }
    T72,
    annotation { "Name" : "72T (Pocketed, MotionX)" }
    T72_POCKETED_MOTION_X,
    annotation { "Name" : "74T" }
    T74,
    annotation { "Name" : "74T (Pocketed, MotionX)" }
    T74_POCKETED_MOTION_X,
    annotation { "Name" : "76T" }
    T76,
    annotation { "Name" : "76T (Pocketed, MotionX)" }
    T76_POCKETED_MOTION_X,
    annotation { "Name" : "78T" }
    T78,
    annotation { "Name" : "78T (Pocketed, MotionX)" }
    T78_POCKETED_MOTION_X,
    annotation { "Name" : "80T" }
    T80,
    annotation { "Name" : "80T (Pocketed, MotionX)" }
    T80_POCKETED_MOTION_X,
    annotation { "Name" : "82T" }
    T82,
    annotation { "Name" : "82T (Pocketed, MotionX)" }
    T82_POCKETED_MOTION_X,
    annotation { "Name" : "84T" }
    T84,
    annotation { "Name" : "84T (Pocketed, MotionX)" }
    T84_POCKETED_MOTION_X
}

export enum GearMaterial
{
    annotation { "Name" : "Aluminum" }
    ALUMINUM,
    annotation { "Name" : "Steel" }
    STEEL
}

export const MOTION_X_HOLES = {
        "WCP-1143" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9198, -0.0831) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9198, 0.0831) * inch, "mid" : vector(-0.8525, 0) * inch, "end" : vector(-0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9796, 0.0959) * inch, "end" : vector(-0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.9898, 0.0975) * inch, "end" : vector(-0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9796, -0.0959) * inch, "mid" : vector(-0.9898, -0.0975) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5319, 0.755) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3879, 0.8382) * inch, "mid" : vector(-0.4262, 0.7383) * inch, "end" : vector(-0.5319, 0.755) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.4068, 0.8963) * inch, "end" : vector(-0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.964) * inch, "mid" : vector(-0.4424, 0.9453) * inch, "end" : vector(-0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5728, 0.8004) * inch, "mid" : vector(-0.5895, 0.9059) * inch, "end" : vector(-0.5, 0.964) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.3879, 0.8382) * inch, "end" : vector(0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5319, 0.755) * inch, "mid" : vector(0.4263, 0.7383) * inch, "end" : vector(0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5728, 0.8004) * inch, "end" : vector(0.5319, 0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.964) * inch, "mid" : vector(0.5895, 0.9059) * inch, "end" : vector(0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4068, 0.8963) * inch, "mid" : vector(0.4424, 0.9453) * inch, "end" : vector(0.5, 0.964) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9198, 0.0831) * inch, "end" : vector(0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9198, -0.0831) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9796, -0.0959) * inch, "end" : vector(0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.9898, -0.0975) * inch, "end" : vector(0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9796, 0.0959) * inch, "mid" : vector(0.9898, 0.0975) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5319, -0.755) * inch, "end" : vector(0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4687, -0.7269) * inch, "mid" : vector(0.5033, -0.7342) * inch, "end" : vector(0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.3879, -0.8382) * inch, "mid" : vector(0.4, -0.7619) * inch, "end" : vector(0.4687, -0.7269) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.4068, -0.8963) * inch, "end" : vector(0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5728, -0.8004) * inch, "mid" : vector(0.549, -0.9509) * inch, "end" : vector(0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.3879, -0.8382) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4688, -0.7269) * inch, "mid" : vector(-0.4, -0.7619) * inch, "end" : vector(-0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5319, -0.755) * inch, "mid" : vector(-0.5033, -0.7342) * inch, "end" : vector(-0.4688, -0.7269) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5728, -0.8004) * inch, "end" : vector(-0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4068, -0.8963) * inch, "mid" : vector(-0.549, -0.9509) * inch, "end" : vector(-0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
            ] as SketchDataArray,
        "WCP-1144" : [
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0831, 0.9198) * inch, "end" : vector(-0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0831, 0.9198) * inch, "mid" : vector(0, 0.8525) * inch, "end" : vector(-0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0959, 0.9796) * inch, "end" : vector(0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0.0975, 0.9898) * inch, "end" : vector(0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0959, 0.9796) * inch, "mid" : vector(-0.0975, 0.9898) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.755, 0.5319) * inch, "end" : vector(0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8382, 0.3879) * inch, "mid" : vector(0.7383, 0.4262) * inch, "end" : vector(0.755, 0.5319) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8963, 0.4068) * inch, "end" : vector(0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, 0.5) * inch, "mid" : vector(0.9453, 0.4424) * inch, "end" : vector(0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8004, 0.5728) * inch, "mid" : vector(0.9059, 0.5895) * inch, "end" : vector(0.964, 0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, -0.3879) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, -0.5319) * inch, "mid" : vector(0.7383, -0.4263) * inch, "end" : vector(0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, -0.5728) * inch, "end" : vector(0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, -0.5) * inch, "mid" : vector(0.9059, -0.5895) * inch, "end" : vector(0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8963, -0.4068) * inch, "mid" : vector(0.9453, -0.4424) * inch, "end" : vector(0.964, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, -0.9198) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, -0.9198) * inch, "mid" : vector(0, -0.8525) * inch, "end" : vector(0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, -0.9796) * inch, "end" : vector(-0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(-0.0975, -0.9898) * inch, "end" : vector(-0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0959, -0.9796) * inch, "mid" : vector(0.0975, -0.9898) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, -0.5319) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7269, -0.4687) * inch, "mid" : vector(-0.7342, -0.5033) * inch, "end" : vector(-0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, -0.3879) * inch, "mid" : vector(-0.7619, -0.4) * inch, "end" : vector(-0.7269, -0.4687) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, -0.4068) * inch, "end" : vector(-0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8004, -0.5728) * inch, "mid" : vector(-0.9509, -0.549) * inch, "end" : vector(-0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8382, 0.3879) * inch, "end" : vector(-0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7269, 0.4688) * inch, "mid" : vector(-0.7619, 0.4) * inch, "end" : vector(-0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.755, 0.5319) * inch, "mid" : vector(-0.7342, 0.5033) * inch, "end" : vector(-0.7269, 0.4688) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8004, 0.5728) * inch, "end" : vector(-0.755, 0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8963, 0.4068) * inch, "mid" : vector(-0.9509, 0.549) * inch, "end" : vector(-0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1145" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.402) * inch, "mid" : vector(1.098, -0.5) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.402) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.598) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9198, -0.0831) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9198, 0.0831) * inch, "mid" : vector(-0.8525, 0) * inch, "end" : vector(-0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9796, 0.0959) * inch, "end" : vector(-0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.9898, 0.0975) * inch, "end" : vector(-0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9796, -0.0959) * inch, "mid" : vector(-0.9898, -0.0975) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5319, 0.755) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3879, 0.8382) * inch, "mid" : vector(-0.4262, 0.7383) * inch, "end" : vector(-0.5319, 0.755) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.4068, 0.8963) * inch, "end" : vector(-0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.964) * inch, "mid" : vector(-0.4424, 0.9453) * inch, "end" : vector(-0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5728, 0.8004) * inch, "mid" : vector(-0.5895, 0.9059) * inch, "end" : vector(-0.5, 0.964) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.3879, 0.8382) * inch, "end" : vector(0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5319, 0.755) * inch, "mid" : vector(0.4263, 0.7383) * inch, "end" : vector(0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5728, 0.8004) * inch, "end" : vector(0.5319, 0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.964) * inch, "mid" : vector(0.5895, 0.9059) * inch, "end" : vector(0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4068, 0.8963) * inch, "mid" : vector(0.4424, 0.9453) * inch, "end" : vector(0.5, 0.964) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9198, 0.0831) * inch, "end" : vector(0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9198, -0.0831) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9796, -0.0959) * inch, "end" : vector(0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.9898, -0.0975) * inch, "end" : vector(0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9796, 0.0959) * inch, "mid" : vector(0.9898, 0.0975) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5319, -0.755) * inch, "end" : vector(0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4687, -0.7269) * inch, "mid" : vector(0.5033, -0.7342) * inch, "end" : vector(0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.3879, -0.8382) * inch, "mid" : vector(0.4, -0.7619) * inch, "end" : vector(0.4687, -0.7269) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.4068, -0.8963) * inch, "end" : vector(0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5728, -0.8004) * inch, "mid" : vector(0.549, -0.9509) * inch, "end" : vector(0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.3879, -0.8382) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4688, -0.7269) * inch, "mid" : vector(-0.4, -0.7619) * inch, "end" : vector(-0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5319, -0.755) * inch, "mid" : vector(-0.5033, -0.7342) * inch, "end" : vector(-0.4688, -0.7269) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5728, -0.8004) * inch, "end" : vector(-0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4068, -0.8963) * inch, "mid" : vector(-0.549, -0.9509) * inch, "end" : vector(-0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.598) * inch, "mid" : vector(1.098, 0.5) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.598) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.402) * inch, "end" : vector(0.866, 0.402) * inch },
            ] as SketchDataArray,
        "WCP-1146" : [
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -1) * inch, "mid" : vector(-0.5, -1.098) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -0.866) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -1) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 0.866) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 1) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 0.866) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 1) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0831, 0.9198) * inch, "end" : vector(-0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0831, 0.9198) * inch, "mid" : vector(0, 0.8525) * inch, "end" : vector(-0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0959, 0.9796) * inch, "end" : vector(0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0.0975, 0.9898) * inch, "end" : vector(0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0959, 0.9796) * inch, "mid" : vector(-0.0975, 0.9898) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.755, 0.5319) * inch, "end" : vector(0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8382, 0.3879) * inch, "mid" : vector(0.7383, 0.4262) * inch, "end" : vector(0.755, 0.5319) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8963, 0.4068) * inch, "end" : vector(0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, 0.5) * inch, "mid" : vector(0.9453, 0.4424) * inch, "end" : vector(0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8004, 0.5728) * inch, "mid" : vector(0.9059, 0.5895) * inch, "end" : vector(0.964, 0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, -0.3879) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, -0.5319) * inch, "mid" : vector(0.7383, -0.4263) * inch, "end" : vector(0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, -0.5728) * inch, "end" : vector(0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, -0.5) * inch, "mid" : vector(0.9059, -0.5895) * inch, "end" : vector(0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8963, -0.4068) * inch, "mid" : vector(0.9453, -0.4424) * inch, "end" : vector(0.964, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, -0.9198) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, -0.9198) * inch, "mid" : vector(0, -0.8525) * inch, "end" : vector(0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, -0.9796) * inch, "end" : vector(-0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(-0.0975, -0.9898) * inch, "end" : vector(-0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0959, -0.9796) * inch, "mid" : vector(0.0975, -0.9898) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, -0.5319) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7269, -0.4687) * inch, "mid" : vector(-0.7342, -0.5033) * inch, "end" : vector(-0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, -0.3879) * inch, "mid" : vector(-0.7619, -0.4) * inch, "end" : vector(-0.7269, -0.4687) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, -0.4068) * inch, "end" : vector(-0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8004, -0.5728) * inch, "mid" : vector(-0.9509, -0.549) * inch, "end" : vector(-0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8382, 0.3879) * inch, "end" : vector(-0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7269, 0.4688) * inch, "mid" : vector(-0.7619, 0.4) * inch, "end" : vector(-0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.755, 0.5319) * inch, "mid" : vector(-0.7342, 0.5033) * inch, "end" : vector(-0.7269, 0.4688) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8004, 0.5728) * inch, "end" : vector(-0.755, 0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8963, 0.4068) * inch, "mid" : vector(-0.9509, 0.549) * inch, "end" : vector(-0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -1) * inch, "mid" : vector(0.5, -1.098) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -0.866) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -1) * inch, "end" : vector(0.402, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1147" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.598) * inch, "mid" : vector(1.098, 0.5) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.598) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.402) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.3879, -0.8382) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4688, -0.7269) * inch, "mid" : vector(-0.4, -0.7619) * inch, "end" : vector(-0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5319, -0.755) * inch, "mid" : vector(-0.5033, -0.7342) * inch, "end" : vector(-0.4688, -0.7269) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5728, -0.8004) * inch, "end" : vector(-0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4068, -0.8963) * inch, "mid" : vector(-0.549, -0.9509) * inch, "end" : vector(-0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5319, -0.755) * inch, "end" : vector(0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4687, -0.7269) * inch, "mid" : vector(0.5033, -0.7342) * inch, "end" : vector(0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.3879, -0.8382) * inch, "mid" : vector(0.4, -0.7619) * inch, "end" : vector(0.4687, -0.7269) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.4068, -0.8963) * inch, "end" : vector(0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5728, -0.8004) * inch, "mid" : vector(0.549, -0.9509) * inch, "end" : vector(0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9198, 0.0831) * inch, "end" : vector(0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9198, -0.0831) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9796, -0.0959) * inch, "end" : vector(0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.9898, -0.0975) * inch, "end" : vector(0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9796, 0.0959) * inch, "mid" : vector(0.9898, 0.0975) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.3879, 0.8382) * inch, "end" : vector(0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5319, 0.755) * inch, "mid" : vector(0.4263, 0.7383) * inch, "end" : vector(0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5728, 0.8004) * inch, "end" : vector(0.5319, 0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.964) * inch, "mid" : vector(0.5895, 0.9059) * inch, "end" : vector(0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4068, 0.8963) * inch, "mid" : vector(0.4424, 0.9453) * inch, "end" : vector(0.5, 0.964) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5319, 0.755) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3879, 0.8382) * inch, "mid" : vector(-0.4262, 0.7383) * inch, "end" : vector(-0.5319, 0.755) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.4068, 0.8963) * inch, "end" : vector(-0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.964) * inch, "mid" : vector(-0.4424, 0.9453) * inch, "end" : vector(-0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5728, 0.8004) * inch, "mid" : vector(-0.5895, 0.9059) * inch, "end" : vector(-0.5, 0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9198, -0.0831) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9198, 0.0831) * inch, "mid" : vector(-0.8525, 0) * inch, "end" : vector(-0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9796, 0.0959) * inch, "end" : vector(-0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.9898, 0.0975) * inch, "end" : vector(-0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9796, -0.0959) * inch, "mid" : vector(-0.9898, -0.0975) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.402) * inch, "mid" : vector(1.098, -0.5) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.402) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.598) * inch, "end" : vector(0.866, -0.598) * inch },
            ] as SketchDataArray,
        "WCP-1148" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -1) * inch, "mid" : vector(0.5, -1.098) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -0.866) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -1) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8382, 0.3879) * inch, "end" : vector(-0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7269, 0.4688) * inch, "mid" : vector(-0.7619, 0.4) * inch, "end" : vector(-0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.755, 0.5319) * inch, "mid" : vector(-0.7342, 0.5033) * inch, "end" : vector(-0.7269, 0.4688) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8004, 0.5728) * inch, "end" : vector(-0.755, 0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8963, 0.4068) * inch, "mid" : vector(-0.9509, 0.549) * inch, "end" : vector(-0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, -0.5319) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7269, -0.4687) * inch, "mid" : vector(-0.7342, -0.5033) * inch, "end" : vector(-0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, -0.3879) * inch, "mid" : vector(-0.7619, -0.4) * inch, "end" : vector(-0.7269, -0.4687) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, -0.4068) * inch, "end" : vector(-0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8004, -0.5728) * inch, "mid" : vector(-0.9509, -0.549) * inch, "end" : vector(-0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, -0.9198) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, -0.9198) * inch, "mid" : vector(0, -0.8525) * inch, "end" : vector(0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, -0.9796) * inch, "end" : vector(-0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(-0.0975, -0.9898) * inch, "end" : vector(-0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0959, -0.9796) * inch, "mid" : vector(0.0975, -0.9898) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, -0.3879) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, -0.5319) * inch, "mid" : vector(0.7383, -0.4263) * inch, "end" : vector(0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, -0.5728) * inch, "end" : vector(0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, -0.5) * inch, "mid" : vector(0.9059, -0.5895) * inch, "end" : vector(0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8963, -0.4068) * inch, "mid" : vector(0.9453, -0.4424) * inch, "end" : vector(0.964, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.755, 0.5319) * inch, "end" : vector(0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8382, 0.3879) * inch, "mid" : vector(0.7383, 0.4262) * inch, "end" : vector(0.755, 0.5319) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8963, 0.4068) * inch, "end" : vector(0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, 0.5) * inch, "mid" : vector(0.9453, 0.4424) * inch, "end" : vector(0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8004, 0.5728) * inch, "mid" : vector(0.9059, 0.5895) * inch, "end" : vector(0.964, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0831, 0.9198) * inch, "end" : vector(-0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0831, 0.9198) * inch, "mid" : vector(0, 0.8525) * inch, "end" : vector(-0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0959, 0.9796) * inch, "end" : vector(0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0.0975, 0.9898) * inch, "end" : vector(0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0959, 0.9796) * inch, "mid" : vector(-0.0975, 0.9898) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 0.866) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 1) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 0.866) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 1) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -1) * inch, "mid" : vector(-0.5, -1.098) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -0.866) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -1) * inch, "end" : vector(-0.598, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1430" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, 0.5319) * inch, "end" : vector(-0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8004, 0.5728) * inch, "mid" : vector(-0.8309, 0.5915) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.9628, 0.5153) * inch, "end" : vector(-0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, 0.4068) * inch, "end" : vector(-0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, 0.3879) * inch, "mid" : vector(-0.7383, 0.4262) * inch, "end" : vector(-0.755, 0.5319) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, 0.3879) * inch, "end" : vector(0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8963, 0.4068) * inch, "mid" : vector(0.9628, 0.5153) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.8309, 0.5915) * inch, "end" : vector(0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, 0.5728) * inch, "end" : vector(0.755, 0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, 0.5319) * inch, "mid" : vector(0.7383, 0.4263) * inch, "end" : vector(0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 0.866) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 1) * inch, "mid" : vector(0.5693, 1.0693) * inch, "end" : vector(0.5, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 1.098) * inch, "mid" : vector(0.4307, 1.0693) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 1) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 0.866) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 1) * inch, "mid" : vector(-0.4307, 1.0693) * inch, "end" : vector(-0.5, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 1.098) * inch, "mid" : vector(-0.5693, 1.0693) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 1) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, 0.9198) * inch, "end" : vector(0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0959, 0.9796) * inch, "mid" : vector(0.0762, 1.0617) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(-0.0762, 1.0617) * inch, "end" : vector(-0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, 0.9796) * inch, "end" : vector(-0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, 0.9198) * inch, "mid" : vector(0, 0.8525) * inch, "end" : vector(0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, -0.4068) * inch, "end" : vector(-0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8963, -0.4068) * inch, "mid" : vector(-0.9509, -0.549) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, -0.5319) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8119, -0.3838) * inch, "mid" : vector(-0.7325, -0.4383) * inch, "end" : vector(-0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, -0.3879) * inch, "mid" : vector(-0.8252, -0.3848) * inch, "end" : vector(-0.8119, -0.3838) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -1) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -1) * inch, "mid" : vector(0.5, -1.098) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -0.866) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5693, -0.7967) * inch, "end" : vector(0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.768) * inch, "mid" : vector(0.4307, -0.7967) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, -0.5728) * inch, "end" : vector(0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8004, -0.5728) * inch, "mid" : vector(0.9509, -0.549) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, -0.3879) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8119, -0.3838) * inch, "mid" : vector(0.8252, -0.3848) * inch, "end" : vector(0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, -0.5319) * inch, "mid" : vector(0.7325, -0.4383) * inch, "end" : vector(0.8119, -0.3838) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, -0.9796) * inch, "end" : vector(-0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0959, -0.9796) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, -0.9198) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.8525) * inch, "mid" : vector(0.0535, -0.8714) * inch, "end" : vector(0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, -0.9198) * inch, "mid" : vector(-0.0535, -0.8714) * inch, "end" : vector(0, -0.8525) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -1) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -1) * inch, "mid" : vector(-0.5, -1.098) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -0.866) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.4307, -0.7967) * inch, "end" : vector(-0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -0.768) * inch, "mid" : vector(-0.5693, -0.7967) * inch, "end" : vector(-0.598, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1431" : [
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9796, 0.0959) * inch, "end" : vector(-0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9796, 0.0959) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9198, -0.0831) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8525, 0) * inch, "mid" : vector(-0.8714, -0.0535) * inch, "end" : vector(-0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9198, 0.0831) * inch, "mid" : vector(-0.8714, 0.0535) * inch, "end" : vector(-0.8525, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5728, -0.8004) * inch, "end" : vector(-0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5728, -0.8004) * inch, "mid" : vector(-0.549, -0.9509) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.3879, -0.8382) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3838, -0.8119) * inch, "mid" : vector(-0.3848, -0.8252) * inch, "end" : vector(-0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5319, -0.755) * inch, "mid" : vector(-0.4383, -0.7325) * inch, "end" : vector(-0.3838, -0.8119) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.4068, 0.8963) * inch, "end" : vector(-0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4068, 0.8963) * inch, "mid" : vector(-0.549, 0.9509) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5319, 0.755) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3837, 0.8119) * inch, "mid" : vector(-0.4383, 0.7325) * inch, "end" : vector(-0.5319, 0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3879, 0.8382) * inch, "mid" : vector(-0.3848, 0.8252) * inch, "end" : vector(-0.3837, 0.8119) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9198, -0.0831) * inch, "end" : vector(0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9796, -0.0959) * inch, "mid" : vector(1.0617, -0.0762) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1.0617, 0.0762) * inch, "end" : vector(0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9796, 0.0959) * inch, "end" : vector(0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9198, 0.0831) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.402) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.402) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.598) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.598) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.598) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.402) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.3879, -0.8382) * inch, "end" : vector(0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4068, -0.8963) * inch, "mid" : vector(0.5153, -0.9628) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5915, -0.8309) * inch, "end" : vector(0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5728, -0.8004) * inch, "end" : vector(0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5319, -0.755) * inch, "mid" : vector(0.4263, -0.7383) * inch, "end" : vector(0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5319, 0.755) * inch, "end" : vector(0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5728, 0.8004) * inch, "mid" : vector(0.5915, 0.8309) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5153, 0.9628) * inch, "end" : vector(0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.4068, 0.8963) * inch, "end" : vector(0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.3879, 0.8382) * inch, "mid" : vector(0.4262, 0.7383) * inch, "end" : vector(0.5319, 0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.098, -1) * inch },
            ] as SketchDataArray,
        "WCP-1432" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, 0.5319) * inch, "end" : vector(-0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8004, 0.5728) * inch, "mid" : vector(-0.8309, 0.5915) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.9628, 0.5153) * inch, "end" : vector(-0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, 0.4068) * inch, "end" : vector(-0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, 0.3879) * inch, "mid" : vector(-0.7383, 0.4262) * inch, "end" : vector(-0.755, 0.5319) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, 0.3879) * inch, "end" : vector(0.8963, 0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8963, 0.4068) * inch, "mid" : vector(0.9628, 0.5153) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.8309, 0.5915) * inch, "end" : vector(0.8004, 0.5728) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, 0.5728) * inch, "end" : vector(0.755, 0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, 0.5319) * inch, "mid" : vector(0.7383, 0.4263) * inch, "end" : vector(0.8382, 0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 0.866) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 1) * inch, "mid" : vector(0.5693, 1.0693) * inch, "end" : vector(0.5, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 1.098) * inch, "mid" : vector(0.4307, 1.0693) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 1) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 0.866) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 1) * inch, "mid" : vector(-0.4307, 1.0693) * inch, "end" : vector(-0.5, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 1.098) * inch, "mid" : vector(-0.5693, 1.0693) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 1) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, 0.9198) * inch, "end" : vector(0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.0959, 0.9796) * inch, "mid" : vector(0.0762, 1.0617) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(-0.0762, 1.0617) * inch, "end" : vector(-0.0959, 0.9796) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, 0.9796) * inch, "end" : vector(-0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, 0.9198) * inch, "mid" : vector(0, 0.8525) * inch, "end" : vector(0.0831, 0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.7855) * inch, "mid" : vector(1.0895, 0.6875) * inch, "end" : vector(1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.5895) * inch, "mid" : vector(1.2855, 0.6875) * inch, "end" : vector(1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.7855) * inch, "mid" : vector(-1.2855, 0.6875) * inch, "end" : vector(-1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.5895) * inch, "mid" : vector(-1.0895, 0.6875) * inch, "end" : vector(-1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.8963, -0.4068) * inch, "end" : vector(-0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8963, -0.4068) * inch, "mid" : vector(-0.9509, -0.549) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.755, -0.5319) * inch, "end" : vector(-0.8004, -0.5728) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8119, -0.3838) * inch, "mid" : vector(-0.7325, -0.4383) * inch, "end" : vector(-0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8382, -0.3879) * inch, "mid" : vector(-0.8252, -0.3848) * inch, "end" : vector(-0.8119, -0.3838) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -1) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -1) * inch, "mid" : vector(0.5, -1.098) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -0.866) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5693, -0.7967) * inch, "end" : vector(0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.768) * inch, "mid" : vector(0.4307, -0.7967) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8004, -0.5728) * inch, "end" : vector(0.755, -0.5319) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8004, -0.5728) * inch, "mid" : vector(0.9509, -0.549) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.8382, -0.3879) * inch, "end" : vector(0.8963, -0.4068) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.8119, -0.3838) * inch, "mid" : vector(0.8252, -0.3848) * inch, "end" : vector(0.8382, -0.3879) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.755, -0.5319) * inch, "mid" : vector(0.7325, -0.4383) * inch, "end" : vector(0.8119, -0.3838) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.5895) * inch, "mid" : vector(-1.0895, -0.6875) * inch, "end" : vector(-1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.7855) * inch, "mid" : vector(-1.2855, -0.6875) * inch, "end" : vector(-1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.5895) * inch, "mid" : vector(1.2855, -0.6875) * inch, "end" : vector(1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.7855) * inch, "mid" : vector(1.0895, -0.6875) * inch, "end" : vector(1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.0959, -0.9796) * inch, "end" : vector(-0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0959, -0.9796) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.0831, -0.9198) * inch, "end" : vector(0.0959, -0.9796) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.8525) * inch, "mid" : vector(0.0535, -0.8714) * inch, "end" : vector(0.0831, -0.9198) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.0831, -0.9198) * inch, "mid" : vector(-0.0535, -0.8714) * inch, "end" : vector(0, -0.8525) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -1) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -1) * inch, "mid" : vector(-0.5, -1.098) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -0.866) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.4307, -0.7967) * inch, "end" : vector(-0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -0.768) * inch, "mid" : vector(-0.5693, -0.7967) * inch, "end" : vector(-0.598, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1433" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5319, 0.755) * inch, "end" : vector(0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5728, 0.8004) * inch, "mid" : vector(0.5915, 0.8309) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5153, 0.9628) * inch, "end" : vector(0.4068, 0.8963) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.4068, 0.8963) * inch, "end" : vector(0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.3879, 0.8382) * inch, "mid" : vector(0.4262, 0.7383) * inch, "end" : vector(0.5319, 0.755) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.3879, -0.8382) * inch, "end" : vector(0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.4068, -0.8963) * inch, "mid" : vector(0.5153, -0.9628) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5915, -0.8309) * inch, "end" : vector(0.5728, -0.8004) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.5728, -0.8004) * inch, "end" : vector(0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5319, -0.755) * inch, "mid" : vector(0.4263, -0.7383) * inch, "end" : vector(0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.598) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.598) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.402) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.402) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.402) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.598) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9198, -0.0831) * inch, "end" : vector(0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9796, -0.0959) * inch, "mid" : vector(1.0617, -0.0762) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1.0617, 0.0762) * inch, "end" : vector(0.9796, 0.0959) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.9796, 0.0959) * inch, "end" : vector(0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.9198, 0.0831) * inch, "mid" : vector(0.8525, 0) * inch, "end" : vector(0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.7855, -1.1875) * inch, "mid" : vector(0.6875, -1.0895) * inch, "end" : vector(0.5895, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5895, -1.1875) * inch, "mid" : vector(0.6875, -1.2855) * inch, "end" : vector(0.7855, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.7855, 1.1875) * inch, "mid" : vector(0.6875, 1.2855) * inch, "end" : vector(0.5895, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5895, 1.1875) * inch, "mid" : vector(0.6875, 1.0895) * inch, "end" : vector(0.7855, 1.1875) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.4068, 0.8963) * inch, "end" : vector(-0.3879, 0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.4068, 0.8963) * inch, "mid" : vector(-0.549, 0.9509) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5319, 0.755) * inch, "end" : vector(-0.5728, 0.8004) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3837, 0.8119) * inch, "mid" : vector(-0.4383, 0.7325) * inch, "end" : vector(-0.5319, 0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3879, 0.8382) * inch, "mid" : vector(-0.3848, 0.8252) * inch, "end" : vector(-0.3837, 0.8119) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.5728, -0.8004) * inch, "end" : vector(-0.5319, -0.755) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5728, -0.8004) * inch, "mid" : vector(-0.549, -0.9509) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.3879, -0.8382) * inch, "end" : vector(-0.4068, -0.8963) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.3838, -0.8119) * inch, "mid" : vector(-0.3848, -0.8252) * inch, "end" : vector(-0.3879, -0.8382) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5319, -0.755) * inch, "mid" : vector(-0.4383, -0.7325) * inch, "end" : vector(-0.3838, -0.8119) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5895, 1.1875) * inch, "mid" : vector(-0.6875, 1.0895) * inch, "end" : vector(-0.7855, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7855, 1.1875) * inch, "mid" : vector(-0.6875, 1.2855) * inch, "end" : vector(-0.5895, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5895, -1.1875) * inch, "mid" : vector(-0.6875, -1.2855) * inch, "end" : vector(-0.7855, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7855, -1.1875) * inch, "mid" : vector(-0.6875, -1.0895) * inch, "end" : vector(-0.5895, -1.1875) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9796, 0.0959) * inch, "end" : vector(-0.9198, 0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9796, 0.0959) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.9198, -0.0831) * inch, "end" : vector(-0.9796, -0.0959) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.8525, 0) * inch, "mid" : vector(-0.8714, -0.0535) * inch, "end" : vector(-0.9198, -0.0831) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.9198, 0.0831) * inch, "mid" : vector(-0.8714, 0.0535) * inch, "end" : vector(-0.8525, 0) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.866, 0.598) * inch },
            ] as SketchDataArray,
        "WCP-1946" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, 0.5) * inch, "mid" : vector(0.866, 0.402) * inch, "end" : vector(0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.768, 0.5) * inch, "mid" : vector(0.866, 0.598) * inch, "end" : vector(0.964, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, -0.5) * inch, "mid" : vector(0.866, -0.598) * inch, "end" : vector(0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.768, -0.5) * inch, "mid" : vector(0.866, -0.402) * inch, "end" : vector(0.964, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.866, -0.598) * inch, "end" : vector(-0.964, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.964, -0.5) * inch, "mid" : vector(-0.866, -0.402) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.866, 0.402) * inch, "end" : vector(-0.964, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.964, 0.5) * inch, "mid" : vector(-0.866, 0.598) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.598, 0.866) * inch },
            ] as SketchDataArray,
        "WCP-1947" : [
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.598, 0.866) * inch, "end" : vector(-0.5, 0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.964) * inch, "mid" : vector(-0.402, 0.866) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -0.964) * inch, "mid" : vector(-0.598, -0.866) * inch, "end" : vector(-0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -0.768) * inch, "mid" : vector(-0.402, -0.866) * inch, "end" : vector(-0.5, -0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.964) * inch, "mid" : vector(0.402, -0.866) * inch, "end" : vector(0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.768) * inch, "mid" : vector(0.598, -0.866) * inch, "end" : vector(0.5, -0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.402, 0.866) * inch, "end" : vector(0.5, 0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.964) * inch, "mid" : vector(0.598, 0.866) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
            ] as SketchDataArray,
        "WCP-1948" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.598) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.402) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.598) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.402) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.598) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.402) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
            ] as SketchDataArray,
        "WCP-1949" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -0.866) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -1) * inch, "mid" : vector(-0.5693, -1.0693) * inch, "end" : vector(-0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -1.098) * inch, "mid" : vector(-0.4307, -1.0693) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -1) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -0.866) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -1) * inch, "mid" : vector(0.4307, -1.0693) * inch, "end" : vector(0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -1.098) * inch, "mid" : vector(0.5693, -1.0693) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -1) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 1) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 0.866) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5693, 0.7967) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.4307, 0.7967) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 1) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 0.866) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.4307, 0.7967) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.5693, 0.7967) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
            ] as SketchDataArray,
        "WCP-1950" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.598) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.598) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.402) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.402) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.402) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.598) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.598, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1953" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -0.866) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -1) * inch, "mid" : vector(-0.5693, -1.0693) * inch, "end" : vector(-0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -1.098) * inch, "mid" : vector(-0.4307, -1.0693) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -1) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -0.866) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -1) * inch, "mid" : vector(0.4307, -1.0693) * inch, "end" : vector(0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -1.098) * inch, "mid" : vector(0.5693, -1.0693) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -1) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.7855) * inch, "mid" : vector(1.2855, -0.6875) * inch, "end" : vector(1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.5895) * inch, "mid" : vector(1.0895, -0.6875) * inch, "end" : vector(1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.5895) * inch, "mid" : vector(-1.2855, 0.6875) * inch, "end" : vector(-1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.7855) * inch, "mid" : vector(-1.0895, 0.6875) * inch, "end" : vector(-1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.5895) * inch, "mid" : vector(1.0895, 0.6875) * inch, "end" : vector(1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.7855) * inch, "mid" : vector(1.2855, 0.6875) * inch, "end" : vector(1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 1) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 0.866) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5693, 0.7967) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.4307, 0.7967) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 1) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 0.866) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.4307, 0.7967) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.5693, 0.7967) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.7855) * inch, "mid" : vector(-1.0895, -0.6875) * inch, "end" : vector(-1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.5895) * inch, "mid" : vector(-1.2855, -0.6875) * inch, "end" : vector(-1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
            ] as SketchDataArray,
        "WCP-1954" : [
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.598) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.598) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.402) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.402) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.402) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.598) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.7855, 1.1875) * inch, "mid" : vector(0.6875, 1.2855) * inch, "end" : vector(0.5895, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5895, 1.1875) * inch, "mid" : vector(0.6875, 1.0895) * inch, "end" : vector(0.7855, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5895, -1.1875) * inch, "mid" : vector(-0.6875, -1.2855) * inch, "end" : vector(-0.7855, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7855, -1.1875) * inch, "mid" : vector(-0.6875, -1.0895) * inch, "end" : vector(-0.5895, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5895, 1.1875) * inch, "mid" : vector(-0.6875, 1.0895) * inch, "end" : vector(-0.7855, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7855, 1.1875) * inch, "mid" : vector(-0.6875, 1.2855) * inch, "end" : vector(-0.5895, 1.1875) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.402) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.598) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.598) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.598) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.402) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.402) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.7855, -1.1875) * inch, "mid" : vector(0.6875, -1.0895) * inch, "end" : vector(0.5895, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5895, -1.1875) * inch, "mid" : vector(0.6875, -1.2855) * inch, "end" : vector(0.7855, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.598, -0.866) * inch },
            ] as SketchDataArray,
        "WCP-1973" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.866, 0.598) * inch, "end" : vector(-0.964, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.964, 0.5) * inch, "mid" : vector(-0.866, 0.402) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.866, -0.402) * inch, "end" : vector(-0.964, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.964, -0.5) * inch, "mid" : vector(-0.866, -0.598) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, -0.5) * inch, "mid" : vector(0.866, -0.402) * inch, "end" : vector(0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.768, -0.5) * inch, "mid" : vector(0.866, -0.598) * inch, "end" : vector(0.964, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.964, 0.5) * inch, "mid" : vector(0.866, 0.598) * inch, "end" : vector(0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.768, 0.5) * inch, "mid" : vector(0.866, 0.402) * inch, "end" : vector(0.964, 0.5) * inch },
            ] as SketchDataArray,
        "WCP-1974" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.402, 0.866) * inch, "end" : vector(0.5, 0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.964) * inch, "mid" : vector(0.598, 0.866) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.964) * inch, "mid" : vector(0.402, -0.866) * inch, "end" : vector(0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -0.768) * inch, "mid" : vector(0.598, -0.866) * inch, "end" : vector(0.5, -0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -0.964) * inch, "mid" : vector(-0.598, -0.866) * inch, "end" : vector(-0.5, -0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -0.768) * inch, "mid" : vector(-0.402, -0.866) * inch, "end" : vector(-0.5, -0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.598, 0.866) * inch, "end" : vector(-0.5, 0.964) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.964) * inch, "mid" : vector(-0.402, 0.866) * inch, "end" : vector(-0.5, 0.768) * inch },
            ] as SketchDataArray,
        "WCP-1975" : [
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.598) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.598) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.402) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.402) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.402) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.598) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.402) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.598) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.598) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.598) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.402) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.402) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
            ] as SketchDataArray,
        "WCP-1976" : [
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 0.866) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5693, 0.7967) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.4307, 0.7967) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 1) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 0.866) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.4307, 0.7967) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.5693, 0.7967) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 1) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -1) * inch, "mid" : vector(0.5693, -1.0693) * inch, "end" : vector(0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -1.098) * inch, "mid" : vector(0.4307, -1.0693) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -1) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -0.866) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -1) * inch, "mid" : vector(-0.4307, -1.0693) * inch, "end" : vector(-0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -1.098) * inch, "mid" : vector(-0.5693, -1.0693) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -1) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -0.866) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
            ] as SketchDataArray,
        "WCP-1977" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.598) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.402) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.598) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.402) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.598) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.402) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.598) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.402) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.598) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.402) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.598) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.402) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
            ] as SketchDataArray,
        "WCP-1980" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -0.866) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -1) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -1.098) * inch, "mid" : vector(-0.4307, -1.0693) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -1) * inch, "mid" : vector(-0.5693, -1.0693) * inch, "end" : vector(-0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.7855) * inch, "mid" : vector(1.2855, -0.6875) * inch, "end" : vector(1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.5895) * inch, "mid" : vector(1.0895, -0.6875) * inch, "end" : vector(1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.7855) * inch, "mid" : vector(-1.0895, -0.6875) * inch, "end" : vector(-1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.5895) * inch, "mid" : vector(-1.2855, -0.6875) * inch, "end" : vector(-1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.5895) * inch, "mid" : vector(-1.2855, 0.6875) * inch, "end" : vector(-1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.7855) * inch, "mid" : vector(-1.0895, 0.6875) * inch, "end" : vector(-1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.5895) * inch, "mid" : vector(1.0895, 0.6875) * inch, "end" : vector(1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.7855) * inch, "mid" : vector(1.2855, 0.6875) * inch, "end" : vector(1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 1) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.4307, 0.7967) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5693, 0.7967) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 0.866) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 1) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.5693, 0.7967) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.4307, 0.7967) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 0.866) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -0.866) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -1) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -1.098) * inch, "mid" : vector(0.5693, -1.0693) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -1) * inch, "mid" : vector(0.4307, -1.0693) * inch, "end" : vector(0.5, -1.098) * inch },
            ] as SketchDataArray,
        "WCP-1981" : [
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.964) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.964) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.5, 0.768) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5, 0.964) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5, 0.768) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.5, 0.964) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.7855, -1.1875) * inch, "mid" : vector(0.6875, -1.2855) * inch, "end" : vector(0.5895, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5895, -1.1875) * inch, "mid" : vector(0.6875, -1.0895) * inch, "end" : vector(0.7855, -1.1875) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, 0.598) * inch, "end" : vector(-1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.7967, 0.5693) * inch, "end" : vector(-0.768, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, 0.5) * inch, "mid" : vector(-0.7967, 0.4307) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, 0.402) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.598) * inch, "mid" : vector(-1.098, 0.5) * inch, "end" : vector(-1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.866, -0.402) * inch, "end" : vector(-1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.7967, -0.4307) * inch, "end" : vector(-0.768, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.768, -0.5) * inch, "mid" : vector(-0.7967, -0.5693) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-1, -0.598) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.402) * inch, "mid" : vector(-1.098, -0.5) * inch, "end" : vector(-1, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5895, 1.1875) * inch, "mid" : vector(-0.6875, 1.2855) * inch, "end" : vector(-0.7855, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7855, 1.1875) * inch, "mid" : vector(-0.6875, 1.0895) * inch, "end" : vector(-0.5895, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5895, -1.1875) * inch, "mid" : vector(-0.6875, -1.0895) * inch, "end" : vector(-0.7855, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.7855, -1.1875) * inch, "mid" : vector(-0.6875, -1.2855) * inch, "end" : vector(-0.5895, -1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.7855, 1.1875) * inch, "mid" : vector(0.6875, 1.0895) * inch, "end" : vector(0.5895, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5895, 1.1875) * inch, "mid" : vector(0.6875, 1.2855) * inch, "end" : vector(0.7855, 1.1875) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.598) * inch, "mid" : vector(1.0693, 0.5693) * inch, "end" : vector(1.098, 0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0.5) * inch, "mid" : vector(1.0693, 0.4307) * inch, "end" : vector(1, 0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, 0.402) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, 0.598) * inch, "end" : vector(1, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.402) * inch, "mid" : vector(1.0693, -0.4307) * inch, "end" : vector(1.098, -0.5) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, -0.5) * inch, "mid" : vector(1.0693, -0.5693) * inch, "end" : vector(1, -0.598) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(1, -0.598) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.866, -0.402) * inch, "end" : vector(1, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, 1) * inch, "mid" : vector(0, 0.902) * inch, "end" : vector(-0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, 1) * inch, "mid" : vector(0, 1.098) * inch, "end" : vector(0.098, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.902, 0) * inch, "mid" : vector(-1, -0.098) * inch, "end" : vector(-1.098, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.098, 0) * inch, "mid" : vector(-1, 0.098) * inch, "end" : vector(-0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.098, -1) * inch, "mid" : vector(0, -1.098) * inch, "end" : vector(-0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.098, -1) * inch, "mid" : vector(0, -0.902) * inch, "end" : vector(0.098, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.098, 0) * inch, "mid" : vector(1, -0.098) * inch, "end" : vector(0.902, 0) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.902, 0) * inch, "mid" : vector(1, 0.098) * inch, "end" : vector(1.098, 0) * inch },
            ] as SketchDataArray,
        "WCP-1982" : [
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -0.866) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -1) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -1.098) * inch, "mid" : vector(0.5693, -1.0693) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -1) * inch, "mid" : vector(0.4307, -1.0693) * inch, "end" : vector(0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 1) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.5693, 0.7967) * inch, "end" : vector(0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, 0.866) * inch, "mid" : vector(0.4307, 0.7967) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 0.866) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 1) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.4307, 0.7967) * inch, "end" : vector(-0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, 0.866) * inch, "mid" : vector(-0.5693, 0.7967) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 0.866) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.5895) * inch, "mid" : vector(1.0895, 0.6875) * inch, "end" : vector(1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.7855) * inch, "mid" : vector(1.2855, 0.6875) * inch, "end" : vector(1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.5895) * inch, "mid" : vector(-1.2855, 0.6875) * inch, "end" : vector(-1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.7855) * inch, "mid" : vector(-1.0895, 0.6875) * inch, "end" : vector(-1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.7855) * inch, "mid" : vector(-1.0895, -0.6875) * inch, "end" : vector(-1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.5895) * inch, "mid" : vector(-1.2855, -0.6875) * inch, "end" : vector(-1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.7855) * inch, "mid" : vector(1.2855, -0.6875) * inch, "end" : vector(1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.5895) * inch, "mid" : vector(1.0895, -0.6875) * inch, "end" : vector(1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -0.866) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -1) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -1.098) * inch, "mid" : vector(-0.4307, -1.0693) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -1) * inch, "mid" : vector(-0.5693, -1.0693) * inch, "end" : vector(-0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
            ] as SketchDataArray,
        "WCP-1984" : [
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.598) * inch, "mid" : vector(-0.964, -0.5) * inch, "end" : vector(-0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, -0.402) * inch, "mid" : vector(-0.768, -0.5) * inch, "end" : vector(-0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.402) * inch, "mid" : vector(-0.964, 0.5) * inch, "end" : vector(-0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.866, 0.598) * inch, "mid" : vector(-0.768, 0.5) * inch, "end" : vector(-0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.402) * inch, "mid" : vector(0.768, 0.5) * inch, "end" : vector(0.866, 0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, 0.598) * inch, "mid" : vector(0.964, 0.5) * inch, "end" : vector(0.866, 0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.598) * inch, "mid" : vector(0.768, -0.5) * inch, "end" : vector(0.866, -0.402) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.866, -0.402) * inch, "mid" : vector(0.964, -0.5) * inch, "end" : vector(0.866, -0.598) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.7855) * inch, "mid" : vector(-1.2855, -0.6875) * inch, "end" : vector(-1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, -0.5895) * inch, "mid" : vector(-1.0895, -0.6875) * inch, "end" : vector(-1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, 0.866) * inch, "end" : vector(0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 0.866) * inch, "mid" : vector(0.5693, 0.7967) * inch, "end" : vector(0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, 0.768) * inch, "mid" : vector(0.4307, 0.7967) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, 1) * inch, "end" : vector(0.402, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, 1) * inch, "mid" : vector(0.5, 1.098) * inch, "end" : vector(0.402, 1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, 0.866) * inch, "end" : vector(-0.402, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 0.866) * inch, "mid" : vector(-0.4307, 0.7967) * inch, "end" : vector(-0.5, 0.768) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, 0.768) * inch, "mid" : vector(-0.5693, 0.7967) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, 1) * inch, "end" : vector(-0.598, 0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, 1) * inch, "mid" : vector(-0.5, 1.098) * inch, "end" : vector(-0.598, 1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.5895) * inch, "mid" : vector(1.2855, 0.6875) * inch, "end" : vector(1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, 0.7855) * inch, "mid" : vector(1.0895, 0.6875) * inch, "end" : vector(1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.5895) * inch, "mid" : vector(-1.0895, 0.6875) * inch, "end" : vector(-1.1875, 0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1.1875, 0.7855) * inch, "mid" : vector(-1.2855, 0.6875) * inch, "end" : vector(-1.1875, 0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.7855) * inch, "mid" : vector(1.0895, -0.6875) * inch, "end" : vector(1.1875, -0.5895) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1.1875, -0.5895) * inch, "mid" : vector(1.2855, -0.6875) * inch, "end" : vector(1.1875, -0.7855) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.598, -1) * inch, "mid" : vector(0.5693, -1.0693) * inch, "end" : vector(0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.5, -1.098) * inch, "mid" : vector(0.4307, -1.0693) * inch, "end" : vector(0.402, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.402, -1) * inch, "end" : vector(0.402, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0.402, -0.866) * inch, "mid" : vector(0.5, -0.768) * inch, "end" : vector(0.598, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(0.598, -0.866) * inch, "end" : vector(0.598, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.402, -1) * inch, "mid" : vector(-0.4307, -1.0693) * inch, "end" : vector(-0.5, -1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.5, -1.098) * inch, "mid" : vector(-0.5693, -1.0693) * inch, "end" : vector(-0.598, -1) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.598, -1) * inch, "end" : vector(-0.598, -0.866) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-0.598, -0.866) * inch, "mid" : vector(-0.5, -0.768) * inch, "end" : vector(-0.402, -0.866) * inch },
                { "operation" : SketchOperation.LINE, "start" : vector(-0.402, -0.866) * inch, "end" : vector(-0.402, -1) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, -0.098) * inch, "mid" : vector(0.902, 0) * inch, "end" : vector(1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(1, 0.098) * inch, "mid" : vector(1.098, 0) * inch, "end" : vector(1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 0.902) * inch, "mid" : vector(-0.098, 1) * inch, "end" : vector(0, 1.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, 1.098) * inch, "mid" : vector(0.098, 1) * inch, "end" : vector(0, 0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, -0.098) * inch, "mid" : vector(-1.098, 0) * inch, "end" : vector(-1, 0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(-1, 0.098) * inch, "mid" : vector(-0.902, 0) * inch, "end" : vector(-1, -0.098) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -1.098) * inch, "mid" : vector(-0.098, -1) * inch, "end" : vector(0, -0.902) * inch },
                { "operation" : SketchOperation.ARC, "start" : vector(0, -0.902) * inch, "mid" : vector(0.098, -1) * inch, "end" : vector(0, -1.098) * inch },
            ] as SketchDataArray,
    };

/** What WCP makes, by vendor, bore, teeth and material: each gear's sizes and properties, from its STEP file (see gearTables.ts). */
export const GEARS = {
    GearVendor.WCP : {
        GearBore.SPLINE_XS : {
            GearTeeth.T8_CD10 : {
                GearMaterial.STEEL : { "name" : "8t Steel Spur Gear (20 DP, 10t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1006", "teeth" : 8, "tipRadius" : 0.289 * inch, "rootRadius" : 0.1918 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 22.5 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [] }
            },
            GearTeeth.T9_CD10 : {
                GearMaterial.STEEL : { "name" : "9t Steel Spur Gear (20 DP, 10t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1007", "teeth" : 9, "tipRadius" : 0.301 * inch, "rootRadius" : 0.1889 * inch, "flankOffset" : 0.0064 * inch, "toothAngle" : 20 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [] }
            },
            GearTeeth.T10_CD12 : {
                GearMaterial.STEEL : { "name" : "10t Steel Spur Gear (20 DP, 12t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1008", "teeth" : 10, "tipRadius" : 0.3435 * inch, "rootRadius" : 0.2417 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 18 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "20DP", "angle" : 89.39 * degree, "radius" : 0.2033 * inch, "height" : 0.0314 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "WCP", "angle" : 271.53 * degree, "radius" : 0.2027 * inch, "height" : 0.0315 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "12T-CD", "angle" : 90.49 * degree, "radius" : 0.2034 * inch, "height" : 0.0316 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "10T", "angle" : 270.29 * degree, "radius" : 0.2034 * inch, "height" : 0.0311 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T11_CD12 : {
                GearMaterial.STEEL : { "name" : "11t Steel Spur Gear (20 DP, 12t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1009", "teeth" : 11, "tipRadius" : 0.351 * inch, "rootRadius" : 0.2389 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 16.36 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 91.51 * degree, "radius" : 0.2015 * inch, "height" : 0.0314 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.35 * degree, "radius" : 0.202 * inch, "height" : 0.0314 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "11T", "angle" : 90.44 * degree, "radius" : 0.2022 * inch, "height" : 0.0313 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "12T-CD", "angle" : 270.5 * degree, "radius" : 0.202 * inch, "height" : 0.0314 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T12 : {
                GearMaterial.STEEL : { "name" : "12t Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1010", "teeth" : 12, "tipRadius" : 0.35 * inch, "rootRadius" : 0.238 * inch, "flankOffset" : 0 * inch, "toothAngle" : 15 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 91.51 * degree, "radius" : 0.201 * inch, "height" : 0.0314 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.37 * degree, "radius" : 0.2015 * inch, "height" : 0.0314 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "12T", "angle" : 90.33 * degree, "radius" : 0.2018 * inch, "height" : 0.0314 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "12T-CD", "angle" : 270.51 * degree, "radius" : 0.2015 * inch, "height" : 0.0316 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T12_CD14 : {
                GearMaterial.STEEL : { "name" : "12t Steel Spur Gear (20 DP, 14t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1011", "teeth" : 12, "tipRadius" : 0.3974 * inch, "rootRadius" : 0.2916 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 15 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 92.06 * degree, "radius" : 0.2266 * inch, "height" : 0.0472 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.1 * degree, "radius" : 0.2279 * inch, "height" : 0.0474 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "12T", "angle" : 90.44 * degree, "radius" : 0.2282 * inch, "height" : 0.047 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "14T-CD", "angle" : 270.52 * degree, "radius" : 0.2279 * inch, "height" : 0.0472 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T13_CD14 : {
                GearMaterial.STEEL : { "name" : "13t Steel Spur Gear (20 DP, 14t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1012", "teeth" : 13, "tipRadius" : 0.4009 * inch, "rootRadius" : 0.2889 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 13.85 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 92.08 * degree, "radius" : 0.2252 * inch, "height" : 0.0473 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.09 * degree, "radius" : 0.2265 * inch, "height" : 0.0473 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "13T", "angle" : 90.54 * degree, "radius" : 0.2268 * inch, "height" : 0.0471 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "14T-CD", "angle" : 270.53 * degree, "radius" : 0.2265 * inch, "height" : 0.0473 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T14 : {
                GearMaterial.STEEL : { "name" : "14t Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1013", "teeth" : 14, "tipRadius" : 0.4 * inch, "rootRadius" : 0.2879 * inch, "flankOffset" : 0 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 92.09 * degree, "radius" : 0.2247 * inch, "height" : 0.0473 * inch, "z" : -0.3745 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.08 * degree, "radius" : 0.2261 * inch, "height" : 0.0468 * inch, "z" : -0.3745 * inch, "top" : false }, { "text" : "14T", "angle" : 90.13 * degree, "radius" : 0.2262 * inch, "height" : 0.0471 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "14T-CD", "angle" : 270.52 * degree, "radius" : 0.2261 * inch, "height" : 0.0474 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T14_CD16 : {
                GearMaterial.STEEL : { "name" : "14t Steel Spur Gear (20 DP, 16t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1014", "teeth" : 14, "tipRadius" : 0.4508 * inch, "rootRadius" : 0.3415 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 91.84 * degree, "radius" : 0.2517 * inch, "height" : 0.0475 * inch, "z" : -0.3745 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.2 * degree, "radius" : 0.2529 * inch, "height" : 0.047 * inch, "z" : -0.3745 * inch, "top" : false }, { "text" : "14T", "angle" : 90.11 * degree, "radius" : 0.2533 * inch, "height" : 0.0471 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 270.58 * degree, "radius" : 0.2529 * inch, "height" : 0.0476 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T15_CD16 : {
                GearMaterial.STEEL : { "name" : "15t Steel Spur Gear (20 DP, 16t Center Distance, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1015", "teeth" : 15, "tipRadius" : 0.4509 * inch, "rootRadius" : 0.3388 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 12 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 91.86 * degree, "radius" : 0.2504 * inch, "height" : 0.0475 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.2 * degree, "radius" : 0.2516 * inch, "height" : 0.047 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "15T", "angle" : 90.45 * degree, "radius" : 0.2517 * inch, "height" : 0.0474 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 270.58 * degree, "radius" : 0.2516 * inch, "height" : 0.0476 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T16 : {
                GearMaterial.STEEL : { "name" : "16t Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1016", "teeth" : 16, "tipRadius" : 0.45 * inch, "rootRadius" : 0.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.75 * inch, "bore" : { "angle" : 0 * degree }, "text" : [{ "text" : "WCP", "angle" : 91.86 * degree, "radius" : 0.25 * inch, "height" : 0.0475 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.19 * degree, "radius" : 0.2511 * inch, "height" : 0.047 * inch, "z" : -0.374 * inch, "top" : false }, { "text" : "16T", "angle" : 90.31 * degree, "radius" : 0.2514 * inch, "height" : 0.0474 * inch, "z" : 0.374 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 270.58 * degree, "radius" : 0.2511 * inch, "height" : 0.0476 * inch, "z" : 0.374 * inch, "top" : true }] }
            },
            GearTeeth.T8_CD10_WIDE : {
                GearMaterial.STEEL : { "name" : "8t x 1/2\" Wide Steel Spur Gear (20 DP, 10t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1345", "teeth" : 8, "tipRadius" : 0.289 * inch, "rootRadius" : 0.1918 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 22.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.3835 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.1918 * inch }, "text" : [] }
            },
            GearTeeth.T9_CD10_WIDE : {
                GearMaterial.STEEL : { "name" : "9t x 1/2\" Wide Steel Spur Gear (20 DP, 10t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1346", "teeth" : 9, "tipRadius" : 0.301 * inch, "rootRadius" : 0.1889 * inch, "flankOffset" : 0.0064 * inch, "toothAngle" : 20 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.3779 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.1889 * inch }, "text" : [] }
            },
            GearTeeth.T10_CD12_WIDE : {
                GearMaterial.STEEL : { "name" : "10t x 1/2\" Wide Steel Spur Gear (20 DP, 12t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1347", "teeth" : 10, "tipRadius" : 0.3435 * inch, "rootRadius" : 0.2417 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 18 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 180 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "20DP", "angle" : 89.08 * degree, "radius" : 0.1916 * inch, "height" : 0.04 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.89 * degree, "radius" : 0.1905 * inch, "height" : 0.0405 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "12T-CD", "angle" : 90.68 * degree, "radius" : 0.1916 * inch, "height" : 0.0405 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "10T", "angle" : 270.44 * degree, "radius" : 0.1915 * inch, "height" : 0.0398 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T11_CD12_WIDE : {
                GearMaterial.STEEL : { "name" : "11t x 1/2\" Wide Steel Spur Gear (20 DP, 12t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1348", "teeth" : 11, "tipRadius" : 0.351 * inch, "rootRadius" : 0.2389 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 16.36 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 90.29 * degree, "radius" : 0.1904 * inch, "height" : 0.0404 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.09 * degree, "radius" : 0.1916 * inch, "height" : 0.04 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "11T", "angle" : 90.59 * degree, "radius" : 0.1917 * inch, "height" : 0.0401 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "12T-CD", "angle" : 270.68 * degree, "radius" : 0.1916 * inch, "height" : 0.0405 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T12_CD14_WIDE : {
                GearMaterial.STEEL : { "name" : "12t x 1/2\" Wide Steel Spur Gear (20 DP, 14t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1349", "teeth" : 12, "tipRadius" : 0.3974 * inch, "rootRadius" : 0.2916 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 15 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 181.98 * degree, "radius" : 0.2534 * inch, "height" : 0.0508 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.16 * degree, "radius" : 0.2543 * inch, "height" : 0.0504 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "12T", "angle" : 0.42 * degree, "radius" : 0.2546 * inch, "height" : 0.0501 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "14T-CD", "angle" : 180.5 * degree, "radius" : 0.2542 * inch, "height" : 0.0506 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T12_WIDE : {
                GearMaterial.STEEL : { "name" : "12t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1350", "teeth" : 12, "tipRadius" : 0.35 * inch, "rootRadius" : 0.238 * inch, "flankOffset" : 0 * inch, "toothAngle" : 15 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 92.15 * degree, "radius" : 0.1905 * inch, "height" : 0.0404 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.08 * degree, "radius" : 0.1916 * inch, "height" : 0.04 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "12T", "angle" : 90.44 * degree, "radius" : 0.1919 * inch, "height" : 0.04 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "12T-CD", "angle" : 270.68 * degree, "radius" : 0.1916 * inch, "height" : 0.0405 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T13_CD14_WIDE : {
                GearMaterial.STEEL : { "name" : "13t x 1/2\" Wide Steel Spur Gear (20 DP, 14t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1351", "teeth" : 13, "tipRadius" : 0.4009 * inch, "rootRadius" : 0.2889 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 13.85 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 182 * degree, "radius" : 0.2517 * inch, "height" : 0.0506 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.16 * degree, "radius" : 0.253 * inch, "height" : 0.0504 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "13T", "angle" : 0.5 * degree, "radius" : 0.253 * inch, "height" : 0.0502 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "14T-CD", "angle" : 180.5 * degree, "radius" : 0.2528 * inch, "height" : 0.0506 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T14_CD16_WIDE : {
                GearMaterial.STEEL : { "name" : "14t x 1/2\" Wide Steel Spur Gear (20 DP, 16t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1352", "teeth" : 14, "tipRadius" : 0.4508 * inch, "rootRadius" : 0.3415 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 182.18 * degree, "radius" : 0.2773 * inch, "height" : 0.0603 * inch, "z" : -0.187 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.05 * degree, "radius" : 0.2789 * inch, "height" : 0.0602 * inch, "z" : -0.187 * inch, "top" : false }, { "text" : "14T", "angle" : 0.12 * degree, "radius" : 0.2791 * inch, "height" : 0.0603 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 180.68 * degree, "radius" : 0.2789 * inch, "height" : 0.0612 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T14_WIDE : {
                GearMaterial.STEEL : { "name" : "14t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1353", "teeth" : 14, "tipRadius" : 0.4 * inch, "rootRadius" : 0.2879 * inch, "flankOffset" : 0 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 182.01 * degree, "radius" : 0.2512 * inch, "height" : 0.0506 * inch, "z" : -0.187 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.15 * degree, "radius" : 0.2525 * inch, "height" : 0.0504 * inch, "z" : -0.187 * inch, "top" : false }, { "text" : "14T", "angle" : 0.12 * degree, "radius" : 0.2525 * inch, "height" : 0.0502 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "14T-CD", "angle" : 180.5 * degree, "radius" : 0.2524 * inch, "height" : 0.0507 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T15_CD16_WIDE : {
                GearMaterial.STEEL : { "name" : "15t x 1/2\" Wide Steel Spur Gear (20 DP, 16t CD, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1382", "teeth" : 15, "tipRadius" : 0.4509 * inch, "rootRadius" : 0.3388 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 12 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 182.2 * degree, "radius" : 0.2759 * inch, "height" : 0.0603 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.05 * degree, "radius" : 0.2776 * inch, "height" : 0.0602 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "15T", "angle" : 0.54 * degree, "radius" : 0.2775 * inch, "height" : 0.0605 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 180.68 * degree, "radius" : 0.2775 * inch, "height" : 0.0612 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T16_WIDE : {
                GearMaterial.STEEL : { "name" : "16t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1383", "teeth" : 16, "tipRadius" : 0.45 * inch, "rootRadius" : 0.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "WCP", "angle" : 182.2 * degree, "radius" : 0.2755 * inch, "height" : 0.0603 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.05 * degree, "radius" : 0.2771 * inch, "height" : 0.0602 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "16T", "angle" : 0.38 * degree, "radius" : 0.2776 * inch, "height" : 0.0605 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 180.68 * degree, "radius" : 0.2771 * inch, "height" : 0.0612 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T18_WIDE : {
                GearMaterial.STEEL : { "name" : "18t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1384", "teeth" : 18, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 10 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "18T - 20DP", "angle" : 0.62 * degree, "radius" : 0.3115 * inch, "height" : 0.0622 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 177.95 * degree, "radius" : 0.3099 * inch, "height" : 0.0634 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T20_WIDE : {
                GearMaterial.STEEL : { "name" : "20t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1385", "teeth" : 20, "tipRadius" : 0.55 * inch, "rootRadius" : 0.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "20T - 20DP", "angle" : 90.47 * degree, "radius" : 0.3631 * inch, "height" : 0.0605 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.38 * degree, "radius" : 0.3614 * inch, "height" : 0.0606 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T22_WIDE : {
                GearMaterial.STEEL : { "name" : "22t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1386", "teeth" : 22, "tipRadius" : 0.6 * inch, "rootRadius" : 0.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 8.18 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "22T - 20DP", "angle" : 0.53 * degree, "radius" : 0.4131 * inch, "height" : 0.0605 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.5 * degree, "radius" : 0.4126 * inch, "height" : 0.0607 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T24_WIDE : {
                GearMaterial.STEEL : { "name" : "24t x 1/2\" Wide Steel Spur Gear (20 DP, 8mm SplineXS Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1387", "teeth" : 24, "tipRadius" : 0.65 * inch, "rootRadius" : 0.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 7.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.4375 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.2188 * inch }, "text" : [{ "text" : "24T - 20DP", "angle" : 90.38 * degree, "radius" : 0.4632 * inch, "height" : 0.0605 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.66 * degree, "radius" : 0.463 * inch, "height" : 0.0604 * inch, "z" : 0.1865 * inch, "top" : true }] }
            }
        },
        GearBore.HEX_3_8 : {
            GearTeeth.T14 : {
                GearMaterial.ALUMINUM : { "name" : "14t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0680", "teeth" : 14, "tipRadius" : 0.4 * inch, "rootRadius" : 0.2879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "14t Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0731", "teeth" : 14, "tipRadius" : 0.4 * inch, "rootRadius" : 0.2879 * inch, "flankOffset" : 0 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T14_CD16 : {
                GearMaterial.ALUMINUM : { "name" : "14t Aluminum Spur Gear (20 DP, 16t Center Distance, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1718", "teeth" : 14, "tipRadius" : 0.4508 * inch, "rootRadius" : 0.3415 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 0 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [{ "text" : "WCP", "angle" : 181.77 * degree, "radius" : 0.2224 * inch, "height" : 0.0405 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.25 * degree, "radius" : 0.2233 * inch, "height" : 0.0405 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "14T", "angle" : 0.11 * degree, "radius" : 0.2236 * inch, "height" : 0.0402 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 181.52 * degree, "radius" : 0.2233 * inch, "height" : 0.0406 * inch, "z" : 0.248 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "14t Steel Spur Gear (20 DP, 16t Center Distance, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1717", "teeth" : 14, "tipRadius" : 0.4508 * inch, "rootRadius" : 0.3415 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 0 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [{ "text" : "WCP", "angle" : 181.77 * degree, "radius" : 0.2224 * inch, "height" : 0.0405 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "20DP", "angle" : 359.24 * degree, "radius" : 0.2233 * inch, "height" : 0.0405 * inch, "z" : -0.248 * inch, "top" : false }, { "text" : "14T", "angle" : 0.13 * degree, "radius" : 0.2237 * inch, "height" : 0.0403 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 181.2 * degree, "radius" : 0.2233 * inch, "height" : 0.0406 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T16 : {
                GearMaterial.ALUMINUM : { "name" : "16t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0681", "teeth" : 16, "tipRadius" : 0.45 * inch, "rootRadius" : 0.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "16t Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0732", "teeth" : 16, "tipRadius" : 0.45 * inch, "rootRadius" : 0.3379 * inch, "flankOffset" : 0 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T16_CD18 : {
                GearMaterial.ALUMINUM : { "name" : "16t Aluminum Spur Gear (20 DP, 18t Center Distance, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1720", "teeth" : 16, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : 0.0125 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [{ "text" : "WCP", "angle" : 92.01 * degree, "radius" : 0.2972 * inch, "height" : 0.0608 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.13 * degree, "radius" : 0.2988 * inch, "height" : 0.0605 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "16T", "angle" : 90.33 * degree, "radius" : 0.2988 * inch, "height" : 0.0603 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "18T-CD", "angle" : 270.66 * degree, "radius" : 0.2988 * inch, "height" : 0.061 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "16t Steel Spur Gear (20 DP, 18t Center Distance, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1719", "teeth" : 16, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : 0.0125 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [{ "text" : "WCP", "angle" : 92.01 * degree, "radius" : 0.2972 * inch, "height" : 0.0608 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "20DP", "angle" : 269.13 * degree, "radius" : 0.2988 * inch, "height" : 0.0605 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "16T", "angle" : 90.33 * degree, "radius" : 0.2988 * inch, "height" : 0.0603 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "18T-CD", "angle" : 270.66 * degree, "radius" : 0.2988 * inch, "height" : 0.061 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T18 : {
                GearMaterial.ALUMINUM : { "name" : "18t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0682", "teeth" : 18, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 10 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "18t Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0432", "teeth" : 18, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 10 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T20 : {
                GearMaterial.ALUMINUM : { "name" : "20t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0683", "teeth" : 20, "tipRadius" : 0.55 * inch, "rootRadius" : 0.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "20t Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0433", "teeth" : 20, "tipRadius" : 0.55 * inch, "rootRadius" : 0.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.378 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T22 : {
                GearMaterial.ALUMINUM : { "name" : "22t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0684", "teeth" : 22, "tipRadius" : 0.6 * inch, "rootRadius" : 0.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 8.18 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "22t Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0434", "teeth" : 22, "tipRadius" : 0.6 * inch, "rootRadius" : 0.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 8.18 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0605 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T24 : {
                GearMaterial.ALUMINUM : { "name" : "24t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0685", "teeth" : 24, "tipRadius" : 0.65 * inch, "rootRadius" : 0.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 7.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "24t Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0538", "teeth" : 24, "tipRadius" : 0.65 * inch, "rootRadius" : 0.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 7.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.378 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T26 : {
                GearMaterial.ALUMINUM : { "name" : "26t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0686", "teeth" : 26, "tipRadius" : 0.7 * inch, "rootRadius" : 0.588 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6.92 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T28 : {
                GearMaterial.ALUMINUM : { "name" : "28t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0687", "teeth" : 28, "tipRadius" : 0.75 * inch, "rootRadius" : 0.6379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 6.43 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T30 : {
                GearMaterial.ALUMINUM : { "name" : "30t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0688", "teeth" : 30, "tipRadius" : 0.8 * inch, "rootRadius" : 0.6879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T32 : {
                GearMaterial.ALUMINUM : { "name" : "32t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0689", "teeth" : 32, "tipRadius" : 0.85 * inch, "rootRadius" : 0.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.62 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T34 : {
                GearMaterial.ALUMINUM : { "name" : "34t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0690", "teeth" : 34, "tipRadius" : 0.9 * inch, "rootRadius" : 0.7879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T36 : {
                GearMaterial.ALUMINUM : { "name" : "36t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0691", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T38 : {
                GearMaterial.ALUMINUM : { "name" : "38t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0692", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.888 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T40 : {
                GearMaterial.ALUMINUM : { "name" : "40t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0693", "teeth" : 40, "tipRadius" : 1.05 * inch, "rootRadius" : 0.9379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T42 : {
                GearMaterial.ALUMINUM : { "name" : "42t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0694", "teeth" : 42, "tipRadius" : 1.1 * inch, "rootRadius" : 0.9879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T44 : {
                GearMaterial.ALUMINUM : { "name" : "44t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0695", "teeth" : 44, "tipRadius" : 1.15 * inch, "rootRadius" : 1.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.09 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T46 : {
                GearMaterial.ALUMINUM : { "name" : "46t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0696", "teeth" : 46, "tipRadius" : 1.2 * inch, "rootRadius" : 1.0879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.91 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T48 : {
                GearMaterial.ALUMINUM : { "name" : "48t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0114", "teeth" : 48, "tipRadius" : 1.25 * inch, "rootRadius" : 1.1379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.75 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.378 * inch }, "text" : [] }
            },
            GearTeeth.T50 : {
                GearMaterial.ALUMINUM : { "name" : "50t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0698", "teeth" : 50, "tipRadius" : 1.3 * inch, "rootRadius" : 1.1879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T52 : {
                GearMaterial.ALUMINUM : { "name" : "52t Aluminum Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0699", "teeth" : 52, "tipRadius" : 1.35 * inch, "rootRadius" : 1.2379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.46 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "text" : [] }
            },
            GearTeeth.T26_POCKETED : {
                GearMaterial.STEEL : { "name" : "26t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0539", "teeth" : 26, "tipRadius" : 0.7 * inch, "rootRadius" : 0.588 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6.92 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.025 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T28_POCKETED : {
                GearMaterial.STEEL : { "name" : "28t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0546", "teeth" : 28, "tipRadius" : 0.75 * inch, "rootRadius" : 0.6379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 6.43 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0605 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.125 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T30_POCKETED : {
                GearMaterial.STEEL : { "name" : "30t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0547", "teeth" : 30, "tipRadius" : 0.8 * inch, "rootRadius" : 0.6879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 180 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.225 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T32_POCKETED : {
                GearMaterial.STEEL : { "name" : "32t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0540", "teeth" : 32, "tipRadius" : 0.85 * inch, "rootRadius" : 0.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.62 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0605 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.325 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T34_POCKETED : {
                GearMaterial.STEEL : { "name" : "34t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0548", "teeth" : 34, "tipRadius" : 0.9 * inch, "rootRadius" : 0.7879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 180 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.425 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T36_POCKETED : {
                GearMaterial.STEEL : { "name" : "36t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0549", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.378 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.525 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T38_POCKETED : {
                GearMaterial.STEEL : { "name" : "38t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0550", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.888 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.377 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.625 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T40_POCKETED : {
                GearMaterial.STEEL : { "name" : "40t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0551", "teeth" : 40, "tipRadius" : 1.05 * inch, "rootRadius" : 0.9379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.378 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.725 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T42_POCKETED : {
                GearMaterial.STEEL : { "name" : "42t Pocketed Steel Spur Gear (20 DP, 3/8\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0541", "teeth" : 42, "tipRadius" : 1.1 * inch, "rootRadius" : 0.9879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.5 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.378 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.25 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.825 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            }
        },
        GearBore.HEX_1_2 : {
            GearTeeth.T18 : {
                GearMaterial.ALUMINUM : { "name" : "18t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0700", "teeth" : 18, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 10 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "18t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0733", "teeth" : 18, "tipRadius" : 0.5 * inch, "rootRadius" : 0.3879 * inch, "flankOffset" : 0 * inch, "toothAngle" : 10 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T20 : {
                GearMaterial.ALUMINUM : { "name" : "20t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0701", "teeth" : 20, "tipRadius" : 0.55 * inch, "rootRadius" : 0.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "20t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0734", "teeth" : 20, "tipRadius" : 0.55 * inch, "rootRadius" : 0.438 * inch, "flankOffset" : 0 * inch, "toothAngle" : 9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T22 : {
                GearMaterial.ALUMINUM : { "name" : "22t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0702", "teeth" : 22, "tipRadius" : 0.6 * inch, "rootRadius" : 0.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 8.18 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "22t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0735", "teeth" : 22, "tipRadius" : 0.6 * inch, "rootRadius" : 0.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 8.18 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T24 : {
                GearMaterial.ALUMINUM : { "name" : "24t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0703", "teeth" : 24, "tipRadius" : 0.65 * inch, "rootRadius" : 0.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 7.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "24t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0736", "teeth" : 24, "tipRadius" : 0.65 * inch, "rootRadius" : 0.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 7.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T26 : {
                GearMaterial.ALUMINUM : { "name" : "26t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0704", "teeth" : 26, "tipRadius" : 0.7 * inch, "rootRadius" : 0.588 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6.92 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "26t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0737", "teeth" : 26, "tipRadius" : 0.7 * inch, "rootRadius" : 0.588 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6.92 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T28 : {
                GearMaterial.ALUMINUM : { "name" : "28t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0705", "teeth" : 28, "tipRadius" : 0.75 * inch, "rootRadius" : 0.6379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 6.43 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "28t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0738", "teeth" : 28, "tipRadius" : 0.75 * inch, "rootRadius" : 0.6379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 6.43 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T30 : {
                GearMaterial.ALUMINUM : { "name" : "30t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0706", "teeth" : 30, "tipRadius" : 0.8 * inch, "rootRadius" : 0.6879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T32 : {
                GearMaterial.ALUMINUM : { "name" : "32t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0707", "teeth" : 32, "tipRadius" : 0.85 * inch, "rootRadius" : 0.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.62 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T34 : {
                GearMaterial.ALUMINUM : { "name" : "34t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0708", "teeth" : 34, "tipRadius" : 0.9 * inch, "rootRadius" : 0.7879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T36 : {
                GearMaterial.ALUMINUM : { "name" : "36t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0709", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "36t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0175", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "text" : [] }
            },
            GearTeeth.T38 : {
                GearMaterial.ALUMINUM : { "name" : "38t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0710", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] },
                GearMaterial.STEEL : { "name" : "38t Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0176", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "text" : [] }
            },
            GearTeeth.T40 : {
                GearMaterial.ALUMINUM : { "name" : "40t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0711", "teeth" : 40, "tipRadius" : 1.05 * inch, "rootRadius" : 0.9379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T42 : {
                GearMaterial.ALUMINUM : { "name" : "42t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0712", "teeth" : 42, "tipRadius" : 1.1 * inch, "rootRadius" : 0.9879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T44 : {
                GearMaterial.ALUMINUM : { "name" : "44t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0713", "teeth" : 44, "tipRadius" : 1.15 * inch, "rootRadius" : 1.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.09 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T46 : {
                GearMaterial.ALUMINUM : { "name" : "46t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0714", "teeth" : 46, "tipRadius" : 1.2 * inch, "rootRadius" : 1.0879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.91 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T48 : {
                GearMaterial.ALUMINUM : { "name" : "48t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0188", "teeth" : 48, "tipRadius" : 1.25 * inch, "rootRadius" : 1.1379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.75 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.504 * inch }, "text" : [] }
            },
            GearTeeth.T50 : {
                GearMaterial.ALUMINUM : { "name" : "50t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0715", "teeth" : 50, "tipRadius" : 1.3 * inch, "rootRadius" : 1.1879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T52 : {
                GearMaterial.ALUMINUM : { "name" : "52t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0716", "teeth" : 52, "tipRadius" : 1.35 * inch, "rootRadius" : 1.2379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.46 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T54 : {
                GearMaterial.ALUMINUM : { "name" : "54t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0717", "teeth" : 54, "tipRadius" : 1.4 * inch, "rootRadius" : 1.2879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.33 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T56 : {
                GearMaterial.ALUMINUM : { "name" : "56t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0718", "teeth" : 56, "tipRadius" : 1.45 * inch, "rootRadius" : 1.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.21 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T58 : {
                GearMaterial.ALUMINUM : { "name" : "58t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0719", "teeth" : 58, "tipRadius" : 1.5 * inch, "rootRadius" : 1.3879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.1 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T60 : {
                GearMaterial.ALUMINUM : { "name" : "60t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0720", "teeth" : 60, "tipRadius" : 1.55 * inch, "rootRadius" : 1.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T62 : {
                GearMaterial.ALUMINUM : { "name" : "62t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0721", "teeth" : 62, "tipRadius" : 1.6 * inch, "rootRadius" : 1.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T64 : {
                GearMaterial.ALUMINUM : { "name" : "64t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0722", "teeth" : 64, "tipRadius" : 1.65 * inch, "rootRadius" : 1.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.81 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T66 : {
                GearMaterial.ALUMINUM : { "name" : "66t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0171", "teeth" : 66, "tipRadius" : 1.7 * inch, "rootRadius" : 1.5879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.73 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "text" : [] }
            },
            GearTeeth.T68 : {
                GearMaterial.ALUMINUM : { "name" : "68t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0723", "teeth" : 68, "tipRadius" : 1.75 * inch, "rootRadius" : 1.6379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.65 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T70 : {
                GearMaterial.ALUMINUM : { "name" : "70t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0172", "teeth" : 70, "tipRadius" : 1.8 * inch, "rootRadius" : 1.6879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.57 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "text" : [] }
            },
            GearTeeth.T72 : {
                GearMaterial.ALUMINUM : { "name" : "72t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0724", "teeth" : 72, "tipRadius" : 1.85 * inch, "rootRadius" : 1.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T74 : {
                GearMaterial.ALUMINUM : { "name" : "74t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0725", "teeth" : 74, "tipRadius" : 1.9 * inch, "rootRadius" : 1.7879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.43 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T76 : {
                GearMaterial.ALUMINUM : { "name" : "76t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0726", "teeth" : 76, "tipRadius" : 1.95 * inch, "rootRadius" : 1.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.37 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T78 : {
                GearMaterial.ALUMINUM : { "name" : "78t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0727", "teeth" : 78, "tipRadius" : 2 * inch, "rootRadius" : 1.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.31 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T80 : {
                GearMaterial.ALUMINUM : { "name" : "80t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0728", "teeth" : 80, "tipRadius" : 2.05 * inch, "rootRadius" : 1.9379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T82 : {
                GearMaterial.ALUMINUM : { "name" : "82t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0729", "teeth" : 82, "tipRadius" : 2.1 * inch, "rootRadius" : 1.9879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.2 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T84 : {
                GearMaterial.ALUMINUM : { "name" : "84t Aluminum Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0730", "teeth" : 84, "tipRadius" : 2.15 * inch, "rootRadius" : 2.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.14 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "text" : [] }
            },
            GearTeeth.T14_CD16_ROUNDED : {
                GearMaterial.STEEL : { "name" : "14t Steel Spur Gear (20 DP, 16t Center Distance, 1/2\" Rounded Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2705", "teeth" : 14, "tipRadius" : 0.4508 * inch, "rootRadius" : 0.3415 * inch, "flankOffset" : 0.0138 * inch, "toothAngle" : 12.86 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.65 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch, "roundedDiameter" : 0.543 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.325 * inch }, "text" : [{ "text" : "14T-20DP", "angle" : 60.72 * degree, "radius" : 0.2976 * inch, "height" : 0.04 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.69 * degree, "radius" : 0.2972 * inch, "height" : 0.0402 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 300.4 * degree, "radius" : 0.2979 * inch, "height" : 0.0404 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T15_CD16_ROUNDED : {
                GearMaterial.STEEL : { "name" : "15t Steel Spur Gear (20 DP, 16t Center Distance, 1/2\" Rounded Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-2706", "teeth" : 15, "tipRadius" : 0.4509 * inch, "rootRadius" : 0.3388 * inch, "flankOffset" : 0.0065 * inch, "toothAngle" : 12 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.65 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch, "roundedDiameter" : 0.543 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.325 * inch }, "text" : [{ "text" : "15T-20DP", "angle" : 60.81 * degree, "radius" : 0.2976 * inch, "height" : 0.04 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.69 * degree, "radius" : 0.2972 * inch, "height" : 0.0402 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "16T-CD", "angle" : 300.4 * degree, "radius" : 0.2979 * inch, "height" : 0.0404 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T16_ROUNDED : {
                GearMaterial.STEEL : { "name" : "16t Steel Spur Gear (20 DP, 1/2\" Rounded Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0290", "teeth" : 16, "tipRadius" : 0.45 * inch, "rootRadius" : 0.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 11.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.65 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch, "roundedDiameter" : 0.543 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0615 * inch, "outerRadius" : 0.325 * inch }, "text" : [{ "text" : "20DP", "angle" : 60.57 * degree, "radius" : 0.2875 * inch, "height" : 0.0404 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "16T", "angle" : 120.26 * degree, "radius" : 0.2874 * inch, "height" : 0.0399 * inch, "z" : 0.248 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.7 * degree, "radius" : 0.2972 * inch, "height" : 0.0402 * inch, "z" : 0.248 * inch, "top" : true }] }
            },
            GearTeeth.T30_POCKETED : {
                GearMaterial.STEEL : { "name" : "30t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0553", "teeth" : 30, "tipRadius" : 0.8 * inch, "rootRadius" : 0.6879 * inch, "flankOffset" : 0 * inch, "toothAngle" : 6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.35 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.225 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T32_POCKETED : {
                GearMaterial.STEEL : { "name" : "32t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0554", "teeth" : 32, "tipRadius" : 0.85 * inch, "rootRadius" : 0.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.62 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0605 * inch, "outerRadius" : 0.35 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.325 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T34_POCKETED : {
                GearMaterial.STEEL : { "name" : "34t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0542", "teeth" : 34, "tipRadius" : 0.9 * inch, "rootRadius" : 0.7879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.503 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.35 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.425 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T36_POCKETED : {
                GearMaterial.STEEL : { "name" : "36t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0555", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.35 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.525 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T38_POCKETED : {
                GearMaterial.STEEL : { "name" : "38t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0556", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.35 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.625 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T40_POCKETED : {
                GearMaterial.STEEL : { "name" : "40t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0177", "teeth" : 40, "tipRadius" : 1.05 * inch, "rootRadius" : 0.9379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.725 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T42_POCKETED : {
                GearMaterial.STEEL : { "name" : "42t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0178", "teeth" : 42, "tipRadius" : 1.1 * inch, "rootRadius" : 0.9879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.29 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.825 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T44_POCKETED : {
                GearMaterial.STEEL : { "name" : "44t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0179", "teeth" : 44, "tipRadius" : 1.15 * inch, "rootRadius" : 1.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.09 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 1.925 * inch, "fillet" : 0.125 * inch }, "text" : [{ "text" : "44T - 20DP", "angle" : 89.77 * degree, "radius" : 0.9302 * inch, "height" : 0.1259 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 271.3 * degree, "radius" : 0.9281 * inch, "height" : 0.1256 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T46_POCKETED : {
                GearMaterial.STEEL : { "name" : "46t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0180", "teeth" : 46, "tipRadius" : 1.2 * inch, "rootRadius" : 1.0879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.91 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.025 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T48_POCKETED : {
                GearMaterial.STEEL : { "name" : "48t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0181", "teeth" : 48, "tipRadius" : 1.25 * inch, "rootRadius" : 1.1379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.75 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.125 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T50_POCKETED : {
                GearMaterial.STEEL : { "name" : "50t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0182", "teeth" : 50, "tipRadius" : 1.3 * inch, "rootRadius" : 1.1879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.6 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.225 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T52_POCKETED : {
                GearMaterial.STEEL : { "name" : "52t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0183", "teeth" : 52, "tipRadius" : 1.35 * inch, "rootRadius" : 1.2379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.46 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.325 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T58_POCKETED : {
                GearMaterial.STEEL : { "name" : "58t Pocketed Steel Spur Gear (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-0186", "teeth" : 58, "tipRadius" : 1.5 * inch, "rootRadius" : 1.3879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.1 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.7 * inch, "hubLength" : 0.4961 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.503 * inch }, "pocket" : { "sides" : 2, "innerDiameter" : 0.7 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.625 * inch, "fillet" : 0.125 * inch }, "text" : [] }
            },
            GearTeeth.T52_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "52t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1143", "teeth" : 52, "tipRadius" : 1.35 * inch, "rootRadius" : 1.2379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.46 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.325 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1143", "text" : [{ "text" : "52T - 20DP", "angle" : 89.76 * degree, "radius" : 1.1674 * inch, "height" : 0.0939 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.76 * degree, "radius" : 1.1664 * inch, "height" : 0.0941 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T54_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "54t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1144", "teeth" : 54, "tipRadius" : 1.4 * inch, "rootRadius" : 1.2879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.33 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.425 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1144", "text" : [{ "text" : "WCP", "angle" : 180.98 * degree, "radius" : 1.1801 * inch, "height" : 0.1268 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "54T - 20DP", "angle" : 359.74 * degree, "radius" : 1.1802 * inch, "height" : 0.1251 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T56_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "56t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1145", "teeth" : 56, "tipRadius" : 1.45 * inch, "rootRadius" : 1.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.21 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.525 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1145", "text" : [{ "text" : "56T - 20DP", "angle" : 89.72 * degree, "radius" : 1.2302 * inch, "height" : 0.1261 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.97 * degree, "radius" : 1.2288 * inch, "height" : 0.1252 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T58_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "58t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1146", "teeth" : 58, "tipRadius" : 1.5 * inch, "rootRadius" : 1.3879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.1 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.625 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1146", "text" : [{ "text" : "WCP", "angle" : 180.94 * degree, "radius" : 1.2788 * inch, "height" : 0.1261 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "58T - 20DP", "angle" : 359.71 * degree, "radius" : 1.2804 * inch, "height" : 0.1257 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T60_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "60t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1147", "teeth" : 60, "tipRadius" : 1.55 * inch, "rootRadius" : 1.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.725 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1147", "text" : [{ "text" : "60T - 20DP", "angle" : 89.74 * degree, "radius" : 1.3303 * inch, "height" : 0.1254 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.9 * degree, "radius" : 1.3289 * inch, "height" : 0.1259 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T62_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "62t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1148", "teeth" : 62, "tipRadius" : 1.6 * inch, "rootRadius" : 1.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.9 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.825 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1148", "text" : [{ "text" : "WCP", "angle" : 180.86 * degree, "radius" : 1.379 * inch, "height" : 0.1258 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "62T - 20DP", "angle" : 359.75 * degree, "radius" : 1.3803 * inch, "height" : 0.1255 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T64_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "64t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1149", "teeth" : 64, "tipRadius" : 1.65 * inch, "rootRadius" : 1.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.81 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.925 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1147", "text" : [{ "text" : "64T - 20DP", "angle" : 89.81 * degree, "radius" : 1.4303 * inch, "height" : 0.1254 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.83 * degree, "radius" : 1.429 * inch, "height" : 0.1257 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T66_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "66t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1430", "teeth" : 66, "tipRadius" : 1.7 * inch, "rootRadius" : 1.5879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.73 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.025 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1430", "text" : [{ "text" : "WCP", "angle" : 180.82 * degree, "radius" : 1.4783 * inch, "height" : 0.1256 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "66T - 20DP", "angle" : 359.77 * degree, "radius" : 1.4806 * inch, "height" : 0.1259 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T68_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "68t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1431", "teeth" : 68, "tipRadius" : 1.75 * inch, "rootRadius" : 1.6379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.65 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.125 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1431", "text" : [{ "text" : "68T - 20DP", "angle" : 89.76 * degree, "radius" : 1.5308 * inch, "height" : 0.1251 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.79 * degree, "radius" : 1.5286 * inch, "height" : 0.1255 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T70_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "70t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1432", "teeth" : 70, "tipRadius" : 1.8 * inch, "rootRadius" : 1.6879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.57 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.225 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1432", "text" : [{ "text" : "WCP", "angle" : 180.76 * degree, "radius" : 1.5783 * inch, "height" : 0.1256 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "70T - 20DP", "angle" : 359.74 * degree, "radius" : 1.5806 * inch, "height" : 0.1248 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T72_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "72t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1433", "teeth" : 72, "tipRadius" : 1.85 * inch, "rootRadius" : 1.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.5 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.325 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1433", "text" : [{ "text" : "72T - 20DP", "angle" : 89.76 * degree, "radius" : 1.631 * inch, "height" : 0.1256 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.73 * degree, "radius" : 1.6288 * inch, "height" : 0.1254 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T74_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "74t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1434", "teeth" : 74, "tipRadius" : 1.9 * inch, "rootRadius" : 1.7879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.43 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.425 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1432", "text" : [{ "text" : "WCP", "angle" : 180.71 * degree, "radius" : 1.6788 * inch, "height" : 0.1253 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "74T - 20DP", "angle" : 359.8 * degree, "radius" : 1.681 * inch, "height" : 0.1255 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T76_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "76t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1435", "teeth" : 76, "tipRadius" : 1.95 * inch, "rootRadius" : 1.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.37 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.525 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1433", "text" : [{ "text" : "76T - 20DP", "angle" : 89.78 * degree, "radius" : 1.7309 * inch, "height" : 0.1257 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.69 * degree, "radius" : 1.7288 * inch, "height" : 0.1252 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T78_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "78t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1436", "teeth" : 78, "tipRadius" : 2 * inch, "rootRadius" : 1.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.31 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.625 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1432", "text" : [{ "text" : "WCP", "angle" : 180.67 * degree, "radius" : 1.7789 * inch, "height" : 0.1252 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "78T - 20DP", "angle" : 359.77 * degree, "radius" : 1.7814 * inch, "height" : 0.1253 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T80_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "80t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1437", "teeth" : 80, "tipRadius" : 2.05 * inch, "rootRadius" : 1.9379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.25 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.725 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1433", "text" : [{ "text" : "80T - 20DP", "angle" : 89.79 * degree, "radius" : 1.8312 * inch, "height" : 0.1236 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.65 * degree, "radius" : 1.8287 * inch, "height" : 0.1252 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T82_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "82t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1438", "teeth" : 82, "tipRadius" : 2.1 * inch, "rootRadius" : 1.9879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.2 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 0 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.825 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1432", "text" : [{ "text" : "WCP", "angle" : 180.64 * degree, "radius" : 1.8789 * inch, "height" : 0.126 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "82T - 20DP", "angle" : 359.8 * degree, "radius" : 1.8815 * inch, "height" : 0.1252 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T84_POCKETED_MOTION_X : {
                GearMaterial.STEEL : { "name" : "84t Pocketed Steel Spur Gear with MotionX (20 DP, 1/2\" Hex Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1439", "teeth" : 84, "tipRadius" : 2.15 * inch, "rootRadius" : 2.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.14 * degree, "faceWidth" : 0.375 * inch, "hubDiameter" : 0.75 * inch, "hubLength" : 0.498 * inch, "bore" : { "angle" : 30 * degree, "across" : 0.502 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0615 * inch, "outerRadius" : 0.375 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 0.75 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.925 * inch, "fillet" : 0.125 * inch }, "motionX" : "WCP-1433", "text" : [{ "text" : "84T - 20DP", "angle" : 89.85 * degree, "radius" : 1.9314 * inch, "height" : 0.1251 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 270.61 * degree, "radius" : 1.929 * inch, "height" : 0.1252 * inch, "z" : -0.1865 * inch, "top" : false }] }
            }
        },
        GearBore.HXL : {
            GearTeeth.T32 : {
                GearMaterial.ALUMINUM : { "name" : "32t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1936", "teeth" : 32, "tipRadius" : 0.85 * inch, "rootRadius" : 0.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.62 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.7532 * inch }, "text" : [{ "text" : "20DP", "angle" : 76.17 * degree, "radius" : 0.6458 * inch, "height" : 0.0634 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "32T", "angle" : 104.33 * degree, "radius" : 0.6445 * inch, "height" : 0.0641 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.08 * degree, "radius" : 0.6278 * inch, "height" : 0.0642 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "32t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1963", "teeth" : 32, "tipRadius" : 0.85 * inch, "rootRadius" : 0.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.62 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.7532 * inch }, "text" : [{ "text" : "20DP", "angle" : 76.22 * degree, "radius" : 0.6473 * inch, "height" : 0.066 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "32T", "angle" : 104.3 * degree, "radius" : 0.6459 * inch, "height" : 0.0667 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.04 * degree, "radius" : 0.6294 * inch, "height" : 0.0671 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T34 : {
                GearMaterial.ALUMINUM : { "name" : "34t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1937", "teeth" : 34, "tipRadius" : 0.9 * inch, "rootRadius" : 0.7879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.29 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8035 * inch }, "text" : [{ "text" : "34T", "angle" : 14.94 * degree, "radius" : 0.6981 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.67 * degree, "radius" : 0.6976 * inch, "height" : 0.0906 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 341.51 * degree, "radius" : 0.6983 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "34t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1964", "teeth" : 34, "tipRadius" : 0.9 * inch, "rootRadius" : 0.7879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 5.29 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8035 * inch }, "text" : [{ "text" : "34T", "angle" : 14.94 * degree, "radius" : 0.6981 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.67 * degree, "radius" : 0.6976 * inch, "height" : 0.0906 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 341.51 * degree, "radius" : 0.6983 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T36 : {
                GearMaterial.ALUMINUM : { "name" : "36t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1938", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.8537 * inch }, "text" : [{ "text" : "20DP", "angle" : 72.82 * degree, "radius" : 0.7482 * inch, "height" : 0.0915 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "36T", "angle" : 104.04 * degree, "radius" : 0.7482 * inch, "height" : 0.0928 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.77 * degree, "radius" : 0.7476 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "36t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1965", "teeth" : 36, "tipRadius" : 0.95 * inch, "rootRadius" : 0.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 5 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.8537 * inch }, "text" : [{ "text" : "20DP", "angle" : 72.82 * degree, "radius" : 0.7482 * inch, "height" : 0.0915 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "36T", "angle" : 104.04 * degree, "radius" : 0.7482 * inch, "height" : 0.0928 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.76 * degree, "radius" : 0.7476 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T38 : {
                GearMaterial.ALUMINUM : { "name" : "38t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1939", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.9039 * inch }, "text" : [{ "text" : "38T", "angle" : 13.1 * degree, "radius" : 0.798 * inch, "height" : 0.0924 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.82 * degree, "radius" : 0.7977 * inch, "height" : 0.0914 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 343.96 * degree, "radius" : 0.7983 * inch, "height" : 0.0914 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "38t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1966", "teeth" : 38, "tipRadius" : 1 * inch, "rootRadius" : 0.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 4.74 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.9039 * inch }, "text" : [{ "text" : "38T", "angle" : 13.1 * degree, "radius" : 0.798 * inch, "height" : 0.0924 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.82 * degree, "radius" : 0.7977 * inch, "height" : 0.0914 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 343.96 * degree, "radius" : 0.7983 * inch, "height" : 0.0914 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T40 : {
                GearMaterial.ALUMINUM : { "name" : "40t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1940", "teeth" : 40, "tipRadius" : 1.05 * inch, "rootRadius" : 0.9379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.5 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.9541 * inch }, "text" : [{ "text" : "20DP", "angle" : 74.95 * degree, "radius" : 0.8483 * inch, "height" : 0.0915 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "40T", "angle" : 102.08 * degree, "radius" : 0.848 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.91 * degree, "radius" : 0.8477 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "40t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1967", "teeth" : 40, "tipRadius" : 1.05 * inch, "rootRadius" : 0.9379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.5 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.9541 * inch }, "text" : [{ "text" : "20DP", "angle" : 74.95 * degree, "radius" : 0.8483 * inch, "height" : 0.0915 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "40T", "angle" : 102.08 * degree, "radius" : 0.848 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.91 * degree, "radius" : 0.8477 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T42 : {
                GearMaterial.ALUMINUM : { "name" : "42t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1941", "teeth" : 42, "tipRadius" : 1.1 * inch, "rootRadius" : 0.9879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.29 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 1.0043 * inch }, "text" : [{ "text" : "42T", "angle" : 11.42 * degree, "radius" : 0.8986 * inch, "height" : 0.0904 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.97 * degree, "radius" : 0.8978 * inch, "height" : 0.0912 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 345.84 * degree, "radius" : 0.8983 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "42t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1968", "teeth" : 42, "tipRadius" : 1.1 * inch, "rootRadius" : 0.9879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.29 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 1.0043 * inch }, "text" : [{ "text" : "42T", "angle" : 11.42 * degree, "radius" : 0.8986 * inch, "height" : 0.0904 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.97 * degree, "radius" : 0.8978 * inch, "height" : 0.0912 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 345.84 * degree, "radius" : 0.8983 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T44 : {
                GearMaterial.ALUMINUM : { "name" : "44t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1942", "teeth" : 44, "tipRadius" : 1.15 * inch, "rootRadius" : 1.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.09 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 1.0545 * inch }, "text" : [{ "text" : "20DP", "angle" : 76.62 * degree, "radius" : 0.9483 * inch, "height" : 0.0912 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "44T", "angle" : 100.61 * degree, "radius" : 0.9486 * inch, "height" : 0.09 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.03 * degree, "radius" : 0.9478 * inch, "height" : 0.0911 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "44t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1969", "teeth" : 44, "tipRadius" : 1.15 * inch, "rootRadius" : 1.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 4.09 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 1.0545 * inch }, "text" : [{ "text" : "20DP", "angle" : 76.62 * degree, "radius" : 0.9483 * inch, "height" : 0.0912 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "44T", "angle" : 100.61 * degree, "radius" : 0.9486 * inch, "height" : 0.09 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.03 * degree, "radius" : 0.9478 * inch, "height" : 0.0911 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T46 : {
                GearMaterial.ALUMINUM : { "name" : "46t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1943", "teeth" : 46, "tipRadius" : 1.2 * inch, "rootRadius" : 1.0879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.91 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 1.1048 * inch }, "text" : [{ "text" : "46T", "angle" : 10.18 * degree, "radius" : 0.998 * inch, "height" : 0.091 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.08 * degree, "radius" : 0.9978 * inch, "height" : 0.091 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 347.33 * degree, "radius" : 0.9983 * inch, "height" : 0.0912 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "46t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1970", "teeth" : 46, "tipRadius" : 1.2 * inch, "rootRadius" : 1.0879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.91 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.025 * inch, "fillet" : 0.1 * inch }, "text" : [{ "text" : "46T - 20DP", "angle" : 0.25 * degree, "radius" : 0.9984 * inch, "height" : 0.0908 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.08 * degree, "radius" : 0.9978 * inch, "height" : 0.091 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T48 : {
                GearMaterial.ALUMINUM : { "name" : "48t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1944", "teeth" : 48, "tipRadius" : 1.25 * inch, "rootRadius" : 1.1379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.75 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 1.155 * inch }, "text" : [{ "text" : "20DP", "angle" : 77.96 * degree, "radius" : 1.0483 * inch, "height" : 0.0912 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "48T", "angle" : 99.66 * degree, "radius" : 1.048 * inch, "height" : 0.091 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.13 * degree, "radius" : 1.0478 * inch, "height" : 0.0909 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "48t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1971", "teeth" : 48, "tipRadius" : 1.25 * inch, "rootRadius" : 1.1379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.75 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0313 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.125 * inch, "fillet" : 0.1 * inch }, "text" : [{ "text" : "48T - 20DP", "angle" : 90.22 * degree, "radius" : 1.0484 * inch, "height" : 0.0909 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.13 * degree, "radius" : 1.0478 * inch, "height" : 0.0909 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T50 : {
                GearMaterial.ALUMINUM : { "name" : "50t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1945", "teeth" : 50, "tipRadius" : 1.3 * inch, "rootRadius" : 1.1879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.6 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 360 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 1.2052 * inch }, "text" : [{ "text" : "50T", "angle" : 9.38 * degree, "radius" : 1.0987 * inch, "height" : 0.0916 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.17 * degree, "radius" : 1.0979 * inch, "height" : 0.0909 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "20DP", "angle" : 348.51 * degree, "radius" : 1.098 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "50t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1972", "teeth" : 50, "tipRadius" : 1.3 * inch, "rootRadius" : 1.1879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.6 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.225 * inch, "fillet" : 0.1 * inch }, "text" : [{ "text" : "50T - 20DP", "angle" : 0.29 * degree, "radius" : 1.0984 * inch, "height" : 0.0913 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.17 * degree, "radius" : 1.0979 * inch, "height" : 0.0908 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T52 : {
                GearMaterial.ALUMINUM : { "name" : "52t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1946", "teeth" : 52, "tipRadius" : 1.35 * inch, "rootRadius" : 1.2379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.46 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1946", "text" : [{ "text" : "20DP", "angle" : 65.74 * degree, "radius" : 0.7509 * inch, "height" : 0.1306 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "52T", "angle" : 109.68 * degree, "radius" : 0.7508 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.18 * degree, "radius" : 0.7496 * inch, "height" : 0.1323 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "52t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1973", "teeth" : 52, "tipRadius" : 1.35 * inch, "rootRadius" : 1.2379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.46 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.325 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1973", "text" : [{ "text" : "52T - 20DP", "angle" : 90.65 * degree, "radius" : 0.751 * inch, "height" : 0.1319 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.2 * degree, "radius" : 0.7496 * inch, "height" : 0.1323 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T54 : {
                GearMaterial.ALUMINUM : { "name" : "54t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1947", "teeth" : 54, "tipRadius" : 1.4 * inch, "rootRadius" : 1.2879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.33 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0313 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1947", "text" : [{ "text" : "WCP", "angle" : 181.12 * degree, "radius" : 1.1771 * inch, "height" : 0.1318 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "54T - 20DP", "angle" : 359.67 * degree, "radius" : 1.1783 * inch, "height" : 0.1304 * inch, "z" : -0.1865 * inch, "top" : false }] },
                GearMaterial.STEEL : { "name" : "54t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1974", "teeth" : 54, "tipRadius" : 1.4 * inch, "rootRadius" : 1.2879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.33 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.425 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1974", "text" : [{ "text" : "WCP", "angle" : 181.12 * degree, "radius" : 1.1771 * inch, "height" : 0.1318 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "54T - 20DP", "angle" : 359.67 * degree, "radius" : 1.1783 * inch, "height" : 0.1304 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T56 : {
                GearMaterial.ALUMINUM : { "name" : "56t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1948", "teeth" : 56, "tipRadius" : 1.45 * inch, "rootRadius" : 1.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.21 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1948", "text" : [{ "text" : "56T - 20DP", "angle" : 89.62 * degree, "radius" : 1.2283 * inch, "height" : 0.1305 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 271.09 * degree, "radius" : 1.2272 * inch, "height" : 0.1319 * inch, "z" : -0.1865 * inch, "top" : false }] },
                GearMaterial.STEEL : { "name" : "56t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1975", "teeth" : 56, "tipRadius" : 1.45 * inch, "rootRadius" : 1.3379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3.21 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : true, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.525 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1975", "text" : [{ "text" : "56T - 20DP", "angle" : 89.63 * degree, "radius" : 1.2283 * inch, "height" : 0.1312 * inch, "z" : -0.1865 * inch, "top" : false }, { "text" : "WCP", "angle" : 271.08 * degree, "radius" : 1.2271 * inch, "height" : 0.1317 * inch, "z" : -0.1865 * inch, "top" : false }] }
            },
            GearTeeth.T58 : {
                GearMaterial.ALUMINUM : { "name" : "58t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1949", "teeth" : 58, "tipRadius" : 1.5 * inch, "rootRadius" : 1.3879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.1 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1949", "text" : [{ "text" : "58T - 20DP", "angle" : 0.35 * degree, "radius" : 1.2783 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.95 * degree, "radius" : 1.2773 * inch, "height" : 0.1317 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "58t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1976", "teeth" : 58, "tipRadius" : 1.5 * inch, "rootRadius" : 1.3879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 3.1 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.625 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1976", "text" : [{ "text" : "58T - 20DP", "angle" : 0.35 * degree, "radius" : 1.2783 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 178.97 * degree, "radius" : 1.2771 * inch, "height" : 0.1316 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T60 : {
                GearMaterial.ALUMINUM : { "name" : "60t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1950", "teeth" : 60, "tipRadius" : 1.55 * inch, "rootRadius" : 1.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0325 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1950", "text" : [{ "text" : "60T - 20DP", "angle" : 90.32 * degree, "radius" : 1.3283 * inch, "height" : 0.1325 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 268.99 * degree, "radius" : 1.3273 * inch, "height" : 0.1316 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "60t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1977", "teeth" : 60, "tipRadius" : 1.55 * inch, "rootRadius" : 1.4379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 3 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.725 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1977", "text" : [{ "text" : "60T - 20DP", "angle" : 90.32 * degree, "radius" : 1.3283 * inch, "height" : 0.1325 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.01 * degree, "radius" : 1.3272 * inch, "height" : 0.1315 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T62 : {
                GearMaterial.ALUMINUM : { "name" : "62t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1951", "teeth" : 62, "tipRadius" : 1.6 * inch, "rootRadius" : 1.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.9 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1949", "text" : [{ "text" : "62T - 20DP", "angle" : 0.33 * degree, "radius" : 1.3784 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.03 * degree, "radius" : 1.3774 * inch, "height" : 0.1316 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "62t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1978", "teeth" : 62, "tipRadius" : 1.6 * inch, "rootRadius" : 1.4879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.9 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.825 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1976", "text" : [{ "text" : "62T - 20DP", "angle" : 0.33 * degree, "radius" : 1.3784 * inch, "height" : 0.1317 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.05 * degree, "radius" : 1.3772 * inch, "height" : 0.1314 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T64 : {
                GearMaterial.ALUMINUM : { "name" : "64t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1952", "teeth" : 64, "tipRadius" : 1.65 * inch, "rootRadius" : 1.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.81 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1950", "text" : [{ "text" : "64T - 20DP", "angle" : 90.25 * degree, "radius" : 1.4281 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.07 * degree, "radius" : 1.4274 * inch, "height" : 0.1314 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "64t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1979", "teeth" : 64, "tipRadius" : 1.65 * inch, "rootRadius" : 1.5379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.81 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 2.925 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1977", "text" : [{ "text" : "64T - 20DP", "angle" : 90.25 * degree, "radius" : 1.4283 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.08 * degree, "radius" : 1.4272 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T66 : {
                GearMaterial.ALUMINUM : { "name" : "66t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1953", "teeth" : 66, "tipRadius" : 1.7 * inch, "rootRadius" : 1.5879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.73 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1953", "text" : [{ "text" : "66T - 20DP", "angle" : 0.29 * degree, "radius" : 1.4782 * inch, "height" : 0.1321 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.1 * degree, "radius" : 1.4775 * inch, "height" : 0.1314 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "66t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1980", "teeth" : 66, "tipRadius" : 1.7 * inch, "rootRadius" : 1.5879 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.73 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0313 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.025 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1980", "text" : [{ "text" : "66T - 20DP", "angle" : 0.29 * degree, "radius" : 1.4782 * inch, "height" : 0.1321 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.11 * degree, "radius" : 1.4773 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T68 : {
                GearMaterial.ALUMINUM : { "name" : "68t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1954", "teeth" : 68, "tipRadius" : 1.75 * inch, "rootRadius" : 1.6379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.65 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1954", "text" : [{ "text" : "68T - 20DP", "angle" : 90.28 * degree, "radius" : 1.5286 * inch, "height" : 0.1321 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.14 * degree, "radius" : 1.5275 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "68t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1981", "teeth" : 68, "tipRadius" : 1.75 * inch, "rootRadius" : 1.6379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.65 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.125 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1981", "text" : [{ "text" : "68T - 20DP", "angle" : 90.27 * degree, "radius" : 1.5283 * inch, "height" : 0.1321 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.15 * degree, "radius" : 1.5273 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T70 : {
                GearMaterial.ALUMINUM : { "name" : "70t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1955", "teeth" : 70, "tipRadius" : 1.8 * inch, "rootRadius" : 1.6879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.57 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1953", "text" : [{ "text" : "70T - 20DP", "angle" : 0.28 * degree, "radius" : 1.5782 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.16 * degree, "radius" : 1.5775 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "70t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1982", "teeth" : 70, "tipRadius" : 1.8 * inch, "rootRadius" : 1.6879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.57 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0313 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.225 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1982", "text" : [{ "text" : "70T - 20DP", "angle" : 0.27 * degree, "radius" : 1.5783 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.17 * degree, "radius" : 1.5774 * inch, "height" : 0.1311 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T72 : {
                GearMaterial.ALUMINUM : { "name" : "72t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1956", "teeth" : 72, "tipRadius" : 1.85 * inch, "rootRadius" : 1.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.5 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1954", "text" : [{ "text" : "72T - 20DP", "angle" : 90.28 * degree, "radius" : 1.6283 * inch, "height" : 0.1303 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.2 * degree, "radius" : 1.6275 * inch, "height" : 0.1311 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "72t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1983", "teeth" : 72, "tipRadius" : 1.85 * inch, "rootRadius" : 1.7379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.5 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.325 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1981", "text" : [{ "text" : "72T - 20DP", "angle" : 90.28 * degree, "radius" : 1.6283 * inch, "height" : 0.1303 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.2 * degree, "radius" : 1.6274 * inch, "height" : 0.1311 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T74 : {
                GearMaterial.ALUMINUM : { "name" : "74t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1957", "teeth" : 74, "tipRadius" : 1.9 * inch, "rootRadius" : 1.7879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.43 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1953", "text" : [{ "text" : "74T - 20DP", "angle" : 0.21 * degree, "radius" : 1.6783 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.21 * degree, "radius" : 1.6776 * inch, "height" : 0.1311 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "74t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1984", "teeth" : 74, "tipRadius" : 1.9 * inch, "rootRadius" : 1.7879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.43 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.425 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1984", "text" : [{ "text" : "74T - 20DP", "angle" : 0.21 * degree, "radius" : 1.6783 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.23 * degree, "radius" : 1.6774 * inch, "height" : 0.131 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T76 : {
                GearMaterial.ALUMINUM : { "name" : "76t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1958", "teeth" : 76, "tipRadius" : 1.95 * inch, "rootRadius" : 1.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.37 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1954", "text" : [{ "text" : "76T - 20DP", "angle" : 90.25 * degree, "radius" : 1.7284 * inch, "height" : 0.1316 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.25 * degree, "radius" : 1.7273 * inch, "height" : 0.1308 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "76t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1985", "teeth" : 76, "tipRadius" : 1.95 * inch, "rootRadius" : 1.8379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.37 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.525 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1981", "text" : [{ "text" : "76T - 20DP", "angle" : 90.25 * degree, "radius" : 1.7283 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.25 * degree, "radius" : 1.7274 * inch, "height" : 0.131 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T78 : {
                GearMaterial.ALUMINUM : { "name" : "78t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1959", "teeth" : 78, "tipRadius" : 2 * inch, "rootRadius" : 1.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.31 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1953", "text" : [{ "text" : "78T - 20DP", "angle" : 0.23 * degree, "radius" : 1.7779 * inch, "height" : 0.1318 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.26 * degree, "radius" : 1.7776 * inch, "height" : 0.1312 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "78t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1986", "teeth" : 78, "tipRadius" : 2 * inch, "rootRadius" : 1.8879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.31 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.625 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1984", "text" : [{ "text" : "78T - 20DP", "angle" : 0.24 * degree, "radius" : 1.7783 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.27 * degree, "radius" : 1.7775 * inch, "height" : 0.1309 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T80 : {
                GearMaterial.ALUMINUM : { "name" : "80t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1960", "teeth" : 80, "tipRadius" : 2.05 * inch, "rootRadius" : 1.9379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.25 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0313 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1954", "text" : [{ "text" : "80T - 20DP", "angle" : 90.23 * degree, "radius" : 1.8281 * inch, "height" : 0.1323 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.29 * degree, "radius" : 1.8276 * inch, "height" : 0.131 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "80t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1987", "teeth" : 80, "tipRadius" : 2.05 * inch, "rootRadius" : 1.9379 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.25 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.725 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1981", "text" : [{ "text" : "80T - 20DP", "angle" : 90.23 * degree, "radius" : 1.8283 * inch, "height" : 0.132 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.29 * degree, "radius" : 1.8275 * inch, "height" : 0.1309 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T82 : {
                GearMaterial.ALUMINUM : { "name" : "82t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1961", "teeth" : 82, "tipRadius" : 2.1 * inch, "rootRadius" : 1.9879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.2 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1953", "text" : [{ "text" : "82T - 20DP", "angle" : 0.23 * degree, "radius" : 1.8785 * inch, "height" : 0.1322 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.3 * degree, "radius" : 1.8776 * inch, "height" : 0.1311 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "82t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1988", "teeth" : 82, "tipRadius" : 2.1 * inch, "rootRadius" : 1.9879 * inch, "flankOffset" : -0.0014 * inch, "toothAngle" : 2.2 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 30 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 0 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.825 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1984", "text" : [{ "text" : "82T - 20DP", "angle" : 0.23 * degree, "radius" : 1.8783 * inch, "height" : 0.1314 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 179.31 * degree, "radius" : 1.8776 * inch, "height" : 0.1308 * inch, "z" : 0.1865 * inch, "top" : true }] }
            },
            GearTeeth.T84 : {
                GearMaterial.ALUMINUM : { "name" : "84t Aluminum Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1962", "teeth" : 84, "tipRadius" : 2.15 * inch, "rootRadius" : 2.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.14 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : true, "depth" : 0.0312 * inch, "outerRadius" : 0.8943 * inch }, "motionX" : "WCP-1954", "text" : [{ "text" : "84T - 20DP", "angle" : 90.19 * degree, "radius" : 1.9286 * inch, "height" : 0.1317 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.32 * degree, "radius" : 1.9276 * inch, "height" : 0.1313 * inch, "z" : 0.1865 * inch, "top" : true }] },
                GearMaterial.STEEL : { "name" : "84t Steel Spur Gear (20 DP, HXL Bore)", "vendor" : "West Coast Products", "partNumber" : "WCP-1989", "teeth" : 84, "tipRadius" : 2.15 * inch, "rootRadius" : 2.0379 * inch, "flankOffset" : -0.0015 * inch, "toothAngle" : 2.14 * degree, "faceWidth" : 0.375 * inch, "bore" : { "angle" : 0 * degree, "across" : 1.1245 * inch }, "notch" : { "angle" : 90 * degree, "top" : false, "depth" : 0.0312 * inch, "outerRadius" : 0.7289 * inch }, "pocket" : { "sides" : 1, "opensUp" : false, "innerDiameter" : 1.5 * inch, "web" : 0.09 * inch, "outerDiameter" : 3.925 * inch, "fillet" : 0.1 * inch }, "motionX" : "WCP-1981", "text" : [{ "text" : "84T - 20DP", "angle" : 90.18 * degree, "radius" : 1.9283 * inch, "height" : 0.1314 * inch, "z" : 0.1865 * inch, "top" : true }, { "text" : "WCP", "angle" : 269.33 * degree, "radius" : 1.9275 * inch, "height" : 0.1308 * inch, "z" : 0.1865 * inch, "top" : true }] }
            }
        }
    }
};
