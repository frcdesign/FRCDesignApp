FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums its motor is of
export import(path : "motors/libraryMotor.fs", version : "");
export import(path : "planetaries/planetaryTables.gen.fs", version : "");

/**
 * WCP's PlanetaryX with its SplineXS input and 1/2 in hex socket output, in millimeters, from FRCDesignLib's CAD of it with
 * three 3:1 stages. It sits as its block does: its input's face is on the XY plane, and its output faces down.
 */

const BLOCK = 19.05;
const HALF_LENGTH = 31.75;
const HALF_WIDTH = 25.4;
const SCREWS = [[27.78, 21.43], [-27.78, 21.43], [-27.78, -21.43], [27.78, -21.43]];
const SCREW_SEAT = -12.7;
// What joins each block to the next, which is otherwise just apart from it, to show where one ends
const CORE = 24;
const SEAM = 0.06;
const HOLES_10_32 = TAPPED_HOLE_10_32.holeDiameter / millimeter;
const FACE_TAPPED = [[25.4, 12.7], [-25.4, 12.7], [-25.4, -12.7], [25.4, -12.7]];
const FACE_CLEARANCE = [[25.4, 0], [-25.4, 0], [15.13, 8.73], [-15.13, -8.73]];
const FACE_HOLE_DEPTH = 8.73;
const OUTPUT_HOLES = [[25.4, 0], [-25.4, 0], [17.96, 17.96], [-17.96, 17.96], [-17.96, -17.96], [17.96, -17.96]];
const OUTPUT_HOLE_DEPTH = 17.46;
const CARRIER_HOLES = [[9.525, 0], [4.763, 8.249], [-4.763, 8.249], [-9.525, 0], [-4.763, -8.249], [4.763, -8.249]];

/** Builds a PlanetaryX. `definition` holds its feature's parameters (planetaries.fs). */
export function buildPlanetaryX(context is Context, id is Id, definition is map)
{
    var gearSets = [definition.ratio1];
    if (definition.stages != PlanetaryXStageCount.STAGES_1)
    {
        gearSets = append(gearSets, definition.ratio2);
    }
    if (definition.stages == PlanetaryXStageCount.STAGES_3)
    {
        gearSets = append(gearSets, definition.ratio3);
    }
    const outputTop = -BLOCK * (size(gearSets) + 1);
    const bottom = outputTop - BLOCK;
    const hasMotor = definition.motor != LibraryMotor.NONE;

    buildInput(context, id + "input", !hasMotor);
    var ratio = 1;
    for (var i, gearSet in gearSets)
    {
        ratio *= PLANETARY_X_RATIOS[gearSet];
        const top = -BLOCK * (i + 1);
        buildPiece(context, id + ("stage" ~ i), BLACK, [
                    [prism(Z_DIRECTION, top - BLOCK + SEAM, top - SEAM, [stageOutline()]), cylinder(Z_DIRECTION, [0, 0], CORE, top - 1, top + 1)]
                ], millimeter);
    }
    buildOutput(context, id + "output", outputTop);

    var motor;
    if (hasMotor)
    {
        // Its bump or wires clear of the screws that hold it
        const turn = definition.motor == LibraryMotor.KRAKEN_X60 || definition.motor == LibraryMotor.KRAKEN_X44 ? 90 * degree : 0 * degree;
        motor = {
                "motor" : definition.motor,
                "wiring" : definition.wiring,
                "mounted" : true,
                "place" : toWorld(coordSystem(vector(0, 0, -0.05) * millimeter, vector(cos(turn), sin(turn), 0), -Z_DIRECTION))
            };
        buildLibraryMotor(context, id + "motor", motor);
    }

    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    for (var i, hole in concatenateArrays([
                    sideHoles(SCREW_SEAT, [6.35, 6.35, 7.94], -6.35),
                    sideHoles(outputTop - 6.35, [10.29, 6.9, 11.43], outputTop - 6.35),
                    hasMotor ? [] : mapArray(FACE_TAPPED, center => ({ "start" : append(center, 0), "direction" : -Z_DIRECTION, "length" : FACE_HOLE_DEPTH })),
                    mapArray(OUTPUT_HOLES, center => ({ "start" : append(center, bottom), "direction" : Z_DIRECTION, "length" : OUTPUT_HOLE_DEPTH, "set" : "output" }))
                ]))
    {
        markHolesAt(context, id + ("hole" ~ i), body, [{
                        "start" : vector(hole.start) * millimeter,
                        "direction" : hole.direction,
                        "length" : hole.length * millimeter,
                        "blind" : true,
                        "set" : hole.set
                    }], TAPPED_HOLE_10_32);
    }
    if (hasMotor)
    {
        printLibraryMotor(context, id + "print", body, motor);
    }
    for (var name, z in { "mateConnector" : bottom, "inputMateConnector" : 0, "shaftMateConnector" : bottom + 0.25 })
    {
        opMateConnector(context, id + name, { "coordSystem" : coordSystem(vector(0, 0, z) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));

    const properties = { "name" : "PlanetaryX (" ~ ratio ~ ":1)", "vendor" : "West Coast Products", "url" : PLANETARY_X_PAGE };
    const motorWeight = hasMotor ? motorMass(definition.motor, definition.wiring) : 0 * kilogram;
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : properties.name });
    setDescription(context, body, properties);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : properties.vendor });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : ALUMINUM });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : PLANETARY_X_MASS + PLANETARY_X_STAGE_MASS * size(gearSets) + motorWeight });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : BLACK });
}

