FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enums its motors are of
export import(path : "motors/libraryMotor.fs", version : "");
export import(path : "planetaries/planetaryTables.gen.fs", version : "");
import(path : "pulleys/pulleyBody.fs", version : "");
import(path : "pulleys/pulleyTables.gen.fs", version : "");

/**
 * REV's gearboxes of two plates round a MAXSpline output, in millimeters, from their STEP files: the MAX 180 Degree Gearbox
 * and the Through Bore Gearbox with two motors. The output's axis is Z. The bottom plate's outside is on the XY plane, and
 * the motors stand on the top plate.
 */

const TOP = 41.275;
const PLATE = 6.35;
const POCKET = 3.175;
const POST = 9.55;
const TAP = TAPPED_HOLE_10_32.holeDiameter / millimeter;
const CLEARANCE = 5;
const BEARING = 42;
// Holds each motor off its plate, joined only by its screws: the offline modeler can't join their faces over the plate's cutouts
const GAP = 0.02;
const BOLT_RADIUS = 25.4;
const PLATE_COLOR = BLACK;
const GEAR_COLOR = color(0.32, 0.32, 0.34);

/** #10-32, round each plate's bearing. */
const BOLTS = mapArray([0, 90, 180, 270, 33.69, 56.31, 123.69, 146.31, 213.69, 236.31, 303.69, 326.31],
    angle => [BOLT_RADIUS * cos(angle * degree), BOLT_RADIUS * sin(angle * degree)]);

