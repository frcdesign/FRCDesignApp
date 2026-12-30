FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "color/colorTables.gen.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "electronics/ports.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");

/** Limelight's electronics, in millimeters, from its STEP files. */

const SHELL = STANDARD_COLORS[StandardColor.DARK_GREY];

/** The SystemCore, from SYSTEMCORE_SIMPLIFIED_STEP.step: its connectors face up, its USB ports toward -Y. */
export const buildSystemCore = function(context is Context, id is Id)
    {
        // Each a connector's opening, inside its raised rim
        // Its STEP file has a button where its power goes in, beside its bridge
        const canPorts = mapArray([-53.3, -8.2, 5.49, 19.2, 32.89, 46.6], x => [[x, 24.85], [x + 6.6, 32.24]]);
        const smartPorts = mapArray([-49.97, -42.8, -35.63, -28.46, -21.29, -14.12], x => [[x, -32.54], [x + 6.6, -22.46]]);
        const i2cPorts = [[[48.98, -25.25], [55.58, -12.63]], [[56.15, -25.25], [62.75, -12.63]]];
        const signalLightPort = [[-63.05, -25.41], [-56.45, -18.03]];
        const headers = concatenateArrays([smartPorts, i2cPorts, [signalLightPort]]);
        const ports = concatenateArrays([headers, [[[-41.6, 20.4], [-34.75, 31.65]]]]);
        const within = (port, inset) => rectangle([port[0][0] + inset, port[0][1] + inset], [port[1][0] - inset, port[1][1] - inset]);
        const usbPorts = mapArray([4.99, 16.16, 27.33, 38.49], x => [[x, -30.72], [x + 6.94, -16.4]]);
        const jackOpening = [[53.96, 0.38], [60.6, 0.38], [60.6, 3.1], [63.36, 3.1], [63.36, 9.5], [60.6, 9.5], [60.6, 12.22], [53.96, 12.22]];

        const corners = [circle([-64, -32], 4.5), circle([64, -32], 4.5), circle([-64, 32], 4.5), circle([64, 32], 4.5)];

        buildPiece(context, id + "base", BLACK, [[prism(Z_DIRECTION, 0, 11, [roundedRectangle([-67.75, -35.75], [67.75, 35.75], 3)])],
                    [prism(Z_DIRECTION, -1, 12, corners)]], millimeter);
        buildPiece(context, id + "housing", SHELL, [[
                    prism(Z_DIRECTION, 10.5, 22.68, [roundedRectangle([-67.7, -35.7], [67.7, 35.7], 3)]),
                    // The housing's sides lean in 0.5 mm toward its top
                    prism(Z_DIRECTION, 22, 23.18, [roundedRectangle([-67.2, -35.2], [67.2, 35.2], 3)]),
                    prism(Z_DIRECTION, 22, 28.13, [
                                roundedRectangle([3.5, -32.21], [46.92, -14.91], 1.5),
                                roundedRectangle([41.32, -4.9], [66.18, 17.5], 1.5)
                            ]),
                    prism(Z_DIRECTION, 22, 24.18, concatenateArrays([
                                    mapArray(canPorts, port => rectangle([port[0][0] - 1.25, 23.61], [port[1][0] + 1.24, 33.48])),
                                    [
                                        rectangle([-64.24, -26.61], [-55.25, -16.84]),
                                        rectangle([-43.8, 18.59], [-32.55, 33.85]),
                                        roundedRectangle([-29.24, 22.84], [-13.24, 33.84], 2.5)
                                    ]
                                ])),
                    prism(Z_DIRECTION, 22, 24.68, [rectangle([-51.17, -33.74], [-6.33, -21.26]), rectangle([47.78, -26.43], [63.94, -11.41])])
                ], [
                    prism(Z_DIRECTION, -1, 30, corners),
                    prism(Z_DIRECTION, 14, 30, mapArray(ports, port => within(port, 0.2))),
                    prism(Z_DIRECTION, 18, 30, mapArray(canPorts, port => within(port, 0.2))),
                    prism(Z_DIRECTION, 11.29, 30, mapArray(usbPorts, port => roundedRectangle(port[0], port[1], 1.5))),
                    // LINK, its display and CONF
                    prism(Z_DIRECTION, 17.83, 30, [roundedRectangle([-28.5, 23.58], [-13.98, 33.1], 1.75)]),
                    prism(Z_DIRECTION, 22.6, 30, [roundedRectangle([-32.01, -2.21], [2.15, 14.29], 1.3)]),
                    prism(Z_DIRECTION, 20.68, 30, [rectangle([-42.93, 19.45], [-33.41, 32.99])]),
                    prism(Z_DIRECTION, 11.2, 30, [slot([-24.13, 28.34], [-18.35, 28.34], USB_C_HEIGHT - 2 * PORT_WALL)]),
                    // Under its Ethernet jack and inserts
                    prism(Z_DIRECTION, 18.5, 30, [rectangle([44.5, -1.7], [63.6, 14.3]), circle([-0.29, -30.56], 3.4), circle([50.71, -30.56], 3.4)])
                ]], millimeter);

        // Each header's walls, open on its latch's side, and its pins
        buildPiece(context, id + "headers", MEDIUM_GRAY, [[prism(Z_DIRECTION, 13, 22.5, mapArray(headers, port => within(port, 0)))], [
                        prism(Z_DIRECTION, 14.2, 30, mapArray(headers, port => rectangle([port[0][0] + 0.8, port[0][1] + 0.9], [port[1][0] - 1.9, port[1][1] - 0.9]))),
                        prism(Z_DIRECTION, 14.2, 30, mapArray(headers, port => {
                                        const middle = (port[0][1] + port[1][1]) / 2;
                                        return rectangle([port[0][0] + 2, middle - 1.7], [port[1][0] - 0.5, middle + 1.7]);
                                    }))
                    ]], millimeter);
        const pinsOf = (port, count) => grid([port[0][0] + 2.6], spread((port[0][1] + port[1][1]) / 2, count, HEADER_PITCH));
        buildPins(context, id + "pins", 14, 20.5, concatenateArrays([
                        concatenateArrays(mapArray(smartPorts, port => pinsOf(port, 3))),
                        concatenateArrays(mapArray(i2cPorts, port => pinsOf(port, 4))),
                        pinsOf(signalLightPort, 2)
                    ]));
        for (var i, port in canPorts)
        {
            buildPushTerminals(context, id + "terminals" + i, portAt([port[0][0] + 3.3, 28.54, 23], X_DIRECTION, Z_DIRECTION), 2, 2.9, 7.4,
                STANDARD_COLORS[StandardColor.LIGHTER_BLACK]);
        }
        buildPiece(context, id + "bridge", MEDIUM_GRAY, [[prism(Z_DIRECTION, 13, 21.5, [rectangle([-41, 24], [-35.3, 31])])],
                    [prism(Z_DIRECTION, 14, 30, mapArray(grid([-39.5, -36.8], [26, 29]), at => rectangle([at[0] - 1.05, at[1] - 1.05], [at[0] + 1.05, at[1] + 1.05])))]], millimeter);

        buildPiece(context, id + "jack", LIGHT_GRAY,
            [[prism(Z_DIRECTION, 17.5, 28.62, [rectangle([43.43, -2.8], [64.08, 15.39])])],
            [prism(Z_DIRECTION, 18.5, 30, [jackOpening])]], millimeter);
        buildPiece(context, id + "jackFloor", STANDARD_COLORS[StandardColor.DARK_BLACK], [[prism(Z_DIRECTION, 18.3, 19.2, [rectangle([53.7, 0.2], [63.5, 12.4])])]], millimeter);
        buildPiece(context, id + "jackContacts", STANDARD_COLORS[StandardColor.BRASS_GOLD],
            [[prism(Z_DIRECTION, 19, 25, mapArray(spread(6.3, 8, 1.02), y => rectangle([53.9, y - 0.2], [57.5, y + 0.2])))]], millimeter);
        buildPiece(context, id + "usb", MEDIUM_GRAY,
            [[prism(Z_DIRECTION, 10, 26.48, mapArray(usbPorts, port => rectangle([port[0][0] + 0.61, -30.11], [port[1][0] - 0.61, -17.01])))],
            [prism(Z_DIRECTION, 14, 30, mapArray(usbPorts, port => rectangle([port[0][0] + 1, -29.7], [port[1][0] - 1, -17.4])))]], millimeter);
        buildPiece(context, id + "tongues", STANDARD_COLORS[StandardColor.BLUE_NITRILE],
            [[prism(Z_DIRECTION, 12, 25, mapArray(usbPorts, port => rectangle([port[0][0] + 1.4, -29.2], [port[0][0] + 3.3, -17.9])))]], millimeter);
        buildUsbC(context, id + "link", portAt([-21.24, 28.34, 17.9], X_DIRECTION, Z_DIRECTION));
        buildPiece(context, id + "bezel", STANDARD_COLORS[StandardColor.DARK_BLACK],
            [[prism(Z_DIRECTION, 21, 22.9, [roundedRectangle([-32.21, -2.41], [2.35, 14.49], 1.5)])]], millimeter);
        buildPiece(context, id + "display", BLACK,
            [[prism(Z_DIRECTION, 21, 23.13, [rectangle([-23.03, -0.11], [0.05, 12.19])])]], millimeter);
        for (var light in [
                    { "id" : "status", "color" : STANDARD_COLORS[StandardColor.RED], "y" : -0.11 },
                    { "id" : "mode", "color" : STANDARD_COLORS[StandardColor.CAN_HIGH], "y" : 4.49 },
                    { "id" : "power", "color" : STANDARD_COLORS[StandardColor.CAN_LOW], "y" : 9.09 }
                ])
        {
            buildPiece(context, id + light.id, light.color, [[prism(Z_DIRECTION, 21, 23.13, [roundedRectangle([-29.91, light.y], [-24.53, light.y + 3.1], 0.5)])]], millimeter);
        }
        buildPiece(context, id + "inserts", BRASS_YELLOW,
            [[prism(Z_DIRECTION, 18.4, 23.3, [circle([-0.29, -30.56], 4.34), circle([50.71, -30.56], 4.34)])],
            [prism(Z_DIRECTION, 18.45, 24, [circle([-0.29, -30.56], 2.5), circle([50.71, -30.56], 2.5)])]], millimeter);
    };

