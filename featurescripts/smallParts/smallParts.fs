FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "released/gear/gearCommon.fs", version : "");
import(path : "smallParts/beltParts.fs", version : "");
import(path : "smallParts/deviceParts.fs", version : "");
import(path : "smallParts/pneumaticParts.fs", version : "");
import(path : "smallParts/smallPartShapes.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "smallParts/smallPartTables.gen.fs", version : "");

/**
 * Parts too unlike the library's others to share a set's dimensions, generated for FRCDesignApp, in Part Studios whose
 * configurations set every parameter and offer only what's sold (see smallPartTables.ts).
 *
 * Each is one part, sized from FRCDesignLib's CAD, in millimeters. What turns has its axis on Z.
 */
annotation { "Feature Type Name" : "Small part",
        "Feature Type Description" : "A servo, servo attachment, ratchet or other small part." ~ CREDIT }
export const librarySmallPart = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is SmallPartVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.partType is SmallPartType;
    }
    {
        const choices = resolveChoices(SMALL_PARTS, definition, ["vendor", "partType"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this part, change the type.", ["partType"]);
        }
        const part = choices.made;
        const appearance = switch (part.color) {
                    "BLACK" : BLACK,
                    "PRINTED_GREEN" : PRINTED_GREEN,
                    "REV_ORANGE" : REV_ORANGE,
                    "ZINC_COATED_STEEL" : ZINC_COATED_STEEL
                };
        const built = BUILDERS[part.builder](context, id + "pieces", appearance);
        const body = qCreatedBy(id + "pieces", EntityType.BODY)->qBodyType(BodyType.SOLID);
        if (evaluateQueryCount(context, body) > 1)
        {
            opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
        }
        for (var i, holes in built.holes ?? [])
        {
            markHolesAt(context, id + ("mark" ~ i), body, mapArray(holes.at, start => {
                                "start" : vector(start) * millimeter,
                                "direction" : holes.direction,
                                "length" : holes.length * millimeter,
                                "blind" : holes.blind ?? false,
                                "set" : holes.set
                            }), holes.spec);
        }

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        for (var connector in built.connectors ?? {})
        {
            opMateConnector(context, id + connector.key, {
                        "coordSystem" : coordSystem(vector(connector.value.at) * millimeter, connector.value.xAxis ?? X_DIRECTION, connector.value.zAxis),
                        "owner" : body
                    });
        }

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setSmallPartProperties(context, body, part, appearance);
    });

function setSmallPartProperties(context is Context, body is Query, part is map, appearance is Color)
{
    const partMaterial = switch (part.material) {
                "ALUMINUM" : ALUMINUM,
                "STEEL" : STEEL,
                "ACETAL" : ACETAL,
                "NYLON" : NYLON,
                "PLASTIC" : PLASTIC
            };
    setDescription(context, body, part);
    const properties = {
            PropertyType.NAME : part.name,
            PropertyType.VENDOR : part.vendor,
            PropertyType.PART_NUMBER : part.partNumber,
            PropertyType.MATERIAL : partMaterial,
            PropertyType.MASS_OVERRIDE : part.mass,
            PropertyType.APPEARANCE : appearance
        };
    for (var property in properties)
    {
        if (property.value != undefined)
        {
            setProperty(context, { "entities" : body, "propertyType" : property.key, "value" : property.value });
        }
    }
}