/** Builds a MAX 180 Degree Gearbox. `definition` holds its feature's parameters (planetaries.fs). */
export function buildMax180Gearbox(context is Context, id is Id, definition is map)
{
    const ratio = MAX_180_RATIOS[definition.ratio];
    const motorX = ratio.center;
    const posts = [[-30.16, 20.64], [-30.16, -20.64], [35.66, 0]];
    const motorScrews = [[motorX + 17.96, 17.96], [motorX - 17.96, -17.96]];

    // Its lightening, half of it: the rest mirrors it about X
    const windows = [
            roundedLoop([[62.7, -22.2], [82.2, -22.2], [82.2, -12.5], [62.7, -12.5]], [3.2, 3.2, 2, 2]),
            roundedLoop([[42.9, -1.58], [55.9, -1.58], [59.9, -10], [58.6, -13.4], [54.5, -14.2], [48.4, -12.9], [42.9, -6]], [2.8, 2, 2, 1.5, 1.5, 1.5, 1.5]),
            roundedLoop([[24.3, -22.2], [46.1, -22.2], [46.1, -14.9], [37.8, -5.6], [34, -5.1], [30.3, -2.9], [23.1, -6], [23.1, -9], [25.9, -13]], [3.2, 3.2, 2, 2, 2, 1.5, 1.5, 1.5, 2]),
            roundedLoop([[-31.76, -4.2], [-28.4, -4.2], [-23.1, -5.6], [-23.1, -9], [-25.7, -12.4], [-27, -15.9], [-31.76, -15.9]], [2.5, 1.5, 2, 2, 2, 2, 2.5])
        ];
    const ends = [roundedLoop([[85.3, -10], [89.9, -14.2], [98.42, -13.2], [98.42, 13.2], [89.9, 14.2], [85.3, 10], [88.9, 0]], [1.5, 2, 3, 3, 2, 1.5, 9])];
    buildPiece(context, id + "topPlate", PLATE_COLOR, [
                [prism(Z_DIRECTION, TOP - PLATE, TOP, [[
                                    [101.6, 22.22], [98.42, 25.4], [7.66, 25.4], [5.8, 26], [1.58, 30.16], [-1.58, 30.16], [-5.8, 26], [-7.66, 25.4], [-31.76, 25.4], [-34.92, 22.22],
                                    [-34.92, -22.22], [-31.76, -25.4], [-7.66, -25.4], [-5.8, -26], [-1.58, -30.16], [1.58, -30.16], [5.8, -26], [7.66, -25.4], [98.42, -25.4], [101.6, -22.22]
                                ]])],
                [
                    prism(Z_DIRECTION, TOP - PLATE - 1, TOP + 1, concatenateArrays([windows, mapArray(windows, loop => mirroredLoop(loop, 1)), ends])),
                    prism(Z_DIRECTION, TOP - PLATE - 1, TOP + 1, concatenateArrays(mapArray([[1, 1], [1, -1], [-1, 1], [-1, -1]],
                                    side => mapArray([76.2, 68.78], center => circle([center + side[0] * 17.96, side[1] * 17.96], CLEARANCE))))),
                    prism(Z_DIRECTION, TOP - PLATE - 1, TOP + 1, concatenateArrays([
                                    [hull([[68.78, 0, 9.7], [76.2, 0, 9.7]]), circle([0, 0], BEARING)],
                                    mapArray(BOLTS, center => circle(center, TAP))
                                ]))
                ]
            ], millimeter);
    buildPiece(context, id + "bottomPlate", PLATE_COLOR, [
                [prism(Z_DIRECTION, 0, PLATE, [concatenateArrays([
                                    [[-34.92, 22.22], [-34.92, -22.22], [-31.76, -25.4], [-7.66, -25.4], [-5.8, -26], [-1.58, -30.16], [1.58, -30.16], [5.8, -26], [7.66, -25.4], [15.4, -25.34], [17.4, -24.5]],
                                    [[39, -3.4], [40.42, 0], [39, 3.4]],
                                    [[17.4, 24.5], [15.4, 25.34], [7.66, 25.4], [5.8, 26], [1.58, 30.16], [-1.58, 30.16], [-5.8, 26], [-7.66, 25.4], [-31.76, 25.4]]
                                ])])],
                [
                    prism(Z_DIRECTION, -1, PLATE + 1, concatenateArrays([[circle([0, 0], BEARING)], mapArray(BOLTS, center => circle(center, TAP))])),
                    prism(Z_DIRECTION, -1, POCKET, [slot(posts[0], [-41, 31.5], 9.53), slot(posts[1], [-41, -31.5], 9.53), slot(posts[2], [50, 0], 9.53)])
                ]
            ], millimeter);
    buildPosts(context, id + "posts", posts);
    buildOutput(context, id + "output");
    const open = definition.motor == LibraryMotor.NONE;
    if (!open)
    {
        buildMotorScrews(context, id + "motorScrews", motorScrews);
    }

    // Its belt runs where both pulleys' teeth do
    const middle = 21.51;
    const pulleys = PULLEYS[PulleyVendor.REV][PulleyBelt.RT25];
    const large = pulleys[PulleyBore.MAX_SPLINE][PulleyTeeth.T24_PLASTIC][PulleyWidth.IN_1_2];
    const small = pulleys[PulleyBore.HEX_1_2][PulleyTeeth.T12_ALUMINUM][PulleyWidth.IN_1_2];
    const isEven = definition.ratio == Max180Ratio.RATIO_1;
    placePulley(context, id + "outputPulley", large, [0, 0, middle], 24, BLACK);
    placePulley(context, id + "motorPulley", isEven ? large : small, [motorX, 0, middle], 11, isEven ? BLACK : LIGHT_GRAY);
    if (isEven)
    {
        buildPiece(context, id + "adapter", GEAR_COLOR, [[tube([motorX, 0, middle - 7.6], Z_DIRECTION, 11, 34.9, 15.2)]], millimeter);
        const heads = mapArray(range(0, 4), i => [motorX + 12.7 * cos((45 + 72 * i) * degree), 12.7 * sin((45 + 72 * i) * degree)]);
        buildPiece(context, id + "adapterScrews", STEEL_GRAY, [mapArray(heads, center => cylinder(Z_DIRECTION, center, 7.95, middle - 9.2, middle - 7))], millimeter);
    }
    buildMotorShaft(context, id + "motorShaft", [motorX, 0], middle - (isEven ? 10.6 : 9.7), middle + (isEven ? 10.6 : 9.7), 6.6, open);
    const beltPath = function(inside is number) returns array
        {
            return hull([[0, 0, 25.48 - inside], [motorX, 0, (isEven ? 25.48 : 13.34) - inside]]);
        };
    buildPiece(context, id + "belt", color(0.16, 0.16, 0.16), [
                [prism(Z_DIRECTION, middle - 6.35, middle + 6.35, [beltPath(0)])],
                [prism(Z_DIRECTION, middle - 7, middle + 7, [beltPath(3.67)])]
            ], millimeter);

    finish(context, id, definition, [{ "center" : [motorX, 0], "turns" : MAX_180_TURNS, "side" : 1 }], {
                "name" : "MAX 180 Degree Gearbox (" ~ ratio.name ~ ")",
                "partNumber" : "REV-25-2741",
                "url" : MAX_180_PAGE,
                "mass" : ratio.mass
            });
}

