FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

/**
 * Wire types and their sizes. It queries nothing, so the evaluator can run it.
 */

export enum WireType
{
    annotation { "Name" : "CAN" }
    CAN,
    annotation { "Name" : "Power" }
    POWER,
    annotation { "Name" : "Battery power" }
    BATTERY,
    annotation { "Name" : "Ethernet" }
    ETHERNET
}

export enum WireGauge
{
    annotation { "Name" : "Wire type's default" }
    DEFAULT,
    annotation { "Name" : "4 AWG" }
    AWG4,
    annotation { "Name" : "6 AWG" }
    AWG6,
    annotation { "Name" : "8 AWG" }
    AWG8,
    annotation { "Name" : "10 AWG" }
    AWG10,
    annotation { "Name" : "12 AWG" }
    AWG12,
    annotation { "Name" : "14 AWG" }
    AWG14,
    annotation { "Name" : "16 AWG" }
    AWG16,
    annotation { "Name" : "18 AWG" }
    AWG18,
    annotation { "Name" : "20 AWG" }
    AWG20,
    annotation { "Name" : "22 AWG" }
    AWG22,
    annotation { "Name" : "24 AWG" }
    AWG24
}

/**
 * Each gauge's AWG number, and its insulated diameter. The diameters are placeholders, typical of silicone-insulated
 * wire, not from a datasheet.
 */
export const GAUGES = {
        WireGauge.AWG4 : { "awg" : 4, "insulatedDiameter" : 8.8 * millimeter },
        WireGauge.AWG6 : { "awg" : 6, "insulatedDiameter" : 7.5 * millimeter },
        WireGauge.AWG8 : { "awg" : 8, "insulatedDiameter" : 5.8 * millimeter },
        WireGauge.AWG10 : { "awg" : 10, "insulatedDiameter" : 4.3 * millimeter },
        WireGauge.AWG12 : { "awg" : 12, "insulatedDiameter" : 3.5 * millimeter },
        WireGauge.AWG14 : { "awg" : 14, "insulatedDiameter" : 3 * millimeter },
        WireGauge.AWG16 : { "awg" : 16, "insulatedDiameter" : 2.4 * millimeter },
        WireGauge.AWG18 : { "awg" : 18, "insulatedDiameter" : 2 * millimeter },
        WireGauge.AWG20 : { "awg" : 20, "insulatedDiameter" : 1.7 * millimeter },
        WireGauge.AWG22 : { "awg" : 22, "insulatedDiameter" : 1.5 * millimeter },
        WireGauge.AWG24 : { "awg" : 24, "insulatedDiameter" : 1.3 * millimeter }
    };

export const COPPER_DENSITY = 8.96 * gram / centimeter ^ 3;
// A placeholder, typical of silicone rubber
export const INSULATION_DENSITY = 1.2 * gram / centimeter ^ 3;

/**
 * A bare conductor's diameter, by the AWG definition: 0.005 in. at 36 AWG, 92 times that at 0000 AWG, geometrically
 * in between.
 */
export function awgDiameter(gaugeNumber is number) returns ValueWithUnits
{
    return 0.005 * inch * 92 ^ ((36 - gaugeNumber) / 39);
}

/**
 * The mass of a length of one insulated conductor: its copper and its insulation.
 */
export function conductorLinearDensity(gaugeNumber is number, insulatedDiameter is ValueWithUnits) returns ValueWithUnits
{
    const copper = PI * (awgDiameter(gaugeNumber) / 2) ^ 2;
    const insulation = PI * (insulatedDiameter / 2) ^ 2 - copper;
    return copper * COPPER_DENSITY + insulation * INSULATION_DENSITY;
}

/**
 * A wire type's cable, at its gauge.
 *
 * @param value {{
 *      @field name {string} : What wire parts are named with.
 *      @field gauge {string} : @optional Its gauge's name (`"12 AWG"`), for the wire table; none for a cable sold whole.
 *      @field conductorDiameter {ValueWithUnits} : Each conductor's diameter, over its insulation.
 *      @field colors {array} : One `Color` per conductor: one for a round cable, two for a pair.
 *      @field bendRadius {ValueWithUnits} : The minimum bend radius of the cable's centerline.
 *      @field linearDensity {ValueWithUnits} : The whole cable's mass per length.
 * }}
 */