/** Where a Limelight's lens is, the same on each. */
const LENS = [0, 8.88];

/** A Limelight's housing, `x` by `y` from its middle to its sides, its ends' edges chamfered. */
function buildLimelightHousing(context is Context, id is Id, x is number, y is number) returns Query
{
    buildPiece(context, id, BLACK, [[prism(Z_DIRECTION, 0, 26, [roundedRectangle([-x, -y], [x, y], 4.05)])]], millimeter);
    const housing = qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID);
    for (var end in [0, 26])
    {
        opChamfer(context, id + ("chamfer" ~ end), {
                    "entities" : qOwnedByBody(housing, EntityType.FACE)->qCoincidesWithPlane(plane(vector(0, 0, end) * millimeter, Z_DIRECTION))
                        ->qAdjacent(AdjacencyType.EDGE, EntityType.EDGE),
                    "chamferType" : ChamferType.EQUAL_OFFSETS,
                    "width" : 0.4 * millimeter
                });
    }
    return housing;
}

/** A Limelight's Ethernet, USB-C and power, in `housing`, whose sides are at `x` and `y`, with `pockets` cut as `cutPorts` does. */
function buildLimelightPorts(context is Context, id is Id, housing is Query, x is number, y is number, pockets is array)
{
    const ethernet = portAt([21.56, -y, 16.9], X_DIRECTION, -Y_DIRECTION);
    const usbC = portAt([13.57, 22.4, 11.5], -X_DIRECTION, Y_DIRECTION);
    const power = portAt([x, 11.05, 14.19], Y_DIRECTION, X_DIRECTION);
    cutPorts(context, id + "ports", housing, concatenateArrays([[
                        { "at" : ethernet, "solid" : portPocket(RJ45_WIDTH, RJ45_HEIGHT, RJ45_DEPTH) },
                        // Its plug's recess
                        { "at" : usbC, "solid" : prism(Z_DIRECTION, 0, 3, [roundedRectangle([-6.5, -3.7], [6.5, 3.7], 1.4)]) },
                        { "at" : usbC, "solid" : usbCPocket() },
                        { "at" : power, "solid" : portPocket(7.8, 8.7, 7) }
                    ], pockets]));
    buildRj45(context, id + "ethernet", ethernet, RJ45_WIDTH, RJ45_HEIGHT, BLACK, true);
    buildUsbC(context, id + "usbC", usbC);
    buildPushTerminals(context, id + "power", power, 2, 3.5, 8.7, STANDARD_COLORS[StandardColor.DARK_BLACK]);
}