// How far each motor is turned for its holes to meet its screws, from its bump or wires pointing away from the output
const MAX_180_TURNS = {
        LibraryMotor.KRAKEN_X60 : 15 * degree,
        LibraryMotor.NEO_VORTEX : 90 * degree,
        LibraryMotor.NEO_2_0 : 90 * degree,
        LibraryMotor.NEO : 90 * degree,
        LibraryMotor.FALCON_500_V1_V2 : -15 * degree,
        LibraryMotor.FALCON_500_V3 : -15 * degree,
        LibraryMotor.CIM : 45 * degree
    };
const THROUGH_BORE_TURNS = {
        LibraryMotor.KRAKEN_X60 : 0 * degree,
        LibraryMotor.NEO_VORTEX : 45 * degree,
        LibraryMotor.NEO_2_0 : 45 * degree,
        LibraryMotor.NEO : 45 * degree,
        LibraryMotor.FALCON_500_V1_V2 : 30 * degree,
        LibraryMotor.FALCON_500_V3 : 30 * degree,
        LibraryMotor.CIM : 90 * degree
    };

const MOTOR_X = 45.72;
const MODULE = 1.27;
const PINION = 12;

/** Builds a Through Bore Gearbox with two motors, along X. `definition` holds its feature's parameters (planetaries.fs). */
export function buildThroughBoreGearbox(context is Context, id is Id, definition is map)
{
    const ratio = THROUGH_BORE_RATIOS[definition.ratio];
    const posts = [[35.2, 27.46], [35.2, -27.46], [-35.2, 27.46], [-35.2, -27.46]];
    const quarter = loops => concatenateArrays(mapArray(loops, loop => [loop, mirroredLoop(loop, 0), mirroredLoop(loop, 1), mirroredLoop(mirroredLoop(loop, 0), 1)]));

    buildPiece(context, id + "topPlate", PLATE_COLOR, [
                [prism(Z_DIRECTION, TOP - PLATE, TOP, [hull([
                                    [46.2, 0, 13], [44.6, 24.6, 6], [35.2, 26.2, 6], [-35.2, 26.2, 6], [-44.6, 24.6, 6],
                                    [-46.2, 0, 13], [-44.6, -24.6, 6], [-35.2, -26.2, 6], [35.2, -26.2, 6], [44.6, -24.6, 6]
                                ])])],
                [
                    prism(Z_DIRECTION, TOP - PLATE - 1, TOP + 1, quarter([
                                    roundedLoop([[21.5, 13.1], [25, 2], [32.2, 2], [36.8, 10.1], [45.8, 13.5], [50.1, 13.3], [50.1, 15.8], [47.2, 20.7], [43.4, 21.1], [39.6, 24.3], [36.2, 22.3], [33.3, 22.3]],
                                        [2, 1.8, 1.8, 3, 3, 1.2, 1.2, 1.8, 2, 1, 2, 1.8]),
                                    roundedLoop([[4.56, 28.24], [4.56, 24.9], [11.3, 22.6], [15.9, 24.75], [20.9, 20.1], [23.4, 20.7], [30.1, 26.1], [30.1, 28.24]], [1.8, 1.8, 1.5, 4, 1.8, 1.8, 1, 1])
                                ])),
                    prism(Z_DIRECTION, TOP - PLATE - 1, TOP + 1, concatenateArrays([
                                    [circle([0, 0], BEARING), circle([MOTOR_X, 0], 19.1), circle([-MOTOR_X, 0], 19.1)],
                                    concatenateArrays(mapArray([1, -1], side => mapArray([1, -1], end => circle([end * MOTOR_X, side * BOLT_RADIUS], CLEARANCE)))),
                                    concatenateArrays(mapArray([1, -1], side => mapArray([1, -1], end => circle([end * 15.7, side * 19.98], TAP))))
                                ]))
                ]
            ], millimeter);
    // Its bolt circle, but where its lightening is
    const bolts = [[0, BOLT_RADIUS], [0, -BOLT_RADIUS], [BOLT_RADIUS, 0], [-BOLT_RADIUS, 0], [14.08, -21.14], [-14.08, 21.14], [21.14, 14.08], [-21.14, -14.08]];
    const bottomWindows = [
            roundedLoop([[4.6, 28.24], [4.6, 25.3], [10.6, 22.6], [18, 17.4], [27.56, 24], [27.56, 28.24]], [1.4, 1.4, 2, 2.5, 2, 2]),
            roundedLoop([[31.1, 3.48], [34, 19.2], [31.1, 20.7], [29.8, 20.7], [25.4, 17], [26, 14], [23.5, 9.5], [24.3, 5.4], [28.5, 3.48]], [1.8, 1.8, 1.2, 1.2, 1.2, 3, 1.5, 2, 1.8]),
            roundedLoop([[16.6, -28.24], [16.6, -25.7], [19.3, -20.2], [21.2, -19.2], [27.56, -24], [27.56, -28.24]], [1.8, 1.8, 1.5, 1.5, 2, 2]),
            roundedLoop([[4.6, -28.24], [4.6, -25], [9, -23.3], [11.6, -26], [10.8, -28.24]], [1.6, 1.6, 1.6, 1.4, 1.2]),
            roundedLoop([[31.1, -3.48], [34, -19.2], [31.1, -20.7], [29.8, -20.7], [21.5, -14], [24.3, -5.4], [28.5, -3.48]], [1.8, 1.8, 1.5, 1.5, 2, 2, 1.8])
        ];
    buildPiece(context, id + "bottomPlate", PLATE_COLOR, [
                [prism(Z_DIRECTION, 0, PLATE, [concatenateArrays([
                                    [[32.4, -32.2], [38, -30.7], [39.95, -27.3], [34.7, 0], [39.95, 27.3], [38, 30.7], [32.4, 32.2]],
                                    [[-32.4, 32.2], [-38, 30.7], [-39.95, 27.3], [-34.7, 0], [-39.95, -27.3], [-38, -30.7], [-32.4, -32.2]]
                                ])])],
                [
                    prism(Z_DIRECTION, -1, PLATE + 1, concatenateArrays([bottomWindows, mapArray(bottomWindows, loop => mirroredLoop(mirroredLoop(loop, 0), 1))])),
                    prism(Z_DIRECTION, -1, PLATE + 1, concatenateArrays([[circle([0, 0], BEARING)], mapArray(bolts, center => circle(center, TAP))])),
                    prism(Z_DIRECTION, -1, POCKET, mapArray(posts, post => slot(post, [post[0] * 1.4, post[1] * 1.4], 9.4)))
                ]
            ], millimeter);
    buildPosts(context, id + "posts", posts);
    buildOutput(context, id + "output");
    const open = definition.motor == LibraryMotor.NONE;
    if (!open)
    {
        buildMotorScrews(context, id + "motorScrews", concatenateArrays(mapArray([1, -1], end => [[end * MOTOR_X, BOLT_RADIUS], [end * MOTOR_X, -BOLT_RADIUS]])));
    }

    buildGear(context, id + "outputGear", { "teeth" : ratio.output, "center" : [0, 0], "from" : 18.7, "to" : 28.25, "firstTooth" : 0.5 });
    // Room for its motors' gears is what its center distance leaves
    const shift = MOTOR_X / MODULE - (ratio.motor + ratio.output) / 2;
    for (var end in [1, -1])
    {
        const gear = { "teeth" : ratio.motor, "center" : [end * MOTOR_X, 0], "from" : 18.6, "to" : 28.35, "firstTooth" : 0, "shift" : shift };
        buildGear(context, id + ("motorGear" ~ end), gear);
        // A pinion is on its shaft itself
        const isPinion = ratio.motor <= PINION;
        buildMotorShaft(context, id + ("motorShaft" ~ end), gear.center, isPinion ? undefined : 12.8, 33.6, 6.4, open);
        if (open)
        {
            // Holds its gear, which nothing else touches
            buildPiece(context, id + ("web" ~ end), STEEL_GRAY, [[
                            tube(append(gear.center, isPinion ? 27 : 33), Z_DIRECTION, 8.2, 11.5, isPinion ? 8.5 : 2.5),
                            tube(append(gear.center, 35), Z_DIRECTION, 8.2, 19.6, 1)
                        ]], millimeter);
        }
    }

    finish(context, id, definition, [
                { "center" : [MOTOR_X, 0], "turns" : THROUGH_BORE_TURNS, "side" : 1 },
                { "center" : [-MOTOR_X, 0], "turns" : THROUGH_BORE_TURNS, "side" : -1 }
            ], {
                "name" : "Through Bore Gearbox - 2 Motor (" ~ ratio.name ~ ")",
                "partNumber" : "REV-21-2099",
                "url" : THROUGH_BORE_PAGE,
                "mass" : THROUGH_BORE_MASS,
                "bolts" : bolts
            });
}

