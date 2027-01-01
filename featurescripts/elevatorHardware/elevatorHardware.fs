FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockBearings.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "elevatorHardware/climberKits.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "elevatorHardware/elevatorHardwareTables.gen.fs", version : "");

/**
 * What an elevator kit has besides its bearing blocks, generated for FRCDesignApp, in a Part Studio whose configuration
 * sets every parameter and offers only what's sold (see elevatorHardwareTables.ts).
 *
 * Each is one part, sized from its vendor's CAD. What bolts to a tube sits on the tube's face at the origin, out along
 * +Z; what turns or slides on a bolt has its axis on Z.
 */
annotation { "Feature Type Name" : "Elevator hardware",
        "Feature Type Description" : "A plate, bracket, pulley or spring for an elevator." ~ CREDIT }
export const libraryElevatorHardware = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ElevatorHardwareVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.hardwareType is ElevatorHardwareType;
    }
    {
        const choices = resolveChoices(ELEVATOR_HARDWARE, definition, ["vendor", "hardwareType"]);
        if (choices.unmade != undefined)
        {
            throw regenError("Selected vendor does not sell this part, change the type.", ["hardwareType"]);
        }
        const part = choices.made;
        const appearance = APPEARANCES[part.finish];
        const built = BUILDERS[part.builder](context, id + "pieces", appearance);
        const body = qCreatedBy(id + "pieces", EntityType.BODY)->qBodyType(BodyType.SOLID);
        if (evaluateQueryCount(context, body) > 1)
        {
            opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
        }
        markHoles(context, id + "mark", body, built.holes ?? []);

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        for (var connector in built.connectors ?? {})
        {
            const zAxis = connector.value.zAxis;
            opMateConnector(context, id + connector.key, {
                        "coordSystem" : coordSystem(vector(connector.value.at) * inch, abs(zAxis[0]) == 1 ? Y_DIRECTION : X_DIRECTION, zAxis),
                        "owner" : body
                    });
        }

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        const partMaterial = switch (part.material) {
                    "ALUMINUM" : ALUMINUM,
                    "STEEL" : STEEL,
                    "PRINTED" : PLASTIC
                };
        setPartProperties(context, body, part, partMaterial, appearance);
    });

const APPEARANCES = { "BLACK" : BLACK, "BARE_ALUMINUM" : LIGHT_GRAY, "BARE_STEEL" : STEEL_GRAY, "GOLD" : STANDARD_COLORS[StandardColor.DARK_YELLOW] };

// Each builds its part under `id`, in its `appearance`, and returns its `holes`, to mark, and any `connectors` by id. Numbers are in inches.
const BUILDERS = {
        "buildTopBearingPlate" : buildTopBearingPlate,
        "buildPlanetaryPlate" : buildPlanetaryPlate,
        "buildPlanetarySpacer" : buildPlanetarySpacer,
        "buildCrossbarSpacer" : buildCrossbarSpacer,
        "buildChainAttachment" : buildChainAttachment,
        "buildGusset" : buildGusset,
        "buildThinGusset" : buildThinGusset,
        "buildPulley" : buildPulley,
        "buildPulleyBracket" : buildPulleyBracket,
        "buildTensioningCam" : buildTensioningCam,
        "buildClampBase" : buildClampBase,
        "buildClampTop" : buildClampTop,
        "buildSpring" : buildSpring,
        "buildSpringBracket" : buildSpringBracket,
        "buildSpringSpool" : buildSpringSpool,
        "buildSpringRetainer" : buildSpringRetainer,
        "buildSpringKit" : buildSpringKit,
        "buildClimberWinchKit2" : buildClimberWinchKit2,
        "buildClimberWinchKit15" : buildClimberWinchKit15,
        "buildClimberBearingKit2" : buildClimberBearingKit2,
        "buildClimberBearingKit15" : buildClimberBearingKit15,
        "buildClimberHookKit" : buildClimberHookKit,
        "buildClimberSliderBlock" : buildClimberSliderBlock,
        "buildHardstop" : buildHardstop
    };

const CLEARANCE_HOLE_1_4 = { "holeDiameter" : 0.265 * inch, "size" : "1/4" };