/** The threaded lens the Limelight 4 and 3G share, up to `top`. */
function buildLimelightLens(context is Context, id is Id, top is number)
{
    const at = [LENS[0], LENS[1], top];
    buildPiece(context, id + "lens", BLACK, [[
                turned(at, Z_DIRECTION, [[0, -5.61], [7, -5.61], [7, 0], [6.2, 0], [5.58, -0.41], [5.58, -0.86], [5.15, -0.86], [5.15, -1.31], [4.7, -1.31], [4.7, -2.11], [0, -2.11]])
            ]], millimeter);
    buildPiece(context, id + "glass", STANDARD_COLORS[StandardColor.LIMELIGHT_LENS], [[
                turned(at, Z_DIRECTION, [[0, -2.61], [4.75, -2.61], [4.75, -1.71], [3.6, -1.01], [2, -0.61], [0, -0.46]])
            ]], millimeter);
}

/** What to cut for lights at `centers`, each at the bottom of a cone. */
function lightCones(centers is array) returns array
{
    return mapArray(centers, center => turned([center[0], center[1], 26], Z_DIRECTION, [[0, -5], [1.7, -5], [4.2, 0.2], [0, 0.2]]));
}

function buildLights(context is Context, id is Id, centers is array)
{
    buildPiece(context, id, WHITE, [mapArray(centers, center => turned([center[0], center[1], 26], Z_DIRECTION, [[0, -5.5], [1.4, -5.5], [1.4, -4.6], [0.9, -4], [0, -3.8]]))], millimeter);
}