/** The posts between the plates, and their screws' heads in the bottom plate's pockets. */
function buildPosts(context is Context, id is Id, posts is array)
{
    buildPiece(context, id, PLATE_COLOR, [mapArray(posts, center => cylinder(Z_DIRECTION, center, POST, PLATE - 0.05, TOP - PLATE + 0.05))], millimeter);
    buildButtonHeads(context, id + "screws", posts, POCKET + 0.05, -4);
}

/** The motors' screws, their heads under the top plate. */
function buildMotorScrews(context is Context, id is Id, centers is array)
{
    buildButtonHeads(context, id, centers, TOP - PLATE + 0.05, -(PLATE + 4));
}

/** #10 button heads on `seat`, facing down, their threads `thread` past it. */
function buildButtonHeads(context is Context, id is Id, centers is array, seat is number, thread is number)
{
    buildPiece(context, id, STEEL_GRAY, [
                mapArray(centers, center => turned(append(center, seat), -Z_DIRECTION, [[0, thread], [2.41, thread], [2.41, 0], [4.42, 0], [4.42, 0.4], [3.6, 1.9], [2.3, 2.55], [0, 2.55]])),
                mapArray(centers, center => hexSocket(append(center, seat), -Z_DIRECTION, 3.175, 2.55, 1.5))
            ], millimeter);
}