export type WireSpec typecheck canBeWireSpec;

export predicate canBeWireSpec(value)
{
    value is map;
    value.name is string;
    value.gauge == undefined || value.gauge is string;
    isLength(value.conductorDiameter);
    value.colors is array;
    size(value.colors) == 1 || size(value.colors) == 2;
    isLength(value.bendRadius);
    value.linearDensity is ValueWithUnits;
}

export const CAN_YELLOW = color(240 / 255, 200 / 255, 30 / 255);
export const CAN_GREEN = color(40 / 255, 160 / 255, 70 / 255);
export const WIRE_RED = color(200 / 255, 30 / 255, 30 / 255);
export const WIRE_BLACK = color(40 / 255, 40 / 255, 40 / 255);
export const ETHERNET_BLUE = color(40 / 255, 90 / 255, 200 / 255);

/**
 * Each wire type: its conductors' colors, its default gauge (none for Ethernet, a cable sold whole, with its own size
 * and mass), and its minimum bend radius in conductor diameters. Bend ratios and Ethernet's size and mass are
 * placeholders.
 */
export const WIRE_TYPES = {
        WireType.CAN : { "name" : "CAN", "colors" : [CAN_YELLOW, CAN_GREEN], "gauge" : WireGauge.AWG22, "bendRatio" : 5 },
        WireType.POWER : { "name" : "Power", "colors" : [WIRE_RED, WIRE_BLACK], "gauge" : WireGauge.AWG12, "bendRatio" : 5 },
        WireType.BATTERY : { "name" : "Battery power", "colors" : [WIRE_RED, WIRE_BLACK], "gauge" : WireGauge.AWG6, "bendRatio" : 3 },
        WireType.ETHERNET : { "name" : "Ethernet", "colors" : [ETHERNET_BLUE], "conductorDiameter" : 6 * millimeter, "linearDensity" : 40 * gram / meter, "bendRatio" : 4 }
    };

/**
 * Whether a wire type is chosen by gauge: everything but a cable sold whole.
 */
export function hasGauge(wireType is WireType) returns boolean
{
    return WIRE_TYPES[wireType].gauge != undefined;
}

/**
 * A wire type's cable at `gauge` (its own default for `WireGauge.DEFAULT`; ignored for a cable sold whole).
 */
export function wireSpec(wireType is WireType, gauge is WireGauge) returns WireSpec
{
    const wire = WIRE_TYPES[wireType];
    if (wire.gauge == undefined)
    {
        return {
                "name" : wire.name,
                "conductorDiameter" : wire.conductorDiameter,
                "colors" : wire.colors,
                "bendRadius" : wire.conductorDiameter * wire.bendRatio,
                "linearDensity" : wire.linearDensity
            } as WireSpec;
    }
    const chosen = gauge == WireGauge.DEFAULT ? wire.gauge : gauge;
    const gaugeSize = GAUGES[chosen];
    return {
            "name" : wire.name,
            "gauge" : gaugeSize.awg ~ " AWG",
            "conductorDiameter" : gaugeSize.insulatedDiameter,
            "colors" : wire.colors,
            "bendRadius" : gaugeSize.insulatedDiameter * wire.bendRatio,
            "linearDensity" : conductorLinearDensity(gaugeSize.awg, gaugeSize.insulatedDiameter) * size(wire.colors)
        } as WireSpec;
}

export function wireSpec(wireType is WireType) returns WireSpec
{
    return wireSpec(wireType, WireGauge.DEFAULT);
}

/**
 * How far apart a pair's conductors are, center to center: a little less than a diameter, so the two overlap and
 * sweep into one part.
 */
export const PAIR_SPACING_RATIO = 0.9;

/**
 * How far apart a cable's conductors are, center to center: 0 for a round cable.
 */
export function conductorSpacing(spec is WireSpec) returns ValueWithUnits
{
    return size(spec.colors) == 2 ? spec.conductorDiameter * PAIR_SPACING_RATIO : 0 * meter;
}

/**
 * How wide a cable is, lying flat.
 */
export function cableWidth(spec is WireSpec) returns ValueWithUnits
{
    return spec.conductorDiameter + conductorSpacing(spec);
}