/** Holes in its four sides: a pair at `z` on each, `depths` for those across Y, the one between them at `middleZ`, and those across X. */
const sideHoles = function(z is number, depths is array, middleZ is number) returns array
    {
        return concatenateArrays(mapArray([1, -1], side => [
                            { "start" : [-12.7, side * HALF_WIDTH, z], "direction" : -side * Y_DIRECTION, "length" : depths[0] },
                            { "start" : [12.7, side * HALF_WIDTH, z], "direction" : -side * Y_DIRECTION, "length" : depths[0] },
                            { "start" : [0, side * HALF_WIDTH, middleZ], "direction" : -side * Y_DIRECTION, "length" : depths[1] },
                            { "start" : [side * HALF_LENGTH, -12.7, z], "direction" : -side * X_DIRECTION, "length" : depths[2] },
                            { "start" : [side * HALF_LENGTH, 12.7, z], "direction" : -side * X_DIRECTION, "length" : depths[2] }
                        ]));
    };

/** What cuts `holes`, as `sideHoles` gives them. */
const cutSideHoles = function(holes is array) returns array
    {
        return mapArray(holes, function(hole is map) returns map
            {
                const alongX = abs(hole.direction[0]) == 1;
                const at = hole.start[alongX ? 0 : 1];
                const inside = at + hole.direction[alongX ? 0 : 1] * hole.length;
                const out = at > 0 ? at + 1 : at - 1;
                return cylinder(alongX ? X_DIRECTION : Y_DIRECTION, alongX ? [hole.start[1], hole.start[2]] : [hole.start[2], hole.start[0]], HOLES_10_32, min(inside, out), max(inside, out));
            });
    };

const plainOutline = function() returns array
    {
        return roundedRectangle([-HALF_LENGTH, -HALF_WIDTH], [HALF_LENGTH, HALF_WIDTH], 3.97);
    };

/** From one end's middle to the other's, along its +Y side: `side` is that at its +X end, going up. */
const outlineOf = function(side is array) returns array
    {
        const quarter = concatenateArrays([side, [[31.31, 23.27], [27.78, HALF_WIDTH, 30.27, 24.73]]]);
        const half = concatenateArrays([quarter, mapArray(turnedBack(quarter), point => size(point) == 4 ? [-point[0], point[1], -point[2], point[3]] : [-point[0], point[1]])]);
        return concatenateArrays([half, mapArray(half, point => size(point) == 4 ? [-point[0], -point[1], -point[2], -point[3]] : [-point[0], -point[1]])]);
    };

const stageOutline = function() returns array
    {
        return outlineOf([[28.54, 0.5], [28.26, 4.22], [26.74, 10.22], [26.74, 11.32], [27.12, 12.34], [31.52, 20.08]]);
    };