/** The MAXSpline shaft through both plates, 1/2 in hex through it, in a bearing in each, with its spacers. */
function buildOutput(context is Context, id is Id)
{
    buildPiece(context, id + "spacers", BLACK, [
                [cylinder(Z_DIRECTION, [0, 0], 38.1, 7.8, TOP - 7.8)],
                [cylinder(Z_DIRECTION, [0, 0], 20, 0, TOP)]
            ], millimeter);
    for (var side in [1, -1])
    {
        // From its face, level with its shaft's shoulder
        const base = side > 0 ? [0, 0, 0.84] : [0, 0, TOP - 0.84];
        const axis = Z_DIRECTION * side;
        buildPiece(context, id + ("bearing" ~ side), STEEL_GRAY, [
                    [turned(base, axis, [[14.5, 0], [21.03, 0], [21.03, 5.45], [22.5, 5.45], [22.5, 7.02], [14.5, 7.02]])],
                    [tube(base, axis, 32.94, 39.1, 0.5)]
                ], millimeter);
        buildPiece(context, id + ("shield" ~ side), color(0.55, 0.56, 0.58), [[tube(side > 0 ? [0, 0, 1.12] : [0, 0, TOP - 1.12], axis, 32.8, 39.2, 3)]], millimeter);
    }
    buildPiece(context, id + "shaft", GEAR_COLOR, [
                [cylinder(Z_DIRECTION, [0, 0], 30.1, 0.9, TOP - 0.9), turned([0, 0, 0], Z_DIRECTION, [[0, 0], [9.14, 0], [9.98, 0.86], [9.98, TOP - 0.86], [9.14, TOP], [0, TOP]])],
                [prism(Z_DIRECTION, -1, TOP + 1, [hexagon([0, 0], 12.7)])]
            ], millimeter);
}

/**
 * A motor's 8 mm shaft down to `end`, through its gear or pulley, and the 1/2 in hex adapter on it from `from` to `to`, if any.
 * With no motor, it's `open` for one's shaft.
 */
function buildMotorShaft(context is Context, id is Id, center is array, from, to is number, end is number, open is boolean)
{
    if (from != undefined)
    {
        buildPiece(context, id + "adapter", STEEL_GRAY, [
                    [prism(Z_DIRECTION, from, to, [hexagon(center, 12.7)])],
                    [prism(Z_DIRECTION, from - 1, open ? to + 1 : from + 0.8, [circle(center, open ? 8.2 : 9.5)])]
                ], millimeter);
    }
    if (!open)
    {
        buildPiece(context, id + "shaft", STEEL_GRAY, [concatenateArrays([
                            [cylinder(Z_DIRECTION, center, 8, end, TOP + 1)],
                            // Fills a pinion's bore
                            from == undefined ? [cylinder(Z_DIRECTION, center, 9, 19, 28)] : []
                        ])], millimeter);
    }
}