/** The points of a grid across Z. */
function grid(xs is array, ys is array) returns array
{
    var points = [];
    for (var x in xs)
    {
        for (var y in ys)
        {
            points = append(points, [x, y]);
        }
    }
    return points;
}

/** #10 holes through a plate on Z 0, their screws' heads on its top. */
function plateHoles(points is array, thickness is number, set) returns array
precondition
{
    set == undefined || set is string;
}
{
    return mapArray(points, point => mountingHole(Z_DIRECTION, point, CLEARANCE_10, thickness, 0, set));
}

/** Holes cut a little past what they go through, as mounting holes give only their own ends. */
function through(holes is array) returns array
{
    return mapArray(holes, function(hole is map) returns map
        {
            hole.from -= 0.05;
            hole.to += 0.05;
            return hole;
        });
}

/** Holds the top shaft's bearing off the tube's side, 2.75 in from the tube's middle. */
const buildTopBearingPlate = function(context is Context, id is Id, appearance is Color) returns map
    {
        const thickness = 0.25;
        const holes = plateHoles(grid([-0.5, 0, 0.5], [-0.5, 0, 0.5]), thickness, undefined);
        const retention = mapArray([[-2.2458, -0.5042], [-3.2542, 0.5042]], function(point is array) returns map
            {
                const hole = cylinder(Z_DIRECTION, point, 0.136, 0, thickness);
                return mergeMaps(hole, { "opening" : thickness, "blind" : false, "spec" : TAPPED_HOLE_8_32, "set" : "retention" });
            });
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, 0, thickness, [roundedRectangle([-3.5, -0.75], [1, 0.75], 0.25)])],
                    concatenateArrays([through(holes), through(retention), [cylinder(Z_DIRECTION, [-2.75, 0], 1.126, -0.05, thickness + 0.05)]])
                ]);
        return {
                "holes" : concatenateArrays([holes, retention]),
                // The bearing's flange sits on the tube's side, and the retention screws' heads over its other end
                "connectors" : { "bearing" : { "at" : [-2.75, 0, 0], "zAxis" : -Z_DIRECTION } }
            };
    };

/** Under the base rail, its gearbox above it on spacers, alongside the rail. */
const buildPlanetaryPlate = function(context is Context, id is Id, appearance is Color) returns map
    {
        const thickness = 0.2362;
        const rows = [-1, -0.5, 0, 0.5, 1];
        const rail = plateHoles(grid([-0.5, 0, 0.5], rows), thickness, undefined);
        const gearbox = concatenateArrays([
                    plateHoles(grid([1.2434, 1.7434], rows), thickness, "gearbox"),
                    plateHoles(grid([2.2434, 2.7434, 3.2434], append(rows, -1.5)), thickness, "gearbox")
                ]);
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, 0, thickness, [roundedLoop([
                                        [-1, -1.1875],
                                        [2, -1.1875],
                                        [2, -1.6875],
                                        [3.5, -1.6875],
                                        [3.5, 1.1875],
                                        [-1, 1.1875]
                                    ], makeArray(6, 0.125))])],
                    through(concatenateArrays([rail, gearbox]))
                ]);
        return { "holes" : concatenateArrays([rail, gearbox]) };
    };

const buildPlanetarySpacer = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildSpacer(context, id, appearance, 0.2087, 0.315, 0.3937);
    };

const buildCrossbarSpacer = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildSpacer(context, id, appearance, 0.192, 0.375, 1.375);
    };

function buildSpacer(context is Context, id is Id, appearance is Color, inner is number, outer is number, length is number) returns map
{
    buildPiece(context, id, appearance, [[tube([0, 0, 0], Z_DIRECTION, inner, outer, length)]]);
    return { "connectors" : ends(length) };
}

/** Both ends of what's `length` along Z, each out of it. */
function ends(length is number) returns map
{
    return { "top" : { "at" : [0, 0, length], "zAxis" : Z_DIRECTION }, "bottom" : { "at" : [0, 0, 0], "zAxis" : -Z_DIRECTION } };
}