/** The heads of the screws that close a Limelight 3's back: where to cut for them. */
const BACK_SCREWS = [[-34.6, -13.1], [34.6, -13.1], [-34.6, 12.9]];

function backScrewPockets() returns array
{
    return [prism(Z_DIRECTION, -1, 2, mapArray(BACK_SCREWS, center => circle(center, 3.8)))];
}

function buildBackScrews(context is Context, id is Id)
{
    buildPiece(context, id, STANDARD_COLORS[StandardColor.DARK_BLACK], [
                [prism(Z_DIRECTION, 0.5, 3, mapArray(BACK_SCREWS, center => circle(center, 3.4)))],
                [prism(Z_DIRECTION, 0, 1.5, mapArray(BACK_SCREWS, center => hexagon(center, 1.5)))]
            ], millimeter);
}

/** Beside a Limelight 3's USB-C port. */
const STATUS_LIGHT = portAt([-25.9, 24.05, 13.7], -X_DIRECTION, Y_DIRECTION);

function buildStatusLight(context is Context, id is Id)
{
    buildPiece(context, id, STANDARD_COLORS[StandardColor.LIGHT_BLUE], [[cylinder(Z_DIRECTION, [0, 0], 3.8, -2, -0.3)]], millimeter);
    movePort(context, id, STATUS_LIGHT);
}

const USB_A = [13.2, 5.7];
const PLUG = [5.2, 2.9];

/** A 4-pin plug's socket, long along X. */
function buildPlug(context is Context, id is Id, at is CoordSystem)
{
    const x = PLUG[0] / 2;
    const y = PLUG[1] / 2;
    buildPiece(context, id + "shell", WHITE, [[prism(Z_DIRECTION, -4, 0, [rectangle([-x, -y], [x, y])])],
                [prism(Z_DIRECTION, -3, 1, [rectangle([0.4 - x, 0.4 - y], [x - 0.4, y - 0.4])])]], millimeter);
    buildPins(context, id + "pins", -3.5, -0.8, grid(spread(0, 4, 1), [0.2]));
    movePort(context, id, at);
}

function cutFrom(context is Context, id is Id, housing is Query, solids is array)
{
    buildPiece(context, id, BLACK, [solids], millimeter);
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id, EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : housing,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
}