// Each builds its part under `id`, in its `appearance`, and returns its `holes`, to mark, and any `connectors` by id
const BUILDERS = {
        "buildProgrammableServo" : buildProgrammableServo,
        "buildNanoServo" : buildNanoServo,
        "buildServoHorn" : buildServoHorn,
        "buildDoubleServoArm" : buildDoubleServoArm,
        "buildAluminumHexAdapter" : buildAluminumHexAdapter,
        "buildAcetalHexAdapter" : buildAcetalHexAdapter,
        "buildServoGear" : buildServoGear,
        "buildRatchetGear" : buildRatchetGear,
        "buildPawl" : buildPawl,
        "buildLeftChainBracket" : buildLeftChainBracket,
        "buildRightChainBracket" : buildRightChainBracket,
        "buildBeltTensioner" : buildBeltTensioner,
        "buildRollerInsert" : buildRollerInsert,
        "buildBumperStud" : buildBumperStud,
        "buildBumperNut" : buildBumperNut,
        "buildZipTie" : buildZipTie,
        "buildRoundedHexServoShaft" : buildRoundedHexServoShaft,
        "buildSmoothBeltIdler" : buildSmoothBeltIdler,
        "buildToothedBeltIdler" : buildToothedBeltIdler,
        "buildChainIdler" : buildChainIdler,
        "buildBeltClampingBlock9" : buildBeltClampingBlock9,
        "buildBeltClampingBlock18" : buildBeltClampingBlock18,
        "buildOpenLoopTensioner9" : buildOpenLoopTensioner9,
        "buildOpenLoopTensioner18" : buildOpenLoopTensioner18,
        "buildRopePulley1625" : buildRopePulley1625,
        "buildRopePulley2" : buildRopePulley2,
        "buildSnapLatch" : buildSnapLatch,
        "buildBreakerShroud" : buildBreakerShroud,
        "buildBreakerShroudInserts10" : buildBreakerShroudInserts10,
        "buildBreakerShroudInserts14" : buildBreakerShroudInserts14,
        "buildBreakerShroudZipTie" : buildBreakerShroudZipTie,
        "buildLinearActuator50" : buildLinearActuator50,
        "buildLinearActuator100" : buildLinearActuator100,
        "buildLinearActuator140" : buildLinearActuator140,
        "buildAirCylinder05" : buildAirCylinder05,
        "buildAirCylinder2" : buildAirCylinder2,
        "buildAirCylinder4" : buildAirCylinder4,
        "buildAirCylinder6" : buildAirCylinder6,
        "buildAirCylinder7" : buildAirCylinder7,
        "buildAirTank" : buildAirTank,
        "buildCompressor" : buildCompressor
    };