/** A library pulley, its bore filled by what goes through it. */
function placePulley(context is Context, id is Id, pulley is map, center is array, bore is number, appearance is Color)
{
    pulley.bore = { "shape" : "round", "diameter" : bore * millimeter };
    const body = buildPulley(context, id, pulley);
    opTransform(context, id + "place", { "bodies" : body, "transform" : transform(vector(center) * millimeter) });
    colorFaces(context, body, appearance);
}

/**
 * A 20 DP spur gear, its teeth straight-sided and thinned to clear the ones they mesh with, `firstTooth` pitches round from
 * +X, and `shift` modules further out than standard.
 */
function buildGear(context is Context, id is Id, gear is map)
{
    const pitch = 360 * degree / gear.teeth;
    const shift = (gear.shift ?? 0) * MODULE;
    const tip = MODULE * (gear.teeth / 2 + 1) + shift - 0.05;
    const root = MODULE * (gear.teeth / 2 - 1.25) + shift;
    const at = (radius, angle) => [gear.center[0] + radius * cos(angle), gear.center[1] + radius * sin(angle)];
    const teeth = concatenateArrays(mapArray(range(0, gear.teeth - 1), function(i is number) returns array
                {
                    const middle = (i + gear.firstTooth) * pitch;
                    return [at(root, middle - 0.33 * pitch), at(tip, middle - 0.11 * pitch), at(tip, middle + 0.11 * pitch), at(root, middle + 0.33 * pitch)];
                }));
    const isOutput = gear.center == [0, 0];
    var cuts = [cylinder(Z_DIRECTION, gear.center, isOutput ? 24 : (gear.teeth <= PINION ? 8.2 : 11), gear.from - 1, gear.to + 1)];
    const recess = 2 * root - 2.4;
    // Lightened from below, where there's room round its hub
    if (recess > 26)
    {
        const hub = isOutput ? 34 : 19.05;
        if (recess > hub + 4)
        {
            cuts = append(cuts, tube(append(gear.center, gear.from - 1), Z_DIRECTION, hub, recess, 7.3));
        }
    }
    buildPiece(context, id, GEAR_COLOR, [[prism(Z_DIRECTION, gear.from, gear.to, [teeth])], cuts], millimeter);
}

/** Adds each motor, unites its pieces, and gives the part its holes, mate connectors and properties. */
function finish(context is Context, id is Id, definition is map, mounts is array, properties is map)
{
    var motors = [];
    if (definition.motor != LibraryMotor.NONE)
    {
        for (var i, mount in mounts)
        {
            const turn = mount.turns[definition.motor] ?? 0 * degree;
            const motor = {
                    "motor" : definition.motor,
                    "wiring" : definition.wiring,
                    "mounted" : true,
                    "place" : toWorld(coordSystem(vector(append(mount.center, TOP + GAP)) * millimeter, vector(mount.side * cos(turn), sin(turn), 0), -Z_DIRECTION))
                };
            motors = append(motors, motor);
            buildLibraryMotor(context, id + ("motor" ~ i), motor);
        }
    }
    const body = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
    markHolesAt(context, id + "holes", body, mapArray(filter(BOLTS, bolt => properties.bolts == undefined || isIn(bolt, properties.bolts)), center => {
                        "start" : vector(append(center, 0)) * millimeter,
                        "direction" : Z_DIRECTION,
                        "length" : PLATE * millimeter
                    }), TAPPED_HOLE_10_32);
    for (var i, motor in motors)
    {
        printLibraryMotor(context, id + ("print" ~ i), body, motor);
    }
    var connectors = { "mateConnector" : [0, 0, 0], "topMateConnector" : [0, 0, TOP] };
    for (var i, mount in mounts)
    {
        connectors[i == 0 ? "inputMateConnector" : "inputMateConnector" ~ (i + 1)] = append(mount.center, TOP);
    }
    for (var name, origin in connectors)
    {
        opMateConnector(context, id + name, { "coordSystem" : coordSystem(vector(origin) * millimeter, X_DIRECTION, Z_DIRECTION), "owner" : body });
    }
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    var made = mergeMaps(properties, { "vendor" : "REV Robotics" });
    for (var motor in motors)
    {
        made.mass += motorMass(motor.motor, motor.wiring);
    }
    setPartProperties(context, body, made, ALUMINUM, BLACK);
}