/** The block its motor bolts to, its corners open for its screws' heads. It's `open` to show where a motor's shaft goes. */
function buildInput(context is Context, id is Id, open is boolean)
{
    const pocket = side => [[side * 33, -10.8], [side * 29.52, -4.82], [side * 22.62, -4.82], [side * 19.82, 0], [side * 22.62, 4.82], [side * 29.52, 4.82], [side * 33, 10.8]];
    // What's outside each screw's head, at the block's corner
    const corners = mapArray(SCREWS, function(center is array) returns array
        {
            const far = [center[0] > 0 ? 33 : -33, center[1] > 0 ? 27 : -27];
            return rectangle([min(center[0], far[0]), min(center[1], far[1])], [max(center[0], far[0]), max(center[1], far[1])]);
        });
    const face = open ? [
                    cylinder(Z_DIRECTION, [0, 0], 19.12, -14, 1),
                    prism(Z_DIRECTION, -FACE_HOLE_DEPTH, 1, mapArray(FACE_TAPPED, center => circle(center, HOLES_10_32))),
                    prism(Z_DIRECTION, -3, 1, concatenateArrays([
                                mapArray(FACE_CLEARANCE, center => circle(center, 5)),
                                [circle([12.55, -7.25], 4.33), circle([-12.55, 7.25], 4.33), circle([0, 12.5], 3.2), circle([0, -12.5], 3.2)]
                            ]))
                ] : [];
    buildPiece(context, id + "block", BLACK, [
                [prism(Z_DIRECTION, SCREW_SEAT - 0.8, 0, [plainOutline()]), prism(Z_DIRECTION, SEAM - BLOCK, SCREW_SEAT - 0.7, [stageOutline()])],
                concatenateArrays([
                            [
                                prism(Z_DIRECTION, SCREW_SEAT, 1, mapArray(SCREWS, center => circle(center, 9.2))),
                                prism(Z_DIRECTION, SCREW_SEAT, 1, corners),
                                prism(Z_DIRECTION, -BLOCK - 1, -3.18, [pocket(1), pocket(-1)])
                            ],
                            cutSideHoles(sideHoles(SCREW_SEAT, [6.35, 6.35, 7.94], -6.35)),
                            face
                        ])
            ], millimeter);
    if (open)
    {
        // Its coupler, with the 15 grooves of a SplineXS bore
        const grooves = concatenateArrays(mapArray(range(0, 14), i => [[4.2 * cos(24 * i * degree), 4.2 * sin(24 * i * degree)], [3.5 * cos((24 * i + 12) * degree), 3.5 * sin((24 * i + 12) * degree)]]));
        buildPiece(context, id + "coupler", STEEL_GRAY, [
                    [turned([0, 0, 0], Z_DIRECTION, [[0, -15], [9.6, -15], [9.6, -11.8], [5.82, -5.76], [0, -5.76]])],
                    [prism(Z_DIRECTION, -14.5, -5, [grooves])]
                ], millimeter);
    }
    buildPiece(context, id + "screws", BLACK, [
                mapArray(SCREWS, center => turned(append(center, SCREW_SEAT), Z_DIRECTION, [[0, -3], [2.41, -3], [2.41, 0.05], [3.962, 0.05], [3.962, 4.4], [3.5, 4.826], [0, 4.826]])),
                mapArray(SCREWS, center => hexSocket(append(center, SCREW_SEAT), Z_DIRECTION, 3.97, 4.826, 2.4))
            ], millimeter);
}

/** Its output, down from `top`: its block, the bearing in it and its carrier, with a hex socket, a bolt's hole and a ring of holes. */
function buildOutput(context is Context, id is Id, top is number)
{
    const bottom = top - BLOCK;
    const notch = side => mapArray([
                [33, -21.5], [31.48, -19.98], [29.14, -17.7], [25.96, -17.42], [23.78, -15.92], [23.5, -13.28], [24.88, -10.36], [26.56, -4.74], [28.68, -2.24], [29.36, 0],
                [28.68, 2.24], [26.56, 4.74], [24.88, 10.36], [23.5, 13.28], [23.78, 15.92], [25.96, 17.42], [29.14, 17.7], [31.48, 19.98], [33, 21.5]
            ], point => [side * point[0], point[1]]);
    buildPiece(context, id + "block", BLACK, [
                [prism(Z_DIRECTION, bottom, top - SEAM, [outlineOf([[29.42, 0.3], [28.9, 3.5], [HALF_LENGTH, 8.74], [HALF_LENGTH, 21.43]])]), cylinder(Z_DIRECTION, [0, 0], CORE, top - 1, top + 1)],
                concatenateArrays([
                            [
                                prism(Z_DIRECTION, bottom - 1, bottom + 6.86, [notch(1), notch(-1)]),
                                cylinder(Z_DIRECTION, [0, 0], 37, bottom - 1, bottom + 2),
                                cylinder(Z_DIRECTION, [0, 0], 27.1, bottom - 1, bottom + 14),
                                prism(Z_DIRECTION, bottom - 1, bottom + OUTPUT_HOLE_DEPTH, mapArray(OUTPUT_HOLES, center => circle(center, HOLES_10_32)))
                            ],
                            cutSideHoles(sideHoles(top - 6.35, [10.29, 6.9, 11.43], top - 6.35))
                        ])
            ], millimeter);
    buildPiece(context, id + "bearing", LIGHT_GRAY, [
                [tube([0, 0, bottom + 1.26], Z_DIRECTION, 27, 37.1, 3)],
                [tube([0, 0, bottom], Z_DIRECTION, 30, 33.52, 1.9)]
            ], millimeter);
    buildPiece(context, id + "shield", color(0.79, 0.75, 0.64), [[tube([0, 0, bottom + 1.38], Z_DIRECTION, 29.9, 33.62, 1)]], millimeter);
    buildPiece(context, id + "carrier", STEEL_GRAY, [
                [cylinder(Z_DIRECTION, [0, 0], 27.28, bottom + 0.25, bottom + 15)],
                [
                    prism(Z_DIRECTION, bottom - 1, bottom + 9.53, concatenateArrays([[hexagon([0, 0], 12.75)], mapArray(CARRIER_HOLES, center => circle(center, 3))])),
                    cylinder(Z_DIRECTION, [0, 0], 5.13, bottom, bottom + 14.5)
                ]
            ], millimeter);
}