/** Its output's base at the origin, the output up along Z, its case toward +Y. */
const buildProgrammableServo = function(context is Context, id is Id, appearance is Color) returns map
    {
        const TAB_TOP = -10.06;
        const TAB_BOTTOM = -13.06;
        const screws = [[-7.6, -7.45], [7.6, -7.45], [-7.6, 27.55], [7.6, 27.55]];
        const holes = [[-25.4, 0], [-25.4, 12.7], [-25.4, 25.4], [25.4, 0], [25.4, 12.7], [25.4, 25.4]];
        const cornerCuts = mapArray(screws, function(at is array) returns array
            {
                const x = at[0] < 0 ? -10.5 : 5.35;
                const y = at[1] < 0 ? -10.5 : 25.3;
                return rectangle([x, y], [x + 5.15, y + 5.6]);
            });
        buildPiece(context, id + "case", appearance, [
                    [
                        prism(Z_DIRECTION, -40.36, -4.41, [roundedRectangle([-9.9, -9.85], [9.9, 29.95], 0.6)]),
                        // Its bottom cover's lip
                        prism(Z_DIRECTION, -37.56, -33.26, [roundedRectangle([-10.08, -10.02], [10.08, 30.13], 0.6)]),
                        prism(Z_DIRECTION, TAB_BOTTOM, TAB_TOP, [roundedRectangle([-31.75, -6.35], [31.75, 31.75], 6.35)]),
                        // A rib by each hole
                        prism(Y_DIRECTION, -0.8, 0.8, [servoRib()]),
                        prism(Y_DIRECTION, 11.9, 13.5, [servoRib()]),
                        prism(Y_DIRECTION, 24.6, 26.2, [servoRib()])
                    ],
                    [prism(Z_DIRECTION, TAB_BOTTOM - 1, TAB_TOP + 1, circles(holes, 5.105)), prism(Z_DIRECTION, -41, -39.06, cornerCuts)],
                    [
                        prism(Z_DIRECTION, -5, -3.91, [roundedRectangle([-9.3, -9.28], [9.3, 29.38], 0.5)]),
                        prism(Z_DIRECTION, -4.5, -1.26, [roundedRectangle([-8.85, 5], [8.85, 24.16], 0.35)]),
                        cylinder(Z_DIRECTION, [0, 0], 19.2, -4.5, -1.81),
                        turned([0, 0, 0], Z_DIRECTION, [[0, -2], [6.45, -2], [6.45, -0.81], [5.45, -0.81], [5.45, -0.31], [0, -0.31]])
                    ],
                    // For its label
                    [prism(Z_DIRECTION, -1.46, -1, [roundedRectangle([-8, 12.66], [8, 23.16], 0.2)])]
                ], millimeter);
        buildPiece(context, id + "screws", STEEL_GRAY, [[prism(Z_DIRECTION, -40.66, -38.8, circles(screws, 3.9))]], millimeter);
        buildPiece(context, id + "output", STEEL_GRAY, [
                    [cylinder(Z_DIRECTION, [0, 0], 6, -1, 0), prism(Z_DIRECTION, -0.5, 4.15, [uprightHexagon(5)])],
                    [cylinder(Z_DIRECTION, [0, 0], 2.5, -0.9, 5)]
                ], millimeter);
        return {
                "holes" : [
                    { "at" : at(holes, TAB_TOP), "direction" : -Z_DIRECTION, "length" : TAB_TOP - TAB_BOTTOM, "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 5.105 * millimeter }) },
                    { "at" : [[0, 0, 4.15]], "direction" : -Z_DIRECTION, "length" : 5.05, "blind" : true, "spec" : TAPPED_M3, "set" : "output" }
                ],
                "connectors" : { "mount" : { "at" : [0, 12.7, TAB_TOP], "zAxis" : Z_DIRECTION } }
            };
    };

/** (z, x) across Y, from one side's tab over the case to the other's. */
function servoRib() returns array
{
    return [[-10.5, -19.05], [-5.53, -19.05], [-4.6, -17.93], [-4.6, 17.93], [-5.53, 19.05], [-10.5, 19.05]];
}

/** Its spline's end at the origin, up along Z, its case toward +Y. */
const buildNanoServo = function(context is Context, id is Id, appearance is Color) returns map
    {
        const TAB_TOP = -10.1;
        const TAB_BOTTOM = -11.9;
        const holes = [[-3.5, -8.1], [3.5, -8.1], [-3.5, 19.9], [3.5, 19.9]];
        buildPiece(context, id + "case", appearance, [
                    [
                        prism(Z_DIRECTION, -30.9, -4.6, [roundedRectangle([-6, -5.6], [6, 17.4], 1)]),
                        prism(Z_DIRECTION, TAB_BOTTOM, TAB_TOP, [roundedRectangle([-5.98, -10.1], [5.98, 21.9], 1)]),
                        prism(Z_DIRECTION, -5, -4.1, [roundedRectangle([-4.9, -4.5], [4.9, 16.3], 0.9)]),
                        // Where its wires come out
                        prism(Y_DIRECTION, -8.35, -5, [slot([-25.87, -1.5], [-25.87, 1.5], 2)])
                    ],
                    [
                        prism(Z_DIRECTION, TAB_BOTTOM - 1, TAB_TOP + 1, circles(holes, 2.6)),
                        // A slot in from each tab's end
                        prism(Z_DIRECTION, TAB_BOTTOM - 1, TAB_TOP + 1, [
                                    [[-1.05, -11], [1.05, -11], [1.05, -7.5], [-1.05, -7.5, 0, -6.45]],
                                    [[1.05, 23], [-1.05, 23], [-1.05, 19.3], [1.05, 19.3, 0, 18.25]]
                                ]),
                        prism(Z_DIRECTION, -31, -29.9, [
                                    rectangle([-7, -7], [-3.65, -3.25]),
                                    rectangle([3.65, -7], [7, -3.25]),
                                    rectangle([-7, 15.05], [-3.65, 18]),
                                    rectangle([3.65, 15.05], [7, 18])
                                ]),
                        prism(X_DIRECTION, 5.75, 6.5, SWYFT_LETTERS)
                    ]
                ], millimeter);
        buildPiece(context, id + "boss", appearance, [[cylinder(Z_DIRECTION, [0, 0], 8.4, -4.5, -3.3)]], millimeter);
        buildPiece(context, id + "output", LIGHT_GRAY, [
                    [prism(Z_DIRECTION, -3.8, 0, [spline(4.1)])],
                    [cylinder(Z_DIRECTION, [0, 0], 2.6, -3.5, 1)]
                ], millimeter);
        return {
                "holes" : [{ "at" : at(holes, TAB_TOP), "direction" : -Z_DIRECTION, "length" : TAB_TOP - TAB_BOTTOM, "spec" : { "holeDiameter" : 2.6 * millimeter } }],
                "connectors" : { "mount" : { "at" : [0, 5.9, TAB_TOP], "zAxis" : Z_DIRECTION } }
            };
    };

/** A 25 tooth servo spline's outline. */
function spline(diameter is number) returns array
{
    var points = [];
    for (var i = 0; i < 50; i += 1)
    {
        const radius = diameter / 2 - (i % 2 == 0 ? 0 : 0.2);
        points = append(points, [radius * cos(i * 7.2 * degree), radius * sin(i * 7.2 * degree)]);
    }
    return points;
}

// Milled in its case's side, (y, z) across X
const SWYFT_LETTERS = [
        [[2.84, -5.57], [2.37, -5.63], [2.24, -5.81], [1.59, -7.07], [1.43, -6.41], [1.2, -5.59], [0.47, -5.59], [1.29, -7.96], [1.77, -7.9], [1.89, -7.75], [2.65, -6.36], [3.03, -7.08], [3.64, -7.97], [4.2, -7.75], [4.84, -5.59], [4.13, -5.59], [3.74, -7.07], [3.4, -6.41]],
        [[5.87, -5.59], [4.93, -5.59], [6.38, -7.17], [6.38, -7.96], [7.12, -7.96], [7.12, -7.18], [8.53, -5.59], [7.6, -5.59], [6.76, -6.62]],
        [[8.78, -5.59], [8.78, -7.96], [9.51, -7.96], [9.51, -7.09], [10.86, -7.09], [11.31, -6.51], [9.51, -6.51], [9.51, -6.2], [10.96, -6.2], [11.44, -5.59]],
        [[13.32, -7.96], [13.32, -6.2], [14.16, -6.2], [14.64, -5.59], [11.94, -5.59], [11.46, -6.2], [12.58, -6.2], [12.58, -7.96]],
        [[-2.91, -7.96], [-0.12, -7.87], [0.23, -7.58], [0.28, -6.95], [-0.13, -6.59], [-1.86, -6.2], [-0.22, -6.2], [0.26, -5.59], [-2.42, -5.69], [-2.75, -5.98], [-2.78, -6.58], [-2.34, -6.96], [-0.64, -7.35], [-2.44, -7.35]]
    ];

const HORN_THICKNESS = 3.5;

/** Its servo's side on the XY plane, the servo below. */
const buildServoHorn = function(context is Context, id is Id, appearance is Color) returns map
    {
        const clearance = around(16, 6, 30);
        // On an 8 mm triangular grid
        const tapped = concatenateArrays([
                    around(8, 6, 30),
                    around(9.24, 6, 0),
                    around(13.86, 6, 0)
                ]);
        buildPiece(context, id, appearance, [
                    [turned([0, 0, 0], Z_DIRECTION, [
                                    [0, -HORN_THICKNESS], [4, -HORN_THICKNESS], [4.5, -3], [4.5, 0], [19.5, 0], [20, 0.5], [20, 3], [19.5, HORN_THICKNESS], [0, HORN_THICKNESS]
                                ])],
                    concatenateArrays([hornBore(6), [prism(Z_DIRECTION, -1, 4, concatenateArrays([circles(clearance, 3.2), circles(tapped, 2.5)]))]])
                ], millimeter);
        return hornResult(clearance, tapped);
    };

/** Its servo's side on the XY plane, the servo below, its arms along X. */
const buildDoubleServoArm = function(context is Context, id is Id, appearance is Color) returns map
    {
        const clearance = [[-16, 0], [16, 0]];
        const tapped = [[-8, 0], [8, 0]];
        const corner = 3;
        buildPiece(context, id, appearance, [
                    [
                        prism(Z_DIRECTION, 0, HORN_THICKNESS, [[
                                        [20 - corner, -6.5], [20, -6.5 + corner], [20, 6.5 - corner], [20 - corner, 6.5],
                                        [-20 + corner, 6.5], [-20, 6.5 - corner], [-20, -6.5 + corner], [-20 + corner, -6.5]
                                    ]]),
                        turned([0, 0, 0], Z_DIRECTION, [[0, -HORN_THICKNESS], [3.95, -HORN_THICKNESS], [4.45, -3], [4.45, 1], [0, 1]])
                    ],
                    concatenateArrays([hornBore(5.6), [prism(Z_DIRECTION, -1, 4, concatenateArrays([circles(clearance, 3.2), circles(tapped, 2.5)]))]])
                ], millimeter);
        return hornResult(clearance, tapped);
    };

function hornBore(splineDiameter is number) returns array
{
    return [
            cylinder(Z_DIRECTION, [0, 0], splineDiameter, -4, 0),
            cylinder(Z_DIRECTION, [0, 0], 3.2, -1, 2),
            cylinder(Z_DIRECTION, [0, 0], 8.5, 1.25, 4)
        ];
}

function hornResult(clearance is array, tapped is array) returns map
{
    return {
            "holes" : [
                { "at" : at(clearance, HORN_THICKNESS), "direction" : -Z_DIRECTION, "length" : HORN_THICKNESS, "spec" : CLEARANCE_M3 },
                { "at" : at(tapped, HORN_THICKNESS), "direction" : -Z_DIRECTION, "length" : HORN_THICKNESS, "spec" : TAPPED_M3, "set" : "tapped" }
            ],
            "connectors" : { "face" : { "at" : [0, 0, HORN_THICKNESS], "zAxis" : Z_DIRECTION } }
        };
}

/** Its servo's end on the XY plane, its hex shaft's up. */
const buildAluminumHexAdapter = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildHexAdapter(context, id, appearance, { "flangeBottom" : 6.194, "flange" : 3.5, "length" : 19.16, "hex" : 5.02, "screw" : 2.8 });
    };