/** Three M3 studs, two links apart, that a #25 chain along X hooks over. */
const buildChainAttachment = function(context is Context, id is Id, appearance is Color) returns map
    {
        const web = 0.188;
        const studY = 0.275;
        const spaced = [-0.5, 0, 0.5];
        const holes = mapArray(spaced, x => tappedHole(Z_DIRECTION, [x, 0], 0, web));
        buildPiece(context, id, appearance, [
                    concatenateArrays([
                                [prism(X_DIRECTION, -0.6875, 0.6875, [roundedLoop([
                                                    [-0.15, 0],
                                                    [0.4, 0],
                                                    [0.4, 0.75],
                                                    [0.15, 0.75],
                                                    [0.15, web],
                                                    [-0.15, web]
                                                ], [0, 0, 0, 0, 0.0325, 0.0325])])],
                                mapArray(spaced, x => turned([x, studY, 0], Z_DIRECTION, [
                                                    [0, 0.7],
                                                    [0.1091, 0.7],
                                                    [0.1091, 0.75],
                                                    [0.0591, 0.8],
                                                    [0.0591, 1.0059],
                                                    [0.0575, 1.0059],
                                                    [0.0575, 1.2028],
                                                    [0, 1.2028]
                                                ]))
                            ]),
                    through(holes)
                ]);
        return {
                "holes" : holes,
                // Where the chain's rollers run, and what the locknuts seat on
                "connectors" : { "chain" : { "at" : [0, studY, 0.865], "zAxis" : Z_DIRECTION } }
            };
    };

const GUSSET_THICKNESS = 0.0984;

/** Its corner hole at the origin, its legs along +X and +Y. */
const buildGusset = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildGussetPlate(context, id, appearance, roundedLoop(gussetCorners(0.5), [0.125, 0.125, 0.125, 0, 0.125, 0.125]));
    };

/** Its +Y leg is thin, for a bearing to roll past it on its tube. */
const buildThinGusset = function(context is Context, id is Id, appearance is Color) returns map
    {
        return buildGussetPlate(context, id, appearance, roundedLoop(gussetCorners(0.188), makeArray(6, 0.125)));
    };

function gussetCorners(legX is number) returns array
{
    return [[-0.188, -0.188], [2.25, -0.188], [2.25, 0.5], [legX, 0.5], [legX, 2.25], [-0.188, 2.25]];
}

function buildGussetPlate(context is Context, id is Id, appearance is Color, outline is array) returns map
{
    const holes = plateHoles(concatenateArrays([grid([0, 0.5, 1, 1.5, 2], [0]), grid([0], [0.5, 1, 1.5, 2])]), GUSSET_THICKNESS, undefined);
    buildPiece(context, id, appearance, [[prism(Z_DIRECTION, 0, GUSSET_THICKNESS, [outline])], through(holes)]);
    return { "holes" : holes };
}

/** WCP's, whose belt runs in the tube: one of its row of holes at the origin, the rest along X, and what it stops on toward +Y. */
const buildHardstop = function(context is Context, id is Id, appearance is Color) returns map
    {
        const outline = [
                [-0.24, 0.74],
                [-0.25, 0.73, -0.2471, 0.7371],
                [-0.25, 0.4375],
                [-0.5, 0.1875, -0.3232, 0.2607],
                [-0.5, -0.1875, -0.6875, -0],
                [0.25, -0.1875],
                [0.278, -0.1854, 0.264, -0.187],
                [1.0884, -0.0632],
                [1.1363, 0.4191, 1.3, 0.1593],
                [0.2706, 0.7325],
                [0.2281, 0.74, 0.2497, 0.7381]
            ];
        const windows = [[
                [0.3125, 0.449, 0.3529, 0.5268],
                [0.3125, 0.2345],
                [0.3545, 0.1557, 0.3237, 0.1898],
                [0.431, 0.0491, 0.4024, 0.1093],
                [0.5226, -0.021, 0.4649, -0.0015],
                [0.5368, -0.02, 0.5297, -0.0208],
                [0.73, 0.0092],
                [0.8082, 0.1254, 0.7946, 0.0501],
                [0.8244, 0.2892, 0.8024, 0.2087],
                [0.7706, 0.4185, 0.8259, 0.3657],
                [0.4398, 0.5383]
            ], [
                [-0.0388, 0.1834, -0.0486, 0.1819],
                [0.0614, 0.1772, 0.0117, 0.1871],
                [0.0925, 0.1719, 0.0767, 0.1732],
                [0.1875, 0.2669, 0.1597, 0.1998],
                [0.1875, 0.52],
                [0.0925, 0.615, 0.1597, 0.5872],
                [-0.03, 0.615],
                [-0.125, 0.52, -0.0972, 0.5872],
                [-0.125, 0.4375],
                [-0.1477, 0.3089, -0.1307, 0.3722],
                [-0.0585, 0.1814, -0.1363, 0.2219]
            ]];
        const holes = plateHoles([[-0.5, 0], [-0.25, 0], [0, 0], [0.25, 0], [1.0512, 0.184]], 0.25, undefined);
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, 0, 0.25, [outline])],
                    concatenateArrays([through(holes), mapArray(windows, window => prism(Z_DIRECTION, -0.1, 0.35, [window]))])
                ]);
        return { "holes" : holes };
    };