/** The Limelight 4, from Limelight-4.step: its back on the XY plane, its lens up, and its name the right way up along +Y. */
export const buildLimelight4 = function(context is Context, id is Id)
    {
        const slotAt = i => 4.375 * i - 24.065;
        // Each slot between its fins from its end over the name, but for what's around its lens and lights
        const fins = concatenateArrays(mapArray(range(0, 11), i => {
                            const ends = { 1 : [-1.4, 19], 2 : [-1.4, 19], 4 : [0.2, 17.2], 5 : [-1.8, 19.2], 6 : [-1.8, 19.2], 7 : [0.2, 17.2] }[i];
                            const across = (from, to) => slot([slotAt(i), from + 1.4], [slotAt(i), to], 2.875);
                            return ends == undefined ? [across(-14.05, 26)] : [slot([slotAt(i), -12.65], [slotAt(i), ends[0] - 1.44], 2.875), across(ends[1], 26)];
                        }));

        const housing = buildLimelightHousing(context, id + "housing", 40.05, 24.05);

        buildPiece(context, id + "heatSink", BLACK, [[
                    prism(X_DIRECTION, -29.77, 29.77, [[[-23.65, 25], [23.65, 25], [23.65, 26.4], [22.05, 31], [-22.05, 31], [-23.65, 26.4]]])
                ], concatenateArrays([
                        [prism(Z_DIRECTION, 26, 32, fins)],
                        // Its corners
                        [prism(Z_DIRECTION, 24, 32, concatenateArrays(mapArray([1, -1], x => mapArray([1, -1], y => {
                                            const corner = [[30, 20.5], [30, 25], [26, 25], [26.7, 23.7]];
                                            const turnedTo = mapArray(corner, point => [point[0] * x, point[1] * y]);
                                            return x * y > 0 ? turnedTo : reverse(turnedTo);
                                        }))))],
                        [cylinder(Z_DIRECTION, LENS, 13, 28, 32), prism(Z_DIRECTION, 30.16, 32, [slot([-17.5, 3.38], [-17.5, 14.38], 5)])]
                    ])], millimeter);

        buildLimelightLens(context, id, 32.61);
        buildPiece(context, id + "lights", STANDARD_COLORS[StandardColor.CAN_LOW], [[
                    prism(Z_DIRECTION, 30, 30.9, [slot([-17.5, 3.6], [-17.5, 14.16], 4.3)])
                ]], millimeter);
        buildPiece(context, id + "status", STANDARD_COLORS[StandardColor.LIGHT_BLUE], [[cylinder(Z_DIRECTION, [-27.64, 8.88], 3, 30, 31.05)]], millimeter);

        buildLimelightPorts(context, id, housing, 40.05, 24.05, [
                    { "at" : portAt([-16.82, -24.05, 14.3], X_DIRECTION, -Y_DIRECTION), "solid" : prism(Z_DIRECTION, -0.8, 1, [roundedRectangle([-2.45, -1.3], [2.45, 1.3], 0.6)]) }
                ]);
    };

/** The Limelight 3G, from Limelight-3G.step, facing as the Limelight 4 does. */
export const buildLimelight3G = function(context is Context, id is Id)
    {
        const LIGHTS = [[17.28, 14.4], [17.28, 3.46]];
        const housing = buildLimelightHousing(context, id + "housing", 40.05, 24.05);
        cutFrom(context, id + "cuts", housing, concatenateArrays([lightCones(LIGHTS), backScrewPockets(), [
                            prism(Z_DIRECTION, -1, 4, [rectangle([-0.5, 21.4], [0.5, 25])])
                        ]]));
        buildLights(context, id + "lights", LIGHTS);
        buildLimelightLens(context, id, 29.46);
        buildBackScrews(context, id + "screws");
        buildLimelightPorts(context, id, housing, 40.05, 24.05, [{ "at" : STATUS_LIGHT, "solid" : prism(Z_DIRECTION, -1, 1, [circle([0, 0], 3.6)]) }]);
        buildStatusLight(context, id + "status");
    };