const buildAcetalHexAdapter = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildHexAdapter(context, id, appearance, { "flangeBottom" : 6.5, "flange" : 3.25, "length" : 18.91, "hex" : 5.04, "screw" : 3.2 });
    };

function buildHexAdapter(context is Context, id is Id, appearance is Color, adapter is map) returns map
{
    buildPiece(context, id, appearance, [
                [turned([0, 0, 0], Z_DIRECTION, [
                                [0, 0], [adapter.flangeBottom, 0], [6.5, adapter.flange], [4.5, adapter.flange], [4.5, adapter.length], [0, adapter.length]
                            ])],
                [
                    cylinder(Z_DIRECTION, [0, 0], SPLINE_BORE, -1, 3.7),
                    cylinder(Z_DIRECTION, [0, 0], adapter.screw, 3, 8),
                    prism(Z_DIRECTION, 7.16, 20, [hexagon([0, 0], adapter.hex)])
                ]
            ], millimeter);
    return { "connectors" : { "shaft" : { "at" : [0, 0, 7.16], "zAxis" : Z_DIRECTION }, "top" : { "at" : [0, 0, adapter.length], "zAxis" : Z_DIRECTION } } };
}

const SPLINE_BORE = 4.93;

/** Its servo's end on the XY plane. */
const buildServoGear = function(context is Context, id is Id, appearance is Color) returns map
    {
        const LENGTH = 10;
        const form = getGearForm(0.75 * millimeter, 15, 20 * degree, 0.5, 0 * meter);
        opExtrude(context, id + "gear", {
                    "entities" : sketchGearProfile(context, id + "sketch", XY_PLANE, form, undefined),
                    "direction" : Z_DIRECTION,
                    "endBound" : BoundingType.BLIND,
                    "endDepth" : LENGTH * millimeter
                });
        const gear = qCreatedBy(id + "gear", EntityType.BODY);
        buildPiece(context, id + "bore", appearance, [[
                        cylinder(Z_DIRECTION, [0, 0], SPLINE_BORE, -1, 3),
                        cylinder(Z_DIRECTION, [0, 0], 2.8, 2, 7),
                        cylinder(Z_DIRECTION, [0, 0], 6, 6, LENGTH + 1)
                    ]], millimeter);
        opBoolean(context, id + "cut", {
                    "tools" : qCreatedBy(id + "bore", EntityType.BODY)->qBodyType(BodyType.SOLID),
                    "targets" : gear,
                    "operationType" : BooleanOperationType.SUBTRACTION
                });
        colorFaces(context, gear, appearance);
        return { "connectors" : { "top" : { "at" : [0, 0, LENGTH], "zAxis" : Z_DIRECTION } } };
    };