/** Centered on its bolt's axis, with its two bearings side by side. */
const buildPulley = function(context is Context, id is Id, appearance is Color) returns map
    {
        const half = 0.2822;
        const bore = 0.25 - JOIN;
        buildPiece(context, id + "pulley", appearance, [[turned([0, 0, 0], Z_DIRECTION, [
                                [bore, -half],
                                [0.575, -half],
                                [0.575, -0.2166],
                                [0.5358, -0.1728],
                                [0.5358, 0.1728, 0.3978, 0],
                                [0.575, 0.2166],
                                [0.575, half],
                                [bore, half]
                            ])]]);
        // A block's bearings are drawn tight on their bolts, and this one's bolt is another part
        const bearing = mergeMaps(BEARING_1_4_X_1_2, { "bore" : (0.25 + JOIN) * inch });
        for (var side in [-1, 1])
        {
            buildBearing(context, id + ("bearing" ~ side), bearing, [0, 0, side * (0.188 + JOIN)], side * Z_DIRECTION);
        }
        return {};
    };

const AXLE_HEIGHT = 0.788;

/** Two ears either side of a pulley, across Y. */
const buildPulleyBracket = function(context is Context, id is Id, appearance is Color) returns map
    {
        const web = 0.188;
        const inner = 0.3;
        const outer = 0.535;
        const holes = mapArray([-0.75, 0.75], y => tappedHole(Z_DIRECTION, [0, y], 0, web));
        const axleHoles = bothSides([mergeMaps(mountingHole(Y_DIRECTION, [AXLE_HEIGHT, 0], 0.265, outer, inner, "axleHoles"), { "spec" : CLEARANCE_HOLE_1_4 })], Y_DIRECTION);
        const ear = [
                prism(Y_DIRECTION, inner, outer, [roundedLoop(rectangle([0, -0.5], [1.063, 0.5]), [0, 0.25, 0.25, 0])]),
                // Its fillet onto the base
                prism(X_DIRECTION, -0.5, 0.5, [[
                                [0.5, 0.15],
                                [0.635, 0.15],
                                [0.635, web],
                                [outer, 0.288, 0.5643, 0.2173],
                                [0.5, 0.288]
                            ]])
            ];
        buildPiece(context, id, appearance, [
                    append(bothSides(ear, Y_DIRECTION), prism(Z_DIRECTION, 0, web, [roundedRectangle([-0.5, -1], [0.5, 1], 0.25)])),
                    concatenateArrays([through(holes), through(axleHoles)])
                ]);
        return {
                "holes" : concatenateArrays([holes, axleHoles]),
                "connectors" : { "axle" : { "at" : [0, 0, AXLE_HEIGHT], "zAxis" : Y_DIRECTION } }
            };
    };

/** A drum the cable winds on, tapped through, with a 1/2 in hex for a wrench on top. */
const buildTensioningCam = function(context is Context, id is Id, appearance is Color) returns map
    {
        const hole = tappedHole(Z_DIRECTION, [0, 0], 0, 1);
        buildPiece(context, id, appearance, [
                    [
                        turned([0, 0, 0], Z_DIRECTION, [
                                    [0, 0],
                                    [0.5625, 0],
                                    [0.5625, 0.075],
                                    [0.4444, 0.1931, 0.479, 0.1096],
                                    [0.4444, 0.5569],
                                    [0.5625, 0.675, 0.479, 0.6404],
                                    [0.5625, 0.75],
                                    [0, 0.75]
                                ]),
                        prism(Z_DIRECTION, 0.7, 1, [hexagon([0, 0], 0.5)])
                    ],
                    // The tapped hole, and the cable's, across it
                    concatenateArrays([through([hole]), [cylinder(Y_DIRECTION, [0.225, -0.275], 0.2165, -0.6, 0.6)]])
                ]);
        return { "holes" : [hole] };
    };