/** The Limelight 3, from Limelight-3.step, facing as the Limelight 4 does. */
export const buildLimelight3 = function(context is Context, id is Id)
    {
        const LIGHTS = concatenateArrays(mapArray([1, -1], side => [[24.7 * side, 8.86], [15.5 * side, 15.76], [15.5 * side, 1.96]]));
        const WIDEST = [40.3, 24.5];

        // Its halves' sides lean in from where they meet, then further round its ends
        const lean = 0.25;
        const layers = [
                { "from" : 13, "to" : 25.2, "inset" : 0, "angle" : 1.174 * degree },
                { "from" : 13, "to" : 0.8, "inset" : 0, "angle" : 1.174 * degree },
                { "from" : 25.2, "to" : 26, "inset" : lean, "angle" : 45 * degree },
                { "from" : 0.8, "to" : 0, "inset" : lean, "angle" : 45 * degree }
            ];
        for (var i, layer in layers)
        {
            const layerId = id + "housing" + i;
            const corner = [WIDEST[0] - layer.inset, WIDEST[1] - layer.inset];
            buildPiece(context, layerId, BLACK, [[
                        prism(Z_DIRECTION, min(layer.from, layer.to), max(layer.from, layer.to), [roundedRectangle([-corner[0], -corner[1]], corner, 4.3 - layer.inset)])
                    ]], millimeter);
            const faces = qCreatedBy(layerId, EntityType.FACE)->qBodyType(BodyType.SOLID);
            opDraft(context, layerId + "lean", {
                        "draftType" : DraftType.REFERENCE_SURFACE,
                        "draftFaces" : faces->qSubtraction(faces->qParallelPlanes(Z_DIRECTION)),
                        "referenceSurface" : plane(vector(0, 0, layer.from) * millimeter, Z_DIRECTION),
                        "pullVec" : (layer.to > layer.from ? 1 : -1) * Z_DIRECTION,
                        "angle" : layer.angle
                    });
        }
        const housing = qCreatedBy(id + "housing", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "union", { "tools" : housing, "operationType" : BooleanOperationType.UNION });

        // Around its fan, between its three spokes
        const around = (radius, from, to) => mapArray(range(0, 10), i => {
                    const angle = (from + (to - from) * i / 10) * degree;
                    return [radius * cos(angle), 11.7 + radius * sin(angle)];
                });
        const fan = mapArray([-80, 40, 160], from => concatenateArrays([around(9.1, from, from + 100), reverse(around(7, from + 2, from + 98))]));
        cutFrom(context, id + "cuts", housing, concatenateArrays([lightCones(LIGHTS), backScrewPockets(), [
                            prism(X_DIRECTION, -41, -36, fan),
                            prism(X_DIRECTION, 37, 41, mapArray(spread(0, 5, 2.52), y => rectangle([y - 0.55, 9.7], [y + 0.55, 18.9]))),
                            prism(Z_DIRECTION, -1, 3.7, concatenateArrays([
                                            mapArray(spread(0, 5, 2.52), y => rectangle([36.4, y - 0.55], [41, y + 0.55])),
                                            mapArray(spread(0, 5, 2.5), x => rectangle([x - 0.55, 21.7], [x + 0.55, 25]))
                                        ]))
                        ]]));
        buildLights(context, id + "lights", LIGHTS);

        const lensAt = [LENS[0], LENS[1], 29.46];
        buildPiece(context, id + "lens", BLACK, [[
                    turned(lensAt, Z_DIRECTION, [[0, -4], [7.05, -4], [7.05, 0], [3.7, 0], [3.7, -3], [0, -3]])
                ]], millimeter);
        buildPiece(context, id + "glass", STANDARD_COLORS[StandardColor.LIMELIGHT_LENS], [[
                    turned(lensAt, Z_DIRECTION, [[0, -3.5], [3.8, -3.5], [3.8, -2.4], [2.6, -1.7], [0, -1.2]])
                ]], millimeter);
        buildBackScrews(context, id + "screws");

        const usbA = portAt([-19.4, -WIDEST[1], 17], -Z_DIRECTION, -Y_DIRECTION);
        const plug = portAt([-27, -WIDEST[1], 11.25], X_DIRECTION, -Y_DIRECTION);
        const otherPlug = portAt([-16.7, 22.4, 11.25], -X_DIRECTION, Y_DIRECTION);
        const lights = portAt([19.35, WIDEST[1], 21.4], -X_DIRECTION, Y_DIRECTION);
        buildLimelightPorts(context, id, housing, WIDEST[0], WIDEST[1], [
                    { "at" : usbA, "solid" : portPocket(USB_A[0], USB_A[1], 12) },
                    { "at" : plug, "solid" : portPocket(PLUG[0], PLUG[1], 4) },
                    { "at" : otherPlug, "solid" : prism(Z_DIRECTION, 0, 3, [roundedRectangle([-4.7, -3.4], [4.7, 3.7], 1.4)]) },
                    { "at" : otherPlug, "solid" : portPocket(PLUG[0], PLUG[1], 4) },
                    { "at" : lights, "solid" : prism(Z_DIRECTION, -2, 1, [circle([-3.4, 0], 3.6), circle([3.4, 0], 3.6)]) },
                    { "at" : STATUS_LIGHT, "solid" : prism(Z_DIRECTION, -1, 1, [circle([0, 0], 3.6)]) }
                ]);
        buildUsbA(context, id + "usbA", usbA, USB_A[0], USB_A[1], BLACK);
        buildPlug(context, id + "plug", plug);
        buildPlug(context, id + "otherPlug", otherPlug);
        buildPiece(context, id + "statusLights", STANDARD_COLORS[StandardColor.LIGHT_BLUE], [[prism(Z_DIRECTION, -3, -0.9, [circle([-3.4, 0], 3.8), circle([3.4, 0], 3.8)])]], millimeter);
        movePort(context, id + "statusLights", lights);
        buildStatusLight(context, id + "status");
    };