const RATCHET_WIDTH = 9;

/** Centered on its shaft, turning freely counterclockwise. */
const buildRatchetGear = function(context is Context, id is Id, appearance is Color) returns map
    {
        const root = 9.906;
        const tip = 12.7;
        var outline = [];
        for (var i = 0; i < 18; i += 1)
        {
            const start = around(root, 1, i * 20);
            const end = around(tip, 3, i * 20 + 17.54)[0];
            const middle = around(tip, 1, i * 20 + 18.77)[0];
            const last = around(tip, 1, i * 20 + 20)[0];
            outline = concatenateArrays([outline, start, [end, [last[0], last[1], middle[0], middle[1]]]]);
        }
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, -RATCHET_WIDTH / 2, RATCHET_WIDTH / 2, [outline])],
                    [prism(Z_DIRECTION, -5, 5, [hexagon([0, 0], 12.776)])]
                ], millimeter);
        return {};
    };

/** Centered on its pivot, its tooth toward -Y and its spring's hole toward +Y. */
const buildPawl = function(context is Context, id is Id, appearance is Color) returns map
    {
        const outline = [
                [2.8709, -16.2449, 0.5018, -10.4079],
                [0.5889, -22.3831, 2.5822, -19.6309],
                [0.1095, -23.1983],
                [0.2196, -23.3887, 0.1097, -23.3253],
                [0.762, -23.3887],
                [7.8247, -17.3177, 5.4187, -21.6624],
                [12.9887, 16.6791],
                [2.5873, 20.1177, 8.75, 22.927],
                [-6.3105, 3.3483],
                [-3.9509, -5.9517, -6.9244, -1.7568]
            ];
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, -RATCHET_WIDTH / 2, RATCHET_WIDTH / 2, [outline])],
                    [prism(Z_DIRECTION, -5, 5, [circle([0, 0], 9.55), circle([7.4954, 17.5135], 4.04)])]
                ], millimeter);
        return {};
    };