// The cable clamp's holes: its bolts through the crossbar, and the screws that close it
const CLAMP_MOUNTING = grid([-0.75, 0.75], [-0.5, 0.5]);
const CLAMP_SCREWS = grid([-0.5, 0.5], [-0.75, 0, 0.75]);

const buildClampBase = function(context is Context, id is Id, appearance is Color) returns map
    {
        const thickness = 0.188;
        const holes = concatenateArrays([
                    mapArray(CLAMP_MOUNTING, point => tappedHole(Z_DIRECTION, point, 0, thickness)),
                    mapArray(CLAMP_SCREWS, point => mergeMaps(tappedHole(Z_DIRECTION, point, thickness, 0), { "set" : "clamp" }))
                ]);
        buildPiece(context, id, appearance, [[prism(Z_DIRECTION, 0, thickness, [roundedRectangle([-1, -1], [1, 1], 0.25)])], through(holes)]);
        return { "holes" : holes, "connectors" : ends(thickness) };
    };

const buildClampTop = function(context is Context, id is Id, appearance is Color) returns map
    {
        const thickness = 0.125;
        const holes = mapArray(CLAMP_SCREWS, point => mountingHole(Z_DIRECTION, point, 0.201, thickness, 0, undefined));
        const past = mapArray(CLAMP_MOUNTING, point => cylinder(Z_DIRECTION, point, 0.201, 0, thickness));
        buildPiece(context, id, appearance, [
                    [prism(Z_DIRECTION, 0, thickness, [roundedRectangle([-1, -1], [1, 1], 0.25)])],
                    through(concatenateArrays([holes, past]))
                ]);
        return { "holes" : holes };
    };

/** Its coil, centered on its spool's axis, and the start of its strip, off its +X side along +Y. */
const buildSpring = function(context is Context, id is Id, appearance is Color) returns map
    {
        const width = 1.25;
        const outside = 1.9;
        const strip = 0.02;
        const holeY = 1.5;
        const hole = mountingHole(X_DIRECTION, [holeY, 0], CLEARANCE_10, outside / 2 - strip, outside / 2, "end");
        buildPiece(context, id, appearance, [
                    [
                        tube([0, 0, -width / 2], Z_DIRECTION, 1.5, outside, width),
                        prism(X_DIRECTION, outside / 2 - strip, outside / 2, [rectangle([0, -width / 2], [1.75, width / 2])])
                    ],
                    through([hole])
                ]);
        return { "holes" : [hole] };
    };

/** An L, its ear on +Y holding one end of the spool's bolt. */
const buildSpringBracket = function(context is Context, id is Id, appearance is Color) returns map
    {
        const web = 0.188;
        const inner = 0.5;
        const axleZ = 1.063;
        const holes = mapArray([-0.25, 0.25], y => tappedHole(Z_DIRECTION, [0, y], 0, web));
        const axleHole = mergeMaps(mountingHole(Y_DIRECTION, [axleZ, 0], 0.265, inner + web, inner, "axleHoles"), { "spec" : CLEARANCE_HOLE_1_4 });
        buildPiece(context, id, appearance, [
                    [
                        prism(Z_DIRECTION, 0, web, [roundedLoop(rectangle([-0.5, -0.5], [0.5, inner + web]), [0.25, 0.25, 0, 0])]),
                        prism(Y_DIRECTION, inner, inner + web, [roundedLoop(rectangle([0, -0.5], [1.438, 0.5]), [0, 0.25, 0.25, 0])]),
                        prism(X_DIRECTION, -0.5, 0.5, [[
                                        [0.375, 0.15],
                                        [0.52, 0.15],
                                        [0.52, 0.313],
                                        [inner, 0.313],
                                        [0.375, web, 0.4634, 0.2246]
                                    ]])
                    ],
                    through(append(holes, axleHole))
                ]);
        return { "holes" : append(holes, axleHole) };
    };