/** Its plate on the XY plane, its middle bolt at the origin, its arm up at one end to hold a chain's end on two pins. */
const buildLeftChainBracket = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildChainBracket(context, id, appearance, false);
    };

const buildRightChainBracket = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildChainBracket(context, id, appearance, true);
    };

function buildChainBracket(context is Context, id is Id, appearance is Color, isRight is boolean) returns map
{
    const THICKNESS = 4;
    const HOLE = 4.978;
    // (z, x) across Y: its plate, bend and arm
    const strip = [
                [0, 19.05],
                [0, -19.876],
                [5.524, -25.4, 1.618, -23.782],
                [31.8, -25.4],
                [31.8, -21.4],
                [5.524, -21.4],
                [4, -19.876, 4.446, -20.954],
                [4, 19.05]
            ];
    // (y, z) across X: its plate's edge, then its arm's outline
    const outline = [
                [-12.7, -1],
                [12.7, -1],
                [12.7, 5.5875],
                [16.3986, 11.3575, 13.704, 9.0143],
                [34.4014, 19.63],
                [31.75, 31.75, 37.9533, 26.757],
                [6.35, 31.75],
                [1.004, 28.8268, 3.3035, 30.9715],
                [-11.696, 9.0143],
                [-12.7, 5.5875, -12.4438, 7.3729]
            ];
    const bolts = [[-12.7, 0], [0, 0], [12.7, 0]];
    const pins = mapArray([6.35, 12.7, 19.05, 25.4, 31.75], y => circle([y, 25.4], 3.175));
    const solids = [prism(Y_DIRECTION, -12.7, 38.1, [strip])];
    const cuts = [
            prism(X_DIRECTION, -28, 21, outside(outline, 80)),
            prism(Z_DIRECTION, -1, 5, [roundingCut([15.875, -9.525], [1, -1], 3.175), roundingCut([15.875, 9.525], [1, 1], 3.175)]),
            prism(Z_DIRECTION, -1, 5, circles(bolts, HOLE)),
            prism(X_DIRECTION, -28, -18, pins)
        ];
    buildPiece(context, id, appearance, isRight ? [mirrored(solids, X_DIRECTION), mirrored(cuts, X_DIRECTION)] : [solids, cuts], millimeter);
    return { "holes" : [{ "at" : at(bolts, THICKNESS), "direction" : -Z_DIRECTION, "length" : THICKNESS, "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : HOLE * millimeter }) }] };
}

/** Flat on the XY plane, turning about the origin, its idler's post up from it toward +X. */
const buildBeltTensioner = function(context is Context, id is Id, appearance is Color) returns map
    {
        const THICKNESS = 6.35;
        const POST_TOP = 25.4;
        const post = [38.1, 0];
        const slotRadius = 12.7;
        const slotHalf = 2.5527;
        const inner = slotRadius - slotHalf;
        const outer = slotRadius + slotHalf;
        buildPiece(context, id, appearance, [
                    [
                        prism(Z_DIRECTION, 0, THICKNESS, [hull([[0, -slotRadius, 6.35], [38.1, 0, 6.35], [0, slotRadius, 6.35]])]),
                        turned([38.1, 0, 0], Z_DIRECTION, [[0, 1], [6.2, 1], [6.2, 9.525], [4.7371, 9.525], [4.7371, POST_TOP], [0, POST_TOP]])
                    ],
                    [
                        prism(Z_DIRECTION, -1, THICKNESS + 1, [
                                    circle([0, 0], 2 * slotHalf),
                                    [[0, -outer, -slotHalf, -slotRadius], [0, outer, outer, 0], [0, inner, -slotHalf, slotRadius], [0, -inner, inner, 0]]
                                ]),
                        // Its pocket
                        prism(Z_DIRECTION, -1, 3.175, [[
                                        [15.4218, -6.7645, 16.0064, -10.3164],
                                        [15.4218, 6.7645, 16.8402, 0],
                                        [19.4899, 11.2235, 16.2, 10.8],
                                        [33.5578, 6.5342],
                                        [35.3339, 1.6843, 35.6143, 4.5371],
                                        [35.3339, -1.6843, 34.8615, 0],
                                        [33.5578, -6.5342, 35.6143, -4.5371],
                                        [19.4899, -11.2235]
                                    ]]),
                        cylinder(Z_DIRECTION, post, POST_THREAD.holeDiameter / millimeter, -1, POST_TOP + 1)
                    ]
                ], millimeter);
        return {
                "holes" : [
                    { "at" : [[0, 0, THICKNESS]], "direction" : -Z_DIRECTION, "length" : THICKNESS, "spec" : mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 2 * slotHalf * millimeter }) },
                    { "at" : [[post[0], post[1], POST_TOP]], "direction" : -Z_DIRECTION, "length" : POST_TOP, "spec" : POST_THREAD, "set" : "post" }
                ],
                "connectors" : { "post" : { "at" : [post[0], post[1], 9.525], "zAxis" : Z_DIRECTION } }
            };
    };

/** Its flange's face on its tube's end at the origin, up into the tube, its hex below. */
const buildRollerInsert = function(context is Context, id is Id, appearance is Color) returns map
    {
        const FLANGE_BOTTOM = -6.35;
        const BOTTOM = -31.75;
        const TAPPED_DEPTH = 21.34;
        const COUNTERBORE = 2.286;
        const crossHole = 19.05;
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, BOTTOM, FLANGE_BOTTOM + 1, [hexagon([0, 0], 12.7)])],
                    [turned([0, 0, BOTTOM], Z_DIRECTION, [[5.715, 0], [5.6, -0.115], [9, -0.115], [9, 3.285]])],
                    [turned([0, 0, 0], Z_DIRECTION, [
                                    [0, FLANGE_BOTTOM], [8.604, FLANGE_BOTTOM], [9.398, FLANGE_BOTTOM + 0.794], [9.398, -0.794], [8.604, 0],
                                    [6.5405, 0], [6.5405, 23.813], [4.953, 25.4], [0, 25.4]
                                ])],
                    [
                        turned([0, 0, BOTTOM], Z_DIRECTION, [
                                    [0, -1], [4.826, -1], [4.826, COUNTERBORE], [TAPPED_5_16_18.holeDiameter / 2 / millimeter, COUNTERBORE],
                                    [TAPPED_5_16_18.holeDiameter / 2 / millimeter, COUNTERBORE + TAPPED_DEPTH], [0, COUNTERBORE + TAPPED_DEPTH + 1.9]
                                ]),
                        cylinder(Y_DIRECTION, [crossHole, 0], TAPPED_10_32 * 25.4, -8, 8)
                    ]
                ], millimeter);
        return {
                "holes" : [
                    { "at" : [[0, 0, BOTTOM + COUNTERBORE]], "direction" : Z_DIRECTION, "length" : TAPPED_DEPTH, "blind" : true, "spec" : TAPPED_5_16_18, "set" : "shaft" },
                    { "at" : [[0, -6.5405, crossHole]], "direction" : Y_DIRECTION, "length" : 13.081, "spec" : TAPPED_HOLE_10_32 }
                ],
                "connectors" : { "bottom" : { "at" : [0, 0, BOTTOM], "zAxis" : -Z_DIRECTION } }
            };
    };

const STUD_DIAMETER = 6.35;

/** Its base on the XY plane, its stud up. */
const buildBumperStud = function(context is Context, id is Id, appearance is Color) returns map
    {
        const BASE = 1.2;
        const flat = 18;
        const end = 5.674;
        const middle = 13.3452;
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, 0, BASE, [[
                                        [flat, -end, middle, -middle], [flat, end], [end, flat, middle, middle], [-end, flat],
                                        [-flat, end, -middle, middle], [-flat, -end], [-end, -flat, -middle, -middle], [end, -flat]
                                    ]])],
                    [prism(Z_DIRECTION, -1, 2, concatenateArrays([circles(around(14.25, 12, 0), 5), circles(around(7.125, 6, 30), 4)]))],
                    // Its weld, and its stud
                    [turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0.5], [4.75, 0.5], [4.75, 2.4], [STUD_DIAMETER / 2, 2.4], [STUD_DIAMETER / 2, 39.61], [2.286, 40.5], [0, 40.5]
                                ])]
                ], millimeter);
        return { "connectors" : { "seat" : { "at" : [0, 0, BASE], "zAxis" : Z_DIRECTION }, "tip" : { "at" : [0, 0, 40.5], "zAxis" : Z_DIRECTION } } };
    };

/** Its flange on the XY plane. */
const buildBumperNut = function(context is Context, id is Id, appearance is Color) returns map
    {
        const bore = 6.53;
        const NYLON_BOTTOM = 7;
        buildPiece(context, id + "nut", appearance, [
                    [
                        cylinder(Z_DIRECTION, [0, 0], 17.27, 0, 1.27),
                        prism(Z_DIRECTION, 1, 7.28, [hexagon([0, 0], 12.7)]),
                        turned([0, 0, 0], Z_DIRECTION, [[0, 6], [6.12, 6], [6.12, 7.6], [5.8, 8.4], [4.9, 8.73], [0, 8.73]])
                    ],
                    [cylinder(Z_DIRECTION, [0, 0], bore, -1, 10), cylinder(Z_DIRECTION, [0, 0], 9.8, NYLON_BOTTOM, 10)]
                ], millimeter);
        buildPiece(context, id + "ring", WHITE, [[tube([0, 0, NYLON_BOTTOM - 0.02], Z_DIRECTION, bore, 9.82, 1.5)]], millimeter);
        return { "connectors" : { "top" : { "at" : [0, 0, 8.73], "zAxis" : Z_DIRECTION } } };
    };

/** Closed round Z, its head toward -X and its end toward +Y. */
const buildZipTie = function(context is Context, id is Id, appearance is Color) returns map
    {
        const HALF_WIDTH = 1.27;
        const straight = 1.5875;
        buildPiece(context, id, appearance, [[
                        prism(Z_DIRECTION, -HALF_WIDTH, HALF_WIDTH, [[
                                        [-straight, -3.175], [straight, -3.175], [straight, 3.175, 4.7625, 0], [-3.7, 3.175],
                                        [-3.7, 2.2225], [straight, 2.2225], [straight, -2.2225, 3.81, 0], [-straight, -2.2225],
                                        [-3.81, 0, -3.159, -1.5715], [-3.81, 4.7625], [-4.7625, 4.7625], [-4.7625, 0], [-straight, -3.175, -3.8326, -2.2451]
                                    ]]),
                        prism(Z_DIRECTION, -1.7463, 1.7463, [rectangle([-5.2387, 2.1], [-1.8, 3.6513])])
                    ]], millimeter);
        return {};
    };