const buildSpringSpool = function(context is Context, id is Id, appearance is Color) returns map
    {
        const length = 1.3;
        const bore = 0.1375;
        buildPiece(context, id, appearance, [[turned([0, 0, 0], Z_DIRECTION, [
                                [bore, 0],
                                [0.5725, 0],
                                [0.6975, 0.125],
                                [0.6975, length - 0.125],
                                [0.5725, length],
                                [bore, length]
                            ])]]);
        return { "connectors" : ends(length) };
    };

/** Its wide face at the origin, against the spool. */
const buildSpringRetainer = function(context is Context, id is Id, appearance is Color) returns map
    {
        const thickness = 0.15;
        buildPiece(context, id, appearance, [[turned([0, 0, 0], Z_DIRECTION, [
                                [0.1375, 0],
                                [0.9625, 0],
                                [0.9625, 0.05],
                                [0.8625, thickness],
                                [0.1375, thickness]
                            ])]]);
        return { "connectors" : ends(thickness) };
    };

/** The spring on its spool between two brackets, whose tapped faces sit on a tube, its strip running off along +X. */
const buildSpringKit = function(context is Context, id is Id, appearance is Color) returns map
    {
        const axleZ = 1.063;
        const bracketY = 1.5005;
        const seat = bracketY - 0.5;
        const at = (y, x, z) => coordSystem(vector(0, y, z == Z_DIRECTION ? 0 : axleZ) * inch, x, z);
        const pieces = {
                "spring" : { "build" : buildSpring, "color" : APPEARANCES.GOLD, "place" : at(0, Z_DIRECTION, Y_DIRECTION) },
                "spool" : { "build" : buildSpringSpool, "color" : appearance, "place" : at(-0.65, Z_DIRECTION, Y_DIRECTION) },
                "retainer1" : { "build" : buildSpringRetainer, "color" : appearance, "place" : at(0.65 - JOIN, Z_DIRECTION, Y_DIRECTION) },
                "retainer2" : { "build" : buildSpringRetainer, "color" : appearance, "place" : at(JOIN - 0.65, Z_DIRECTION, -Y_DIRECTION) },
                "bracket1" : { "build" : buildSpringBracket, "color" : appearance, "place" : at(-bracketY, X_DIRECTION, Z_DIRECTION) },
                "bracket2" : { "build" : buildSpringBracket, "color" : appearance, "place" : at(bracketY, -X_DIRECTION, Z_DIRECTION) }
            };
        for (var name, piece in pieces)
        {
            piece.build(context, id + name, piece.color);
            opTransform(context, id + (name ~ "Place"), { "bodies" : qCreatedBy(id + name, EntityType.BODY)->qBodyType(BodyType.SOLID), "transform" : toWorld(piece.place) });
        }
        // Holds the coil to the spool, which it's wound loosely on
        buildPiece(context, id + "core", appearance, [[cylinder(Y_DIRECTION, [axleZ, 0], 1.51, -0.6, 0.6)]]);
        buildPiece(context, id + "bolt", BLACK, [
                    [turned([0, 0, axleZ], Y_DIRECTION, [
                                    [0, -1.25 - seat + 1],
                                    [0.18, -1.25 - seat + 1],
                                    [0.1875, -1.24 - seat + 1],
                                    [0.1875, JOIN - seat],
                                    [0.14, JOIN - seat],
                                    [0.14, seat - JOIN],
                                    [0.125, seat - JOIN],
                                    [0.125, 1.25],
                                    [0, 1.25]
                                ])],
                    [hexSocket([0, 0, axleZ], -Y_DIRECTION, 0.1875, seat + 0.25, 0.12)]
                ]);
        buildPiece(context, id + "nut", ZINC_COATED_STEEL, [[prism(Y_DIRECTION, seat - JOIN, seat + 0.3, [hexagon([axleZ, 0], 0.4375)])]]);
        return {
                "holes" : concatenateArrays(mapArray([-bracketY, bracketY], y => mapArray([-0.25, 0.25], past => tappedHole(Z_DIRECTION, [0, y + past], 0, 0.188)))),
                "connectors" : { "axle" : { "at" : [0, 0, axleZ], "zAxis" : Y_DIRECTION } }
            };
    };
