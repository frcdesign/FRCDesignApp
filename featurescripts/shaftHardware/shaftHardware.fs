FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/bore.fs", version : "");
// SPLINE_XS_BORE_CLEARANCES, its close fit
import(path : "core/boreProfiles.gen.fs", version : "");
import(path : "core/choices.fs", version : "");
import(path : "core/coreUtils.fs", version : "");
import(path : "core/libraryPart.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/sketchData.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
// Keyed bores' and the Falcon's spline's outlines
import(path : "pulleys/pulleyBody.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "released/belt/robotPulleyCommon.fs", version : "");
import(path : "released/shaft/robotShaftCommon.fs", version : "");
// MAX_SPLINE_HOLE
import(path : "released/splineProfile/splineProfiles.gen.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "shaftHardware/shaftHardwareTables.gen.fs", version : "");

/**
 * Shaft hardware, generated for FRCDesignApp: hubs, stub shafts, shaft collars, spacers and blocks, each in a Part Studio
 * whose configuration sets every parameter and offers only what's sold (see shaftHardwareTables.ts).
 *
 * Each is one part, built from its vendor's drawing or CAD. A shaft runs along Z through the origin, an HXL's corner on X, but
 * through a box tube mount (see `buildTubeMount`).
 */
annotation { "Feature Type Name" : "Shaft hub",
        "Feature Type Description" : "A hub that bolts a wheel, gear or sprocket to a shaft." ~ CREDIT }
export const libraryShaftHub = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.hubType is HubType;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is HubMaterial;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is HubBore;

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outside is HubOutside;

        annotation { "Name" : "Holes", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.holes is HubHoles;
    }
    {
        const chosen = chosenPart(SHAFT_HUBS, definition, ["vendor", "hubType", "material", "bore", "outside", "holes"]);
        const hub = chosen.made;
        const body = chosen.definition.hubType == HubType.MOTIONX ?
            buildHub(context, id + "hub", hub, chosen.definition.bore, chosen.definition.outside) :
            buildSteppedHub(context, id + "hub", hub, chosen.definition.bore);
        addEndConnectors(context, id, body, 0 * meter, -hub.length, hub.top ?? hub.flangeWidth);
        finishPart(context, id, body, hub);
    });

annotation { "Feature Type Name" : "Roller hub",
        "Feature Type Description" : "A roller hub, stub roller hub or roller sleeve." ~ CREDIT }
export const libraryRollerHub = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.hubType is RollerHubType;

        annotation { "Name" : "Material", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.material is HubMaterial;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is HubBore;

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outside is HubOutside;

        annotation { "Name" : "Other end", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.end is HubEnd;

        annotation { "Name" : "Holes", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.holes is HubHoles;
    }
    {
        const chosen = chosenPart(ROLLER_HUBS, definition, ["vendor", "hubType", "material", "bore", "outside", "end", "holes"]);
        const hub = chosen.made;
        const body = chosen.definition.hubType == RollerHubType.STUB_ROLLER ?
            buildStubHub(context, id + "hub", hub, chosen.definition.outside) :
            (hub.steps != undefined ?
                buildSteppedHub(context, id + "hub", hub, chosen.definition.bore) :
                buildHub(context, id + "hub", hub, chosen.definition.bore, chosen.definition.outside));
        addEndConnectors(context, id, body, 0 * meter, -hub.length, hub.top ?? hub.flangeWidth + (hub.ringHeight ?? 0 * meter));
        finishPart(context, id, body, hub);
    });

annotation { "Feature Type Name" : "Stub shaft",
        "Feature Type Description" : "A short shaft that a stub roller hub turns on." ~ CREDIT }
export const libraryStubShaft = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Diameter", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.diameter is StubShaftDiameter;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is StubShaftLength;
    }
    {
        const shaft = chosenPart(STUB_SHAFTS, definition, ["vendor", "diameter", "length"]).made;
        const body = buildStubShaft(context, id + "shaft", shaft);
        addEndConnectors(context, id, body, 0 * meter, -shaft.headWidth, shaft.top);
        finishPart(context, id, body, shaft);
    });

annotation { "Feature Type Name" : "Shaft adapter",
        "Feature Type Description" : "An adapter from a motor's or smaller shaft to a 1/2 in hex." ~ CREDIT }
export const libraryShaftAdapter = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is AdapterBore;

        annotation { "Name" : "Length", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.length is AdapterLength;
    }
    {
        const chosen = chosenPart(SHAFT_ADAPTERS, definition, ["vendor", "bore", "length"]);
        const adapter = chosen.made;
        // A rounded hex bore's tool is a rounded hex
        const body = boreTool(context, id + "adapter", {
                        "shape" : BoreShape.HEX,
                        "across" : adapter.outside,
                        "clearance" : 0 * meter,
                        "roundedDiameter" : adapter.roundedDiameter,
                        "cornerRadius" : adapter.cornerRadius,
                        "depth" : adapter.length / 2,
                        "parameters" : [],
                        "chamferParameters" : []
                    } as Bore, XY_PLANE);
        subtract(context, id + "cut", body, boreTool(context, id + "bore", adapterBore(chosen.definition.bore, adapter), XY_PLANE));
        addEndConnectors(context, id, body, 0 * meter, -adapter.length / 2, adapter.length / 2);
        finishPart(context, id, body, adapter);
    });

annotation { "Feature Type Name" : "3D-print insert",
        "Feature Type Description" : "An insert that gives a 3D print a metal bore." ~ CREDIT }
export const libraryPrintInsert = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is PrintInsertBore;
    }
    {
        const chosen = chosenPart(PRINT_INSERTS, definition, ["vendor", "bore"]);
        const insert = chosen.made;
        const toothed = insert.width - (insert.bossHeight ?? 0 * meter);
        const body = prism(context, id + "insert", XY_PLANE, toothed, function(sketch is Sketch)
            {
                skDataArray(sketch, "outline", { "sketchDataArray" : insert.profile });
            });
        if (insert.bossHeight != undefined)
        {
            // From inside the insert, so they share more than a face, chamfered right down to it
            const base = insert.bossDiameter / 2;
            const boss = revolvePolygons(context, id + "boss", [[
                            vector(0 * meter, toothed / 2),
                            vector(base, toothed / 2),
                            vector(base, toothed),
                            vector(base - insert.bossHeight, insert.width),
                            vector(0 * meter, insert.width)
                        ]]);
            opBoolean(context, id + "union", { "tools" : qUnion([body, boss]), "operationType" : BooleanOperationType.UNION });
        }
        const bore = switch (chosen.definition.bore) {
                    PrintInsertBore.SPLINE_XS : AdapterBore.SPLINE_XS,
                    PrintInsertBore.KEY_8MM : AdapterBore.KEY_8MM
                } ?? AdapterBore.HEX_3_8;
        subtract(context, id + "cut", body, boreTool(context, id + "bore", adapterBore(bore, insert), XY_PLANE));
        addEndConnectors(context, id, body, 0 * meter, 0 * meter, insert.width);
        finishPart(context, id, body, insert);
    });

annotation { "Feature Type Name" : "Shaft collar",
        "Feature Type Description" : "A shaft collar." ~ CREDIT }
export const libraryShaftCollar = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is CollarBore;

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outside is CollarOutside;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.collarType is CollarType;
    }
    {
        const chosen = chosenPart(SHAFT_COLLARS, definition, ["vendor", "bore", "outside", "collarType"]);
        const collar = chosen.made;
        const body = buildCollar(context, id + "collar", collar, chosen.definition.bore, chosen.definition.collarType);
        addEndConnectors(context, id, body, 0 * meter, -collar.width / 2, collar.width / 2);
        finishPart(context, id, body, collar);
    });

annotation { "Feature Type Name" : "Shaft spacer",
        "Feature Type Description" : "A shaft spacer." ~ CREDIT }
export const libraryShaftSpacer = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is SpacerBore;

        annotation { "Name" : "Outside", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.outside is SpacerOutside;

        annotation { "Name" : "Width", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.width is SpacerWidth;
    }
    {
        const chosen = chosenPart(SHAFT_SPACERS, definition, ["vendor", "bore", "outside", "width"]);
        const spacer = chosen.made;
        const base = plane(-spacer.width / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        const body = cylinder(context, id + "spacer", base, spacer.width, spacer.outside);
        const bore = boreTool(context, id + "bore", spacerBore(chosen.definition.bore, spacer), XY_PLANE);
        var cuts = [bore, holeTools(context, id + "holes", base, spacer.width, spacer.holes)];
        if (spacer.slotWidth != undefined)
        {
            cuts = append(cuts, slotTools(context, id + "slots", spacer.slotWidth, spacer.outside, -spacer.width / 2, spacer.width));
        }
        if (spacer.nutWidth != undefined)
        {
            cuts = append(cuts, nutPocketTools(context, id + "nuts", spacer));
        }
        subtract(context, id + "cut", body, qUnion(cuts));
        markHoles(context, id + "mark", body, base, spacer.width, spacer.holes);
        addEndConnectors(context, id, body, 0 * meter, -spacer.width / 2, spacer.width / 2);
        finishPart(context, id, body, spacer);
    });

annotation { "Feature Type Name" : "Shaft block",
        "Feature Type Description" : "A block that holds a shaft to box tube." ~ CREDIT }
export const libraryShaftBlock = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Type", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.blockType is ShaftBlockType;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is ShaftBlockBore;
    }
    {
        const chosen = chosenPart(SHAFT_BLOCKS, definition, ["vendor", "blockType", "bore"]);
        const block = chosen.made;
        var body;
        if (chosen.definition.blockType == ShaftBlockType.MOTION_BLOCK)
        {
            body = buildMotionBlock(context, id + "block", block);
            addEndConnectors(context, id, body, 0 * meter, -block.padHeight, block.thickness);
        }
        else if (chosen.definition.blockType != ShaftBlockType.TUBE_MOUNT)
        {
            body = buildBearingBlock(context, id + "block", block);
            addEndConnectors(context, id, body, 0 * meter, -block.thickness / 2, block.thickness / 2);
        }
        else
        {
            body = buildTubeMount(context, id + "block", block);
            const boreCenter = block.boreHeight * Z_DIRECTION;
            opMateConnector(context, id + "mateConnector", { "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION), "owner" : body });
            opMateConnector(context, id + "topMateConnector", {
                        "coordSystem" : coordSystem(boreCenter - block.thickness / 2 * Y_DIRECTION, X_DIRECTION, -Y_DIRECTION),
                        "owner" : body
                    });
            opMateConnector(context, id + "bottomMateConnector", {
                        "coordSystem" : coordSystem(boreCenter + block.thickness / 2 * Y_DIRECTION, X_DIRECTION, Y_DIRECTION),
                        "owner" : body
                    });
        }
        finishPart(context, id, body, block);
    });

annotation { "Feature Type Name" : "Shaft coupler",
        "Feature Type Description" : "A coupler that joins two shafts end to end." ~ CREDIT }
export const libraryShaftCoupler = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Vendor", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.vendor is ShaftHardwareVendor;

        annotation { "Name" : "Bore", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.bore is CouplerBore;
    }
    {
        const chosen = chosenPart(SHAFT_COUPLERS, definition, ["vendor", "bore"]);
        const coupler = chosen.made;
        const body = buildCoupler(context, id + "coupler", coupler, chosen.definition.bore);
        addEndConnectors(context, id, body, 0 * meter, -coupler.width / 2, coupler.width / 2);
        finishPart(context, id, body, coupler);
    });

const HXL_BORE = hxlBore(undefined, ["bore"]);
// A 1 in. hex's corners, rounded as WCP's drawings of its hubs show them
const HEX_CORNER_RADIUS = 0.125 * inch;
// The #10 clearance holes in WCP's drawings
const WCP_CLEARANCE_HOLE = mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : 0.196 * inch });
// How far a cut runs past what it cuts
const OVERRUN = 0.1 * inch;

/**
 * What `parameters` pick from `sold`, and the definition with each set to the option it stands for (see
 * `resolveChoices`).
 */
function chosenPart(sold is map, definition is map, parameters is array) returns map
{
    const choices = resolveChoices(sold, definition, parameters);
    if (choices.unmade != undefined)
    {
        throw regenError("Selected vendor does not sell this combination, change the highlighted input.", [choices.unmade]);
    }
    return choices;
}

function finishPart(context is Context, id is Id, body is Query, part is map)
{
    cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
    const partMaterial = switch (part.material) {
                "ALUMINUM" : ALUMINUM,
                "ALUMINUM_7075" : ALUMINUM_7075,
                "SLS_PLASTIC" : SLS_PLASTIC,
                "ACETAL" : ACETAL,
                "POLYCARBONATE" : POLYCARBONATE,
                "STAINLESS_STEEL" : STAINLESS_STEEL,
                "STEEL" : STEEL,
                "NYLON" : NYLON
            };
    const otherColor = (part.silver ?? false) ? LIGHT_GRAY : BLACK;
    setPartProperties(context, body, part, partMaterial, isIn(part.material, ["STAINLESS_STEEL", "STEEL"]) ? STEEL_GRAY : otherColor);
}

/**
 * A hub: its boss below the origin, inside its tube, and its flange above, against the tube's end. A roller hub has a
 * raised ring for a bearing's inner race; a roller sleeve holds a bearing instead.
 */
function buildHub(context is Context, id is Id, hub is map, bore is HubBore, outside is HubOutside) returns Query
{
    const bottom = plane(-hub.length * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const flangeTop = plane(hub.flangeWidth * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const body = cylinder(context, id + "flange", XY_PLANE, hub.flangeWidth, hub.flangeDiameter);
    const boss = prism(context, id + "boss", bottom, hub.length + hub.flangeWidth / 2, function(sketch is Sketch)
        {
            if (outside == HubOutside.HXL)
            {
                skHxlOutside(sketch, "outside", HXL_WIDTH, HXL_CORNER_DIAMETER);
            }
            else if (outside == HubOutside.SPLINE_XL)
            {
                skSplineProfile(sketch, "outside", { "splineType" : SplineType.SPLINE_XL });
            }
            else if (outside == HubOutside.HEX_1 || outside == HubOutside.HEX_1_1_16)
            {
                skFilletedHex(sketch, hub.hexWidth ?? HEX_1_WIDTH, hub.cornerRadius ?? HEX_CORNER_RADIUS);
            }
            else
            {
                skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : (hub.bossDiameter ?? 1.5 * inch) / 2 });
            }
        });
    var pieces = [body, boss];
    if (hub.ringHeight != undefined)
    {
        // From inside the flange, so they share more than a face
        const ringBase = plane(hub.flangeWidth / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        pieces = append(pieces, prism(context, id + "ring", ringBase, hub.flangeWidth / 2 + hub.ringHeight, function(sketch is Sketch)
                {
                    skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : hub.ringOutside / 2 });
                    skCircle(sketch, "inside", { "center" : vector(0, 0) * meter, "radius" : hub.ringInside / 2 });
                }));
    }
    opBoolean(context, id + "union", { "tools" : qUnion(pieces), "operationType" : BooleanOperationType.UNION });

    if (hub.seatDiameter != undefined && hub.sideHoleDepth == undefined)
    {
        subtract(context, id + "cut", body, bearingSeatTool(context, id + "seat", hub));
        return body;
    }
    if (hub.seatDiameter != undefined)
    {
        const cuts = qUnion([bearingSeatTool(context, id + "seat", hub), sideHoleTool(context, id + "sideHoles", hub)]);
        subtract(context, id + "cut", body, cuts);
        markHolesAt(context, id + "mark", body, mapArray([1, -1], function(side)
                {
                    return {
                            "start" : vector(0 * meter, side * HEX_1_WIDTH / 2, -hub.sideHoleDepth),
                            "direction" : -side * Y_DIRECTION,
                            "length" : (HEX_1_WIDTH - hub.bore) / 2
                        };
                }), TAPPED_HOLE_10_32);
        return body;
    }

    // Only a roller hub's holes run through its boss too
    const holeBase = hub.slotWidth == undefined ? bottom : XY_PLANE;
    const holeLength = hub.flangeWidth - holeBase.origin[2];
    var cuts = [hubBoreTool(context, id + "bore", hub, bore), holeTools(context, id + "holes", holeBase, holeLength, hub.holes)];
    if (hub.slotWidth != undefined)
    {
        cuts = append(cuts, slotTools(context, id + "slots", hub.slotWidth, hub.flangeDiameter, 0 * meter, hub.flangeWidth));
    }
    if (hub.slotCircle != undefined)
    {
        const inward = [{ "circle" : hub.slotCircle, "angles" : [0, 60, 120, 180, 240, 300] }];
        cuts = append(cuts, circleTools(context, id + "slotEnds", holeBase, holeLength, inward, hub.slotEnd));
    }
    const counterbored = hub.counterboreDiameter == undefined ? [] : filter(hub.holes, holes => !holes.tapped);
    if (counterbored != [])
    {
        const base = plane(flangeTop.origin - hub.counterboreDepth * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        cuts = append(cuts, circleTools(context, id + "counterbores", base, hub.counterboreDepth + OVERRUN, counterbored, hub.counterboreDiameter));
    }
    subtract(context, id + "cut", body, qUnion(cuts));
    if (hub.slotCircle != undefined)
    {
        // Their walls are only sure to be there on the far side from the smaller circle
        markHolesAt(context, id + "mark", body, mapArray(concatenateArrays(mapArray(hub.holes, holes => holePoints(holes))), function(point)
                {
                    const outward = vector(point[0], point[1], 0 * meter);
                    return { "start" : planeToWorld(holeBase, point), "direction" : holeBase.normal, "length" : holeLength, "wallDirection" : normalize(outward) };
                }), WCP_CLEARANCE_HOLE);
    }
    else if (counterbored == [])
    {
        markHoles(context, id + "mark", body, holeBase, holeLength, hub.holes);
    }
    else
    {
        markHoles(context, id + "mark", body, holeBase, holeLength, filter(hub.holes, holes => holes.tapped));
        markHoles(context, id + "markCounterbored", body, holeBase, holeLength - hub.counterboreDepth, counterbored);
    }
    return body;
}

const HEX_1_WIDTH = 0.999 * inch;

/**
 * A hub joined from its flange, above the origin, and what's along its axis either side of it: its `steps`, a MAXHub's
 * spline, and a pulley's teeth.
 */
function buildSteppedHub(context is Context, id is Id, hub is map, bore is HubBore) returns Query
{
    const body = prism(context, id + "flange", XY_PLANE, hub.flangeWidth, function(sketch is Sketch)
        {
            if (hub.lobeDiameter != undefined)
            {
                skLobedFlange(sketch, hub);
            }
            else if (hub.wingSpan != undefined)
            {
                skWingedFlange(sketch, hub);
            }
            else
            {
                skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : hub.flangeDiameter / 2 });
            }
        });
    var pieces = [body];
    if (hub.splineBottom != undefined)
    {
        const base = plane(hub.splineBottom * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        pieces = append(pieces, prism(context, id + "spline", base, hub.splineTop - hub.splineBottom, function(sketch is Sketch)
                {
                    skDataArray(sketch, "outside", { "sketchDataArray" : hub.profile ?? MAX_SPLINE_HOLE });
                }));
    }
    if (hub.teeth != undefined)
    {
        pieces = append(pieces, pulleyTeeth(context, id + "teeth", mergeMaps(hub, { "outerFlangeFlat" : hub.top })));
    }
    pieces = concatenateArrays([pieces, stepTools(context, id + "steps", hub.steps ?? [])]);
    if (size(pieces) > 1)
    {
        opBoolean(context, id + "union", { "tools" : qUnion(pieces), "operationType" : BooleanOperationType.UNION });
    }

    const bottom = plane(-(hub.length + OVERRUN) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const through = hub.length + (hub.top ?? hub.flangeWidth) + 2 * OVERRUN;
    var cuts = stepTools(context, id + "seats", hub.seats ?? []);
    if (hub.bore != undefined)
    {
        cuts = append(cuts, hubBoreTool(context, id + "bore", hub, bore));
    }
    cuts = append(cuts, holeTools(context, id + "holes", bottom, through, hub.holes));
    if (hub.counterboreDiameter != undefined)
    {
        const base = plane((hub.top - hub.counterboreDepth) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        cuts = append(cuts, circleTools(context, id + "counterbores", base, hub.counterboreDepth + OVERRUN,
                    filter(hub.holes, holes => !holes.tapped), hub.counterboreDiameter));
    }
    if (hub.sideHoleDepth != undefined)
    {
        const base = plane(vector(-hub.sideHoleFrom, 0 * meter, -hub.sideHoleDepth), X_DIRECTION, Y_DIRECTION);
        cuts = append(cuts, cylinder(context, id + "sideHoles", base, 2 * hub.sideHoleFrom, TAPPED_HOLE_10_32.holeDiameter));
    }
    subtract(context, id + "cut", body, qUnion(cuts));
    if (hub.sideHoleDepth != undefined)
    {
        markHolesAt(context, id + "markSide", body, mapArray([1, -1], function(side)
                {
                    return {
                            "start" : vector(side * hub.sideHoleFrom / 2, 0 * meter, -hub.sideHoleDepth),
                            "direction" : -side * X_DIRECTION,
                            "length" : (hub.sideHoleFrom - (hub.sideHoleTo ?? hub.bore)) / 2
                        };
                }), TAPPED_HOLE_10_32);
    }

    // Bolts go through a bolt circle hub's flange, and a MAXHub's whole length
    const markBase = hub.splineBottom == undefined ? XY_PLANE : plane(hub.splineBottom * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const markLength = hub.flangeWidth - markBase.origin[2];
    for (var i, group in hub.holes)
    {
        const length = hub.counterboreDiameter == undefined || group.tapped ? markLength : hub.top - hub.counterboreDepth - markBase.origin[2];
        markHoles(context, id + ("mark" ~ i), body, markBase, length, [group]);
    }
    return body;
}

/** A cylinder about Z for each of `steps`. */
function stepTools(context is Context, id is Id, steps is array) returns array
{
    var tools = [];
    for (var i, step in steps)
    {
        tools = append(tools, cylinder(context, id + i, plane(step[1] * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), step[2] - step[1], step[0]));
    }
    return tools;
}

/** A round flange with a lobe round each of its holes, filleted into it. */
function skLobedFlange(sketch is Sketch, hub is map)
{
    const group = hub.holes[0];
    const radius = hub.flangeDiameter / 2;
    const lobe = hub.lobeDiameter / 2;
    const out = group.circle / 2;
    const fillet = hub.lobeFillet;
    // The angle at the axis between a lobe and its fillets' centers
    const between = acos((out ^ 2 + (radius + fillet) ^ 2 - (lobe + fillet) ^ 2) / (2 * out * (radius + fillet)));
    const count = size(group.angles);
    const toward = angle => vector(cos(angle), sin(angle));
    for (var i, degrees in group.angles)
    {
        const angle = degrees * degree;
        const center = out * toward(angle);
        var ends = [];
        for (var side in [-1, 1])
        {
            const filletCenter = (radius + fillet) * toward(angle + side * between);
            const onRim = radius * toward(angle + side * between);
            const onLobe = center + lobe * normalize(filletCenter - center);
            const middle = filletCenter + fillet * normalize(normalize(onRim - filletCenter) + normalize(onLobe - filletCenter));
            skArc(sketch, "fillet" ~ i ~ "x" ~ side, { "start" : onRim, "mid" : middle, "end" : onLobe });
            ends = append(ends, onLobe);
        }
        skArc(sketch, "lobe" ~ i, { "start" : ends[0], "mid" : (out + lobe) * toward(angle), "end" : ends[1] });
        const step = 360 * degree / count;
        skArc(sketch, "rim" ~ i, {
                    "start" : radius * toward(angle + between),
                    "mid" : radius * toward(angle + step / 2),
                    "end" : radius * toward(angle + step - between)
                });
    }
}

/** A round flange drawn out along X to a smaller round end each way, its sides tangent to both. */
function skWingedFlange(sketch is Sketch, hub is map)
{
    const radius = hub.flangeDiameter / 2;
    const end = hub.wingDiameter / 2;
    const out = hub.wingSpan / 2;
    // From X to where a side touches both circles
    const angle = acos((radius - end) / out);
    const toward = angle => vector(cos(angle), sin(angle));
    for (var side in [0, 180])
    {
        const turn = side * degree;
        const center = out * toward(turn);
        skArc(sketch, "end" ~ side, {
                    "start" : center + end * toward(turn - angle),
                    "mid" : center + end * toward(turn),
                    "end" : center + end * toward(turn + angle)
                });
        skArc(sketch, "middle" ~ side, {
                    "start" : radius * toward(turn + angle),
                    "mid" : radius * toward(turn + 90 * degree),
                    "end" : radius * toward(turn + 180 * degree - angle)
                });
        skLineSegment(sketch, "from" ~ side, { "start" : center + end * toward(turn + angle), "end" : radius * toward(turn + angle) });
        skLineSegment(sketch, "to" ~ side, { "start" : center + end * toward(turn - angle), "end" : radius * toward(turn - angle) });
    }
}

/** A hub's bore, its hex turned 30 degrees from the hub's outside. */
function hubBoreTool(context is Context, id is Id, hub is map, bore is HubBore) returns Query
{
    if (bore == HubBore.HXL)
    {
        return boreTool(context, id, HXL_BORE, XY_PLANE);
    }
    const isHex = bore == HubBore.HEX_1_2 || bore == HubBore.HEX_3_8;
    return boreTool(context, id, {
                    "shape" : isHex ? BoreShape.HEX : BoreShape.ROUND,
                    "across" : hub.bore,
                    "clearance" : 0 * meter,
                    "outline" : bore == HubBore.KEY_8MM ?
                        keyedOutline({ "diameter" : hub.bore, "keyWidth" : hub.keyWidth, "keyHeight" : hub.keyHeight }) :
                        undefined,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore, plane(WORLD_ORIGIN, Z_DIRECTION, Y_DIRECTION));
}

/**
 * A roller sleeve's inside, down from its flange: a recess for its bearing's flange, the bearing's seat, and its bore,
 * where the seat doesn't go right through.
 */
function bearingSeatTool(context is Context, id is Id, sleeve is map) returns Query
{
    const top = sleeve.flangeWidth;
    const seatTop = top - sleeve.recessDepth;
    const bottom = -sleeve.length - OVERRUN;
    var points = [vector(0 * meter, bottom)];
    if (sleeve.bore == undefined)
    {
        points = append(points, vector(sleeve.seatDiameter / 2, bottom));
    }
    else
    {
        const seatBottom = seatTop - sleeve.seatDepth;
        points = concatenateArrays([points, [
                        vector(sleeve.bore / 2, bottom),
                        vector(sleeve.bore / 2, seatBottom),
                        vector(sleeve.seatDiameter / 2, seatBottom)
                    ]]);
    }
    return revolvePolygon(context, id, concatenateArrays([points, [
                            vector(sleeve.seatDiameter / 2, seatTop),
                            vector(sleeve.recessDiameter / 2, seatTop),
                            vector(sleeve.recessDiameter / 2, top + OVERRUN),
                            vector(0 * meter, top + OVERRUN)
                        ]]), concatenateArrays([["bottom"], sleeve.bore == undefined ? [] : ["bore", "seatFloor"], ["seat", "recessFloor", "recess", "above", "axis"]]));
}

/** A roller sleeve's holes, in through two of its hex's flats. */
function sideHoleTool(context is Context, id is Id, sleeve is map) returns Query
{
    const reach = HEX_1_WIDTH / 2 + OVERRUN;
    const base = plane(vector(0 * meter, -reach, -sleeve.sideHoleDepth), Y_DIRECTION, X_DIRECTION);
    return cylinder(context, id, base, 2 * reach, TAPPED_HOLE_10_32.holeDiameter);
}

/**
 * A stub roller hub: its boss below the origin, inside its tube, and above it a flange, then on some an HXL, or a
 * pulley, out past the tube's end. Its two bearings are part of it, so its bore is theirs.
 */
function buildStubHub(context is Context, id is Id, hub is map, outside is HubOutside) returns Query
{
    const bottom = -hub.length;
    const body = cylinder(context, id + "flange", XY_PLANE, hub.flangeWidth, hub.flangeDiameter);
    var pieces = [body, prism(context, id + "boss", plane(bottom * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), hub.length + hub.flangeWidth / 2, function(sketch is Sketch)
        {
            if (outside == HubOutside.HEX_1)
            {
                skFilletedHex(sketch, HEX_1_WIDTH, HEX_CORNER_RADIUS);
            }
            else
            {
                skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : hub.roundDiameter / 2 });
            }
        })];
    // Each from inside the last, so they share more than a face
    const inFlange = hub.flangeWidth / 2;
    if (hub.hxlLength != undefined)
    {
        pieces = append(pieces, prism(context, id + "hxl", plane(inFlange * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), inFlange + hub.hxlLength, function(sketch is Sketch)
                {
                    skHxlOutside(sketch, "outside", HXL_WIDTH, HXL_CORNER_DIAMETER);
                }));
        pieces = append(pieces, stubHubCap(context, id + "cap", hub));
    }
    else if (hub.teeth != undefined)
    {
        pieces = append(pieces, pulleyCore(context, id + "core", hub));
    }
    opBoolean(context, id + "union", { "tools" : qUnion(pieces), "operationType" : BooleanOperationType.UNION });

    const directions = outside == HubOutside.HEX_1 ? [Y_DIRECTION] : [X_DIRECTION, Y_DIRECTION];
    var cuts = [stubHubInside(context, id + "inside", hub)];
    var sideHoles = [];
    const reach = hub.flangeDiameter / 2;
    const surface = (hub.roundDiameter ?? HEX_1_WIDTH) / 2;
    for (var i, direction in directions)
    {
        const center = vector(0 * meter, 0 * meter, -hub.sideHoleDepth);
        const base = plane(center - reach * direction, direction, Z_DIRECTION);
        cuts = append(cuts, cylinder(context, id + ("sideHoles" ~ i), base, 2 * reach, TAPPED_HOLE_10_32.holeDiameter));
        for (var side in [1, -1])
        {
            sideHoles = append(sideHoles, {
                        "start" : center + side * surface * direction,
                        "direction" : -side * direction,
                        "length" : surface - hub.spaceDiameter / 2
                    });
        }
    }
    subtract(context, id + "cut", body, qUnion(cuts));
    if (hub.teeth != undefined)
    {
        // Last, as cutting a part with so many faces is slow offline
        const teeth = pulleyTeeth(context, id + "teeth", hub);
        opBoolean(context, id + "addTeeth", { "tools" : qUnion([body, teeth]), "operationType" : BooleanOperationType.UNION });
    }
    markHolesAt(context, id + "mark", body, sideHoles, TAPPED_HOLE_10_32);
    return body;
}

/** What a stub hub's inside leaves open: all but its bearings, the lower one's snap ring groove included. */
function stubHubInside(context is Context, id is Id, hub is map) returns Query
{
    const bottom = -hub.length;
    const outside = hub.bearingDiameter / 2;
    const lower = bottom + hub.lowerPocketDepth;
    const lowerBearing = lower - hub.bearingWidth;
    const upper = hub.top - hub.upperPocketDepth;
    const upperBearing = upper + hub.bearingWidth;
    return revolvePolygons(context, id, [[
                    vector(0 * meter, bottom - OVERRUN),
                    vector(outside, bottom - OVERRUN),
                    vector(outside, lowerBearing - hub.grooveWidth),
                    vector(hub.grooveDiameter / 2, lowerBearing - hub.grooveWidth),
                    vector(hub.grooveDiameter / 2, lowerBearing),
                    vector(hub.bore / 2, lowerBearing),
                    vector(hub.bore / 2, lower),
                    vector(hub.spaceDiameter / 2, lower),
                    vector(hub.spaceDiameter / 2, upper),
                    vector(hub.bore / 2, upper),
                    vector(hub.bore / 2, upperBearing),
                    vector(outside, upperBearing),
                    vector(outside, hub.top + OVERRUN),
                    vector(0 * meter, hub.top + OVERRUN)
                ]]);
}

/** Past a stub hub's HXL: its groove, the snap ring in it, and its end. */
function stubHubCap(context is Context, id is Id, hub is map) returns Query
{
    const hxlTop = hub.flangeWidth + hub.hxlLength;
    const inHxl = hxlTop - hub.flangeWidth;
    const groove = hub.ringGrooveDiameter / 2;
    const ring = hub.ringDiameter / 2;
    return revolvePolygons(context, id, [[
                    vector(0 * meter, inHxl),
                    vector(groove, inHxl),
                    vector(groove, hxlTop),
                    vector(ring, hxlTop),
                    vector(ring, hxlTop + hub.ringWidth),
                    vector(groove, hxlTop + hub.ringWidth),
                    vector(groove, hxlTop + hub.ringGrooveWidth),
                    vector(hub.capDiameter / 2, hxlTop + hub.ringGrooveWidth),
                    vector(hub.capDiameter / 2, hub.top),
                    vector(0 * meter, hub.top)
                ]]);
}

// How far inside a pulley's teeth's roots its core reaches, and twice as far, where the teeth start: they overlap between
const ROOT_CLEARANCE = 0.25 * millimeter;

/** A pulley hub inside its teeth, with its outer flange, dished on its far side, and its end. */
function pulleyCore(context is Context, id is Id, hub is map) returns Query
{
    const core = hub.rootDiameter / 2 - ROOT_CLEARANCE;
    const flat = hub.outerFlangeFlatDiameter / 2;
    const outside = hub.flangeDiameter / 2;
    return revolvePolygons(context, id, [[
                    vector(0 * meter, hub.flangeWidth / 2),
                    vector(core, hub.flangeWidth / 2),
                    vector(core, hub.teethTop),
                    vector(outside, hub.teethTop),
                    vector(outside, hub.outerFlangeTop),
                    vector(flat, hub.outerFlangeFlat),
                    vector(hub.capDiameter / 2, hub.outerFlangeFlat),
                    vector(hub.capDiameter / 2, hub.top),
                    vector(0 * meter, hub.top)
                ]]);
}

/** A ring of HTD 5mm teeth, from halfway into one flange to halfway into the other. */
function pulleyTeeth(context is Context, id is Id, hub is map) returns Query
{
    const base = plane(hub.flangeWidth / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const top = (hub.teethTop + hub.outerFlangeFlat) / 2;
    sketchPulleyGrooves(context, id + "profile", base, BeltType._5_MM_HTD, hub.teeth, 0 * meter, 0 * meter);
    opExtrude(context, id + "extrude", {
                "entities" : qCreatedBy(id + "profile", EntityType.FACE),
                "direction" : Z_DIRECTION,
                "endBound" : BoundingType.BLIND,
                "endDepth" : top - base.origin[2]
            });
    const teeth = qCreatedBy(id + "extrude", EntityType.BODY);
    const inside = plane(vector(0 * meter, 0 * meter, -OVERRUN), Z_DIRECTION, X_DIRECTION);
    subtract(context, id + "ring", teeth, cylinder(context, id + "core", inside, top + 2 * OVERRUN, hub.rootDiameter - 4 * ROOT_CLEARANCE));
    return teeth;
}

/**
 * A stub shaft: up from the origin, where the hub's bearing sits on its shoulder, through the hub to its snap ring, then
 * flats for a wrench. Its head below has a pocket for the nut of the #10 screw through it.
 */
function buildStubShaft(context is Context, id is Id, shaft is map) returns Query
{
    const head = shaft.headDiameter / 2;
    const radius = shaft.diameter / 2;
    const groove = shaft.grooveDiameter / 2;
    var points = [vector(0 * meter, -shaft.headWidth), vector(head, -shaft.headWidth), vector(head, -shaft.shoulderWidth)];
    if (shaft.shoulderWidth > 0 * meter)
    {
        points = concatenateArrays([points, [vector(shaft.shoulderDiameter / 2, -shaft.shoulderWidth), vector(shaft.shoulderDiameter / 2, 0 * meter)]]);
    }
    const body = revolvePolygon(context, id + "body", concatenateArrays([points, [
                            vector(radius, 0 * meter),
                            vector(radius, shaft.span),
                            vector(groove, shaft.span),
                            vector(groove, shaft.span + shaft.grooveWidth),
                            vector(radius, shaft.span + shaft.grooveWidth),
                            vector(radius, shaft.top),
                            vector(0 * meter, shaft.top)
                        ]]), concatenateArrays([
                        ["bottom", "head"],
                        shaft.shoulderWidth > 0 * meter ? ["headTop", "shoulder"] : [],
                        ["seat", "shaft", "grooveBottom", "groove", "grooveTop", "end", "top", "axis"]
                    ]));

    const past = plane((-shaft.headWidth - OVERRUN) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const holeStart = shaft.nutDepth - shaft.headWidth;
    const flats = prism(context, id + "flats", plane(shaft.span * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), shaft.top - shaft.span + OVERRUN, function(sketch is Sketch)
        {
            for (var side in [1, -1])
            {
                skRectangle(sketch, "flat" ~ side, {
                            "firstCorner" : vector(side * shaft.flats / 2, -shaft.diameter),
                            "secondCorner" : vector(side * shaft.diameter, shaft.diameter)
                        });
            }
        });
    subtract(context, id + "cut", body, qUnion([
                    flats,
                    cylinder(context, id + "hole", past, shaft.headWidth + shaft.top + 2 * OVERRUN, WCP_CLEARANCE_HOLE.holeDiameter),
                    prism(context, id + "nut", past, shaft.nutDepth + OVERRUN, function(sketch is Sketch)
                        {
                            skHexAt(sketch, "nut", vector(0, 0) * meter, shaft.nutWidth, 0 * degree);
                        })
                ]));

    // From inside the shaft and clear of its groove's sides, so they share more than a face
    const ringInside = shaft.flats / 2 - 0.02 * inch;
    const ringBottom = shaft.span + (shaft.grooveWidth - shaft.ringWidth) / 2;
    const ring = prism(context, id + "ring", plane(ringBottom * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), shaft.ringWidth, function(sketch is Sketch)
        {
            skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : shaft.ringDiameter / 2 });
            skCircle(sketch, "inside", { "center" : vector(0, 0) * meter, "radius" : ringInside });
        });
    opBoolean(context, id + "union", { "tools" : qUnion([body, ring]), "operationType" : BooleanOperationType.UNION });
    markHolesAt(context, id + "mark", body, [{
                        "start" : holeStart * Z_DIRECTION,
                        "direction" : Z_DIRECTION,
                        "length" : shaft.top - holeStart
                    }], WCP_CLEARANCE_HOLE);
    return body;
}

/**
 * A clamping collar, centered on the origin, its gap along X and its screws along Y. The screws are part of it: a split
 * one's two halves are joined across their gap by them.
 */
function buildCollar(context is Context, id is Id, collar is map, bore is CollarBore, collarType is CollarType) returns Query
{
    const base = plane(-collar.width / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    if (collarType == CollarType.SET_SCREW)
    {
        return buildSetScrewCollar(context, id, collar, base);
    }
    const sides = collarType == CollarType.ONE_PIECE ? [1] : [1, -1];
    const body = collar.webWidth == undefined ?
        cylinder(context, id + "body", base, collar.width, collar.outside) :
        moldedCollar(context, id + "body", base, collar, sides);
    if (collar.earEnd != undefined)
    {
        widenCollar(context, id + "ear", body, base, collar);
    }
    const gap = prism(context, id + "gap", plane(-collar.gap / 2 * Y_DIRECTION, Y_DIRECTION, X_DIRECTION), collar.gap, function(sketch is Sketch)
        {
            const corner = vector(collar.outside, collar.width);
            const start = collar.gapEnd == undefined ? -corner : vector(-collar.gapEnd, -collar.width);
            skRectangle(sketch, "gap", { "firstCorner" : start, "secondCorner" : corner });
            for (var side in sides)
            {
                skCircle(sketch, "screw" ~ side, { "center" : vector(side * collar.screwSpacing / 2, 0 * meter), "radius" : collar.screwDiameter / 2 });
            }
        });
    const borePlane = (collar.boreTurned ?? false) ? plane(WORLD_ORIGIN, Z_DIRECTION, Y_DIRECTION) : XY_PLANE;
    const boreCut = boreTool(context, id + "bore", collarBore(bore, collar), borePlane);
    const screws = clampingScrewTools(context, id + "screws", collar, sides, collarType == CollarType.BALANCED);
    if (collar.webWidth != undefined)
    {
        subtract(context, id + "cut", body, qUnion([boreCut, gap, screws]));
        return body;
    }

    // One at a time and in this order, which is what the evaluator's kernel can cut
    const face = collar.width / 2 - (collar.bossHeight ?? 0 * meter);
    const screwsPastFace = collar.screwHeadDiameter / 2 > face;
    var cuts = [boreCut];
    if (!screwsPastFace)
    {
        cuts = append(cuts, screws);
    }
    if (collar.chamfer != undefined)
    {
        cuts = append(cuts, collarChamferTools(context, id + "chamfers", collar, face));
    }
    cuts = append(cuts, gap);
    if (collar.bossHeight != undefined)
    {
        cuts = append(cuts, collarFaceTools(context, id + "faces", collar, face));
    }
    if (collar.lipHeight != undefined)
    {
        // Its lip, at its bottom, is what's left inside this
        cuts = append(cuts, prism(context, id + "lip", plane((collar.lipHeight - collar.width / 2) * Z_DIRECTION, -Z_DIRECTION, X_DIRECTION), collar.lipHeight + OVERRUN, function(sketch is Sketch)
                {
                    skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : collar.earEnd + OVERRUN });
                    skCircle(sketch, "lip", { "center" : vector(0, 0) * meter, "radius" : collar.lipDiameter / 2 });
                }));
    }
    if (screwsPastFace)
    {
        cuts = append(cuts, screws);
    }
    const recess = collar.counterboreDepth ?? 0 * meter;
    if (collar.holes != [])
    {
        cuts = append(cuts, holeTools(context, id + "holes", base, collar.width, collar.holes));
    }
    if (collar.counterboreDepth != undefined)
    {
        const upper = plane((collar.width / 2 - recess) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        const lower = plane(base.origin - OVERRUN * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
        cuts = append(cuts, qUnion([
                        circleTools(context, id + "upperCounterbores", upper, recess + OVERRUN, collar.holes, collar.counterboreDiameter),
                        circleTools(context, id + "lowerCounterbores", lower, recess + OVERRUN, collar.holes, collar.counterboreDiameter)
                    ]));
    }
    for (var i, cut in cuts)
    {
        subtract(context, id + ("cut" ~ i), body, cut);
    }
    if (collar.screwHeadOutside != undefined)
    {
        addScrewHead(context, id + "head", body, collar);
    }
    const threadBase = plane(base.origin + recess * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    markHoles(context, id + "mark", body, threadBase, collar.width - 2 * recess, collar.holes);
    return body;
}

/** Adds a one-piece collar's screw's head, in its pocket, where it stands out past the collar. */
function addScrewHead(context is Context, id is Id, body is Query, collar is map)
{
    const out = -Y_DIRECTION;
    const end = plane(collar.screwSpacing / 2 * X_DIRECTION + (collar.row ?? 0 * meter) * Z_DIRECTION + collar.screwHeadEnd * out, out, X_DIRECTION);
    const height = collar.screwDiameter;
    const head = cylinder(context, id + "head", plane(end.origin - 1.1 * height * out, out, X_DIRECTION), 1.1 * height, collar.screwHeadOutside);
    opBoolean(context, id + "union", { "tools" : qUnion([body, head]), "operationType" : BooleanOperationType.UNION });
    subtract(context, id + "key", body, prism(context, id + "keyTool", plane(end.origin - height / 2 * out, out, X_DIRECTION), height, function(sketch is Sketch)
                {
                    skRegularPolygon(sketch, "hex", {
                                "center" : vector(0, 0) * meter,
                                "firstVertex" : vector(0 * meter, collar.screwKey / sqrt(3)),
                                "sides" : 6
                            });
                }));
}

/** Widens a collar around its screw, past its outside. */
function widenCollar(context is Context, id is Id, body is Query, base is Plane, collar is map)
{
    const tools = [body, prism(context, id + "ear", base, collar.width, function(sketch is Sketch)
                {
                    const half = [
                            vector(collar.earEnd, collar.earEndHeight / 2),
                            vector(collar.earStart, collar.earHeight / 2),
                            vector(0 * meter, collar.earHeight / 2)
                        ];
                    const points = concatenateArrays([half, reverse(mapArray(half, point => vector(point[0], -point[1])))]);
                    skPolyline(sketch, "ear", { "points" : append(points, points[0]) });
                })];
    opBoolean(context, id + "union", { "tools" : qUnion(tools), "operationType" : BooleanOperationType.UNION });
}

/** A collar held by its two set screws, along X and Y, which are part of it. */
function buildSetScrewCollar(context is Context, id is Id, collar is map, base is Plane) returns Query
{
    const body = cylinder(context, id + "body", base, collar.width, collar.outside);
    subtract(context, id + "chamfer", body, collarChamferTools(context, id + "chamfers", collar, collar.width / 2));
    var screws = [body];
    var keys = [];
    for (var i, out in [X_DIRECTION, Y_DIRECTION])
    {
        const start = plane(collar.setScrewStart * out, out, Z_DIRECTION);
        const end = plane((collar.setScrewStart + collar.setScrewLength / 2) * out, out, Z_DIRECTION);
        screws = append(screws, cylinder(context, id + ("screw" ~ i), start, collar.setScrewLength, collar.setScrewDiameter));
        keys = append(keys, prism(context, id + ("key" ~ i), end, collar.setScrewLength, function(sketch is Sketch)
                {
                    skRegularPolygon(sketch, "hex", {
                                "center" : vector(0, 0) * meter,
                                "firstVertex" : vector(0 * meter, collar.setScrewKey / sqrt(3)),
                                "sides" : 6
                            });
                }));
    }
    subtract(context, id + "bore", body, cylinder(context, id + "boreTool", plane(base.origin - OVERRUN * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), collar.width + 2 * OVERRUN, collar.bore));
    opBoolean(context, id + "union", { "tools" : qUnion(screws), "operationType" : BooleanOperationType.UNION });
    subtract(context, id + "keys", body, qUnion(keys));
    return body;
}

/** What's off a collar's faces, around the boss on each. */
function collarFaceTools(context is Context, id is Id, collar is map, face is ValueWithUnits) returns Query
{
    var tools = [];
    for (var side in [1, -1])
    {
        const base = plane(side * face * Z_DIRECTION, side * Z_DIRECTION, X_DIRECTION);
        tools = append(tools, prism(context, id + ("side" ~ side), base, collar.bossHeight + OVERRUN, function(sketch is Sketch)
                {
                    skCircle(sketch, "outside", { "center" : vector(0, 0) * meter, "radius" : collar.outside / 2 + OVERRUN });
                    skCircle(sketch, "boss", { "center" : vector(0, 0) * meter, "radius" : collar.bossDiameter / 2 });
                }));
    }
    return qUnion(tools);
}

/** What's off a collar's outer edges. */
function collarChamferTools(context is Context, id is Id, collar is map, face is ValueWithUnits) returns Query
{
    const radius = collar.outside / 2;
    const upper = [
            vector(radius - collar.chamfer - OVERRUN, face + OVERRUN),
            vector(radius + OVERRUN, face - collar.chamfer - OVERRUN),
            vector(radius + OVERRUN, face + OVERRUN)
        ];
    return revolvePolygons(context, id, [upper, mapArray(upper, point => vector(point[0], -point[1]))]);
}

/**
 * A molded collar before it's cut: a thin web around a hub, with a boss around each screw, and a block where a one-piece
 * one's gap ends.
 */
function moldedCollar(context is Context, id is Id, base is Plane, collar is map, sides is array) returns Query
{
    const web = cylinder(context, id + "web", plane(-collar.webWidth / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), collar.webWidth, collar.outside);
    var bosses = [web, cylinder(context, id + "hub", base, collar.width, collar.hubDiameter)];
    for (var side in sides)
    {
        const under = plane(vector(side * collar.screwSpacing / 2, -collar.screwBossTop, 0 * meter), Y_DIRECTION, X_DIRECTION);
        bosses = append(bosses, cylinder(context, id + ("screw" ~ side), under, collar.screwBossTop + collar.screwBossBottom, collar.screwBossDiameter));
    }
    if (collar.blockEnd != undefined)
    {
        bosses = append(bosses, prism(context, id + "block", plane(-collar.blockWidth / 2 * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), collar.blockWidth, function(sketch is Sketch)
                {
                    skRectangle(sketch, "block", {
                                "firstCorner" : vector(-collar.blockEnd, -collar.blockHeight / 2),
                                "secondCorner" : vector(-collar.bore / 2, collar.blockHeight / 2)
                            });
                }));
    }
    opBoolean(context, id + "union", { "tools" : qUnion(bosses), "operationType" : BooleanOperationType.UNION });
    return web;
}

function collarBore(bore is CollarBore, collar is map) returns Bore
{
    const same = switch (bore) {
                CollarBore.HXL : SpacerBore.HXL,
                CollarBore.MAX_SPLINE : SpacerBore.MAX_SPLINE,
                CollarBore.SPLINE_XS : SpacerBore.SPLINE_XS,
                CollarBore.HEX_1_2 : SpacerBore.HEX_1_2,
                CollarBore.HEX_3_8 : SpacerBore.HEX_3_8
            } ?? SpacerBore.ROUND_8MM;
    return spacerBore(same, collar);
}

/**
 * What opens a collar's side to its clamping screws: a pocket over each head in one half, and each one's tapped hole out
 * of the other. A balanced one's screws face opposite ways.
 */
function clampingScrewTools(context is Context, id is Id, collar is map, sides is array, balanced is boolean) returns Query
{
    var tools = [];
    for (var side in sides)
    {
        const screwId = id + (side > 0 ? "plus" : "minus");
        const center = side * collar.screwSpacing / 2 * X_DIRECTION + (collar.row ?? 0 * meter) * Z_DIRECTION;
        const toHead = ((balanced && side < 0) != (collar.flipped ?? false) ? 1 : -1) * Y_DIRECTION;
        const head = plane(center + collar.screwHeadEnd * toHead, toHead, X_DIRECTION);
        const end = plane(center - collar.screwEnd * toHead, -toHead, X_DIRECTION);
        const keyDepth = collar.screwDiameter / 2;
        tools = append(tools, cylinder(context, screwId + "end", end, collar.outside / 2, collar.screwHoleDiameter));
        if (collar.screwHeadOutside != undefined)
        {
            const seat = plane(head.origin - collar.screwDiameter * toHead, toHead, X_DIRECTION);
            tools = append(tools, cylinder(context, screwId + "head", seat, collar.outside / 2, collar.screwHeadDiameter));
            continue;
        }
        tools = append(tools, cylinder(context, screwId + "head", head, collar.outside / 2, collar.screwHeadDiameter));
        tools = append(tools, prism(context, screwId + "key", plane(head.origin - keyDepth * toHead, toHead, X_DIRECTION), 2 * keyDepth, function(sketch is Sketch)
                {
                    skRegularPolygon(sketch, "hex", {
                                "center" : vector(0, 0) * meter,
                                "firstVertex" : vector(0 * meter, collar.screwKey / sqrt(3)),
                                "sides" : 6
                            });
                }));
    }
    return qUnion(tools);
}

/**
 * A coupler, clamped on two shafts by its rows of screws, which are part of it: its halves are joined across its gap by
 * their shanks, or by the beam between a beam coupler's ends.
 */
function buildCoupler(context is Context, id is Id, coupler is map, bore is CouplerBore) returns Query
{
    const half = coupler.width / 2;
    const base = plane(-half * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const body = cylinder(context, id + "body", base, coupler.width, coupler.outside);
    const below = plane(-(half + OVERRUN) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const through = coupler.width + 2 * OVERRUN;
    const isHex = bore != CouplerBore.ROUND_1_4;
    var cuts = [boreTool(context, id + "bore", {
                    "shape" : isHex ? BoreShape.HEX : BoreShape.ROUND,
                    "across" : coupler.bore,
                    "clearance" : 0 * meter,
                    "parameters" : ["bore"],
                    "chamferParameters" : []
                } as Bore, XY_PLANE)];
    if (coupler.keyWidth != undefined)
    {
        cuts = append(cuts, prism(context, id + "key", below, through, function(sketch is Sketch)
                {
                    skBox(sketch, "key", vector(0, 0) * meter, coupler.keyWidth / 2, coupler.keyReach / 2);
                }));
    }
    if (coupler.flats != undefined)
    {
        cuts = append(cuts, prism(context, id + "flats", below, through, function(sketch is Sketch)
                {
                    for (var side in [1, -1])
                    {
                        skBox(sketch, "flat" ~ side, vector(0 * meter, side * coupler.flats), coupler.outside, coupler.flats / 2);
                    }
                }));
    }
    if (coupler.crossHole != undefined)
    {
        const across = plane(-coupler.outside * Y_DIRECTION, Y_DIRECTION, X_DIRECTION);
        const points = [vector(0 * meter, coupler.crossHoleAt), vector(0 * meter, -coupler.crossHoleAt)];
        cuts = append(cuts, pointTools(context, id + "crossHoles", across, 2 * coupler.outside, points, coupler.crossHole));
    }
    if (coupler.beamSlot != undefined)
    {
        // Straight slots from alternate sides, where the coupler's own are helical
        for (var i, height in [-0.15, -0.05, 0.05, 0.15])
        {
            const at = plane((height * inch - coupler.beamSlot / 2) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
            const side = i % 2 == 0 ? 1 : -1;
            cuts = append(cuts, prism(context, id + ("beam" ~ i), at, coupler.beamSlot, function(sketch is Sketch)
                    {
                        skBox(sketch, "slot", vector(0 * meter, side * coupler.beamWall), coupler.outside, coupler.outside / 2);
                    }));
        }
    }
    for (var i, row in coupler.screwRows)
    {
        const flipped = coupler.screwsFace == "BY_END" && row > 0 * meter;
        cuts = append(cuts, clampingScrewTools(context, id + ("screws" ~ i), mergeMaps(coupler, { "row" : row, "flipped" : flipped }), [1, -1], coupler.screwsFace == "BY_SIDE"));
    }
    cuts = append(cuts, prism(context, id + "gap", plane(-coupler.gap / 2 * Y_DIRECTION, Y_DIRECTION, X_DIRECTION), coupler.gap, function(sketch is Sketch)
            {
                if (coupler.gapEnd == undefined)
                {
                    skBox(sketch, "gap", vector(0, 0) * meter, coupler.outside, coupler.width);
                }
                else
                {
                    const middle = (coupler.gapEnd + coupler.width) / 2;
                    skBox(sketch, "upper", vector(0 * meter, middle), coupler.outside, coupler.width - middle);
                    skBox(sketch, "lower", vector(0 * meter, -middle), coupler.outside, coupler.width - middle);
                }
                for (var i, row in coupler.screwRows)
                {
                    for (var side in [1, -1])
                    {
                        skCircle(sketch, "screw" ~ i ~ "x" ~ side, { "center" : vector(side * coupler.screwSpacing / 2, -row), "radius" : coupler.screwDiameter / 2 });
                    }
                }
            }));
    if (coupler.bossHeight != undefined)
    {
        cuts = append(cuts, collarFaceTools(context, id + "faces", coupler, half - coupler.bossHeight));
    }
    // One at a time, as a collar's are
    for (var i, cut in cuts)
    {
        subtract(context, id + ("cut" ~ i), body, cut);
    }
    if (coupler.crossHole != undefined)
    {
        const wall = coupler.flats / 2 - coupler.bore / 2;
        var holes = [];
        for (var side in [1, -1])
        {
            for (var end in [1, -1])
            {
                holes = append(holes, {
                            "start" : vector(0 * meter, side * coupler.flats / 2, end * coupler.crossHoleAt),
                            "direction" : -side * Y_DIRECTION,
                            "length" : wall
                        });
            }
        }
        markHolesAt(context, id + "mark", body, holes, { "holeDiameter" : coupler.crossHole, "size" : "#8" });
    }
    return body;
}

/** A rectangle by its center and half its width and height. */
function skBox(sketch is Sketch, sketchId is string, center is Vector, halfX is ValueWithUnits, halfY is ValueWithUnits)
{
    const corner = vector(halfX, halfY);
    skRectangle(sketch, sketchId, { "firstCorner" : center - corner, "secondCorner" : center + corner });
}

// REV-29-2955's button head, and its clearance hole
const BUTTON_HEAD = { "diameter" : 0.361 * inch, "height" : 0.1005 * inch, "shank" : 0.19 * inch, "hole" : 0.1969 * inch };

/**
 * REV's bearing block: a plate against each face of a tube along X, a lip at each corner beside it, and the screws that
 * clamp them, which join it into one part. Its shaft is at the origin, `offset` along X from the tube's middle on a 2x1.
 */
function buildBearingBlock(context is Context, id is Id, block is map) returns Query
{
    const middle = -block.offset;
    const inside = block.thickness / 2 - block.plateWidth;
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const at = corner => vector(middle + corner[0] * block.cornerX, corner[1] * block.cornerY);
    var plates = [];
    for (var side in [1, -1])
    {
        const sideId = id + (side > 0 ? "top" : "bottom");
        const base = plane(side * (inside - block.lip) * Z_DIRECTION, side * Z_DIRECTION, X_DIRECTION);
        const plate = prism(context, sideId + "plate", base, block.plateWidth + block.lip, function(sketch is Sketch)
            {
                skBearingPlate(sketch, block, middle);
            });
        // Cut from past the lips, clear of them
        const under = plane(base.origin - side * OVERRUN * Z_DIRECTION, base.normal, X_DIRECTION);
        const depth = block.lip + OVERRUN;
        subtract(context, sideId + "cutTube", plate, qUnion([
                        prism(context, sideId + "alongX", under, depth, sketch => skBox(sketch, "box", vector(middle, 0 * meter), 2 * block.edgeX, block.tubeY)),
                        prism(context, sideId + "alongY", under, depth, sketch => skBox(sketch, "box", vector(middle, 0 * meter), block.tubeX, 2 * block.edgeY))
                    ]));
        plates = append(plates, plate);
    }

    // Each goes through the plate it's put in from and into the other
    var screws = [];
    var tapped = [];
    var clearance = [];
    for (var i, corner in corners)
    {
        const isScrew = block.screws == 4 || i % 2 == 0;
        // The other two corners' holes are the other way round
        const facing = isScrew ? 1 : -1;
        const point = at(corner);
        clearance = append(clearance, { "point" : point, "side" : facing });
        if (isScrew)
        {
            const shank = plane(vector(point[0], point[1], -block.thickness / 2), Z_DIRECTION, X_DIRECTION);
            const head = plane(vector(point[0], point[1], block.thickness / 2 - 0.02 * inch), Z_DIRECTION, X_DIRECTION);
            screws = concatenateArrays([screws, [
                            cylinder(context, id + ("shank" ~ i), shank, block.thickness, BUTTON_HEAD.shank),
                            cylinder(context, id + ("head" ~ i), head, BUTTON_HEAD.height + 0.02 * inch, BUTTON_HEAD.diameter)
                        ]]);
        }
        else
        {
            tapped = append(tapped, { "point" : point, "side" : -facing });
        }
    }
    const holeAt = hole => ({ "start" : vector(hole.point[0], hole.point[1], hole.side * block.thickness / 2), "direction" : -hole.side * Z_DIRECTION, "length" : block.plateWidth + block.lip });
    const holeTool = function(name is string, hole is map, diameter is ValueWithUnits) returns Query
        {
            const base = plane(vector(hole.point[0], hole.point[1], hole.side * (inside - block.lip - OVERRUN)), hole.side * Z_DIRECTION, X_DIRECTION);
            return cylinder(context, id + name, base, block.plateWidth + block.lip + 2 * OVERRUN, diameter);
        };
    var tools = [];
    for (var i, hole in clearance)
    {
        tools = append(tools, holeTool("clearance" ~ i, hole, BUTTON_HEAD.hole));
    }
    for (var i, hole in tapped)
    {
        tools = append(tools, holeTool("tapped" ~ i, hole, TAPPED_HOLE_10_32.holeDiameter));
    }
    const under = plane(-block.thickness * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    if (block.tubeHole != undefined)
    {
        const points = [vector(middle + block.tubeHole, 0 * meter), vector(middle - block.tubeHole, 0 * meter)];
        tools = append(tools, pointTools(context, id + "tubeHoles", under, 2 * block.thickness, points, BUTTON_HEAD.hole));
    }
    tools = append(tools, prism(context, id + "bore", under, 2 * block.thickness, function(sketch is Sketch)
            {
                skDataArray(sketch, "bore", { "sketchDataArray" : MAX_SPLINE_HOLE });
            }));
    for (var i, tool in tools)
    {
        subtract(context, id + ("cut" ~ i), qUnion(plates), tool);
    }
    opBoolean(context, id + "union", { "tools" : qUnion(concatenateArrays([plates, screws])), "operationType" : BooleanOperationType.UNION });
    const body = qUnion(concatenateArrays([plates, screws]));
    markHolesAt(context, id + "markTapped", body, mapArray(tapped, holeAt), TAPPED_HOLE_10_32);
    // The others are filled by their screws' heads
    if (block.screws == 2)
    {
        markHolesAt(context, id + "markClearance", body, mapArray(filter(clearance, hole => hole.side < 0), holeAt), mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : BUTTON_HEAD.hole }));
    }
    if (block.tubeHole != undefined)
    {
        var tubeHoles = [];
        for (var side in [1, -1])
        {
            for (var end in [1, -1])
            {
                tubeHoles = append(tubeHoles, {
                            "start" : vector(middle + end * block.tubeHole, 0 * meter, side * block.thickness / 2),
                            "direction" : -side * Z_DIRECTION,
                            "length" : block.plateWidth
                        });
            }
        }
        markHolesAt(context, id + "markTube", body, tubeHoles, mergeMaps(CLEARANCE_HOLE_10, { "holeDiameter" : BUTTON_HEAD.hole }));
    }
    return body;
}

/** A bearing block's plate's outline: straight along each side, and filleted out round the screw at each corner. */
function skBearingPlate(sketch is Sketch, block is map, middle is ValueWithUnits)
{
    const radius = block.cornerRadius;
    const fillet = block.filletRadius;
    const x = block.cornerX;
    const y = block.cornerY;
    // Where the fillets into a corner are centered: off the side along Y, and off the one along X
    const sideY = y - sqrt((radius + fillet) ^ 2 - (block.edgeX + fillet - x) ^ 2);
    const sideX = x - sqrt((radius + fillet) ^ 2 - (block.edgeY + fillet - y) ^ 2);
    const corner = vector(x, y);
    const fromSide = vector(block.edgeX + fillet, sideY);
    const fromTop = vector(sideX, block.edgeY + fillet);
    const touches = center => corner + radius * normalize(center - corner);
    const middleOf = function(center is Vector, from is Vector, to is Vector) returns Vector
        {
            return center + fillet * normalize(normalize(from - center) + normalize(to - center));
        };
    const quarter = [
            [vector(block.edgeX, sideY), middleOf(fromSide, vector(block.edgeX, sideY), touches(fromSide)), touches(fromSide)],
            [touches(fromSide), corner + radius * normalize(vector(1, 1)), touches(fromTop)],
            [touches(fromTop), middleOf(fromTop, vector(sideX, block.edgeY), touches(fromTop)), vector(sideX, block.edgeY)]
        ];
    for (var i, signs in [[1, 1], [-1, 1], [-1, -1], [1, -1]])
    {
        const place = point => vector(middle + signs[0] * point[0], signs[1] * point[1]);
        for (var j, arc in quarter)
        {
            skArc(sketch, "arc" ~ i ~ "x" ~ j, { "start" : place(arc[0]), "mid" : place(arc[1]), "end" : place(arc[2]) });
        }
    }
    for (var side in [1, -1])
    {
        const across = side * block.edgeX;
        skLineSegment(sketch, "side" ~ side, { "start" : vector(middle + across, -sideY), "end" : vector(middle + across, sideY) });
        skLineSegment(sketch, "edge" ~ side, { "start" : vector(middle - sideX, side * block.edgeY), "end" : vector(middle + sideX, side * block.edgeY) });
    }
}

/**
 * WCP's motion block: a plate up from the tube's face at the origin, and a pad at each corner down past the tube's
 * edges, a 2 in. tube along X or a 1 in. one along Y.
 */
function buildMotionBlock(context is Context, id is Id, block is map) returns Query
{
    const x = block.width / 2;
    const y = block.height / 2;
    const base = plane(-block.padHeight * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
    const thickness = block.padHeight + block.thickness;
    const body = prism(context, id + "plate", base, thickness, function(sketch is Sketch)
        {
            // Its top right quarter's outline, measured off its drawing
            const quarter = [
                    vector(x, 1.18 * inch),
                    vector(0.735 * inch, y),
                    vector(0.546 * inch, y),
                    vector(0.48 * inch, 1.28 * inch),
                    vector(0.415 * inch, 1.28 * inch)
                ];
            const mirrored = function(points is array, xSide is number, ySide is number) returns array
                {
                    return mapArray(points, point => vector(xSide * point[0], ySide * point[1]));
                };
            const top = concatenateArrays([quarter, [vector(0 * meter, y)], mirrored(reverse(quarter), -1, 1)]);
            skPolyline(sketch, "outline", { "points" : concatenateArrays([top, mirrored(reverse(top), 1, -1), [top[0]]]) });
        });

    const beyond = block.height;
    const cuboid = function(name is string, halfX is ValueWithUnits, halfY is ValueWithUnits) returns Query
        {
            const under = plane((-block.padHeight - OVERRUN) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION);
            return prism(context, id + name, under, block.padHeight + OVERRUN, function(sketch is Sketch)
                {
                    const corner = vector(halfX, halfY);
                    skRectangle(sketch, "rectangle", { "firstCorner" : -corner, "secondCorner" : corner });
                });
        };
    subtract(context, id + "cutTube", body, cuboid("alongX", beyond, block.tubeHeight / 2));
    subtract(context, id + "cutNarrowTube", body, cuboid("alongY", block.padGap / 2, beyond));

    const corners = mapArray([[1, 1], [-1, 1], [-1, -1], [1, -1]], corner => vector(corner[0] * 0.6875 * inch, corner[1] * 1.1875 * inch));
    const cornerHoles = pointTools(context, id + "cornerHoles", base, thickness, corners, WCP_CLEARANCE_HOLE.holeDiameter);
    // The notch in the middle of each side
    const notches = pointTools(context, id + "notches", base, thickness, [vector(x, 0 * meter), vector(-x, 0 * meter)], 0.2 * inch);
    subtract(context, id + "cut", body, qUnion([
                    boreTool(context, id + "bore", HXL_BORE, XY_PLANE),
                    cylinder(context, id + "recess", plane(-OVERRUN * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), OVERRUN + block.recessDepth, block.recessDiameter),
                    holeTools(context, id + "holes", XY_PLANE, block.thickness, block.holes),
                    slotTools(context, id + "slots", WCP_CLEARANCE_HOLE.holeDiameter, 2 * block.width, -block.padHeight, thickness),
                    cornerHoles,
                    notches
                ]));
    markHoles(context, id + "mark", body, XY_PLANE, block.thickness, block.holes);
    markHolesAt(context, id + "markCorners", body, holesAt(base, thickness, corners), WCP_CLEARANCE_HOLE);
    return body;
}

/**
 * WCP's box tube mount: a plug down in the end of a tube along Z, wide along X, and above the tube's end at the origin a
 * head holding a shaft along Y.
 */
function buildTubeMount(context is Context, id is Id, mount is map) returns Query
{
    // Its x axis is X, and its y axis Z
    const front = plane(vector(0 * meter, mount.thickness / 2, mount.boreHeight), -Y_DIRECTION, X_DIRECTION);
    const radius = mount.width / 2;
    const body = prism(context, id + "head", front, mount.thickness, function(sketch is Sketch)
        {
            const right = vector(radius, 0 * meter);
            const down = vector(0 * meter, -mount.boreHeight);
            skPolyline(sketch, "sides", { "points" : [right, right + down, down - right, -right] });
            skArc(sketch, "top", { "start" : right, "mid" : vector(0 * meter, radius), "end" : -right });
        });
    const plug = prism(context, id + "plug", plane(-mount.plugLength * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), mount.plugLength + OVERRUN, function(sketch is Sketch)
        {
            skRoundedRectangle(sketch, mount.plugWidth, mount.plugThickness, PLUG_CORNER_RADIUS);
        });
    opBoolean(context, id + "union", { "tools" : qUnion([body, plug]), "operationType" : BooleanOperationType.UNION });

    // Across the plug's wide faces, and in through its narrow ones to its hollow
    const wide = plane(vector(0 * meter, -mount.plugThickness / 2, 0 * meter), Y_DIRECTION, X_DIRECTION);
    // Its y axis is -Z
    const wideHoles = mapArray([[-0.5, 0.5], [0, 0.5], [0.5, 0.5], [-0.5, 1], [0, 1], [0.5, 1]], hole => vector(hole[0], hole[1]) * inch);
    var tools = [
        boreTool(context, id + "bore", HXL_BORE, front),
        holeTools(context, id + "holes", front, mount.thickness, mount.holes),
        pointTools(context, id + "wideHoles", wide, mount.plugThickness, wideHoles, TAPPED_HOLE_10_32.holeDiameter),
        prism(context, id + "hollow", plane((-mount.plugLength - OVERRUN) * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), mount.plugLength + OVERRUN, function(sketch is Sketch)
            {
                skRoundedRectangle(sketch, mount.hollowWidth, mount.hollowThickness, PLUG_CORNER_RADIUS);
            })
    ];
    const narrowDepth = (mount.plugWidth - mount.hollowWidth) / 2;
    var narrow = [];
    for (var side in [1, -1])
    {
        const base = plane(side * mount.plugWidth / 2 * X_DIRECTION, -side * X_DIRECTION, Y_DIRECTION);
        const points = mapArray([0.5, 1], depth => worldToPlane(base, vector(side * mount.plugWidth / 2, 0 * meter, -depth * inch)));
        tools = append(tools, pointTools(context, id + ("narrowHoles" ~ side), base, narrowDepth + OVERRUN, points, TAPPED_HOLE_10_32.holeDiameter));
        narrow = concatenateArrays([narrow, holesAt(base, narrowDepth, points)]);
    }
    subtract(context, id + "cut", body, qUnion(tools));
    markHoles(context, id + "mark", body, front, mount.thickness, mount.holes);
    // One in each wall
    const wideDepth = (mount.plugThickness - mount.hollowThickness) / 2;
    const near = holesAt(wide, wideDepth, wideHoles);
    const far = mapArray(near, hole => mergeMaps(hole, { "start" : hole.start + mount.plugThickness * Y_DIRECTION, "direction" : -Y_DIRECTION }));
    markHolesAt(context, id + "markWide", body, concatenateArrays([near, far]), TAPPED_HOLE_10_32);
    markHolesAt(context, id + "markNarrow", body, narrow, TAPPED_HOLE_10_32);
    return body;
}

const PLUG_CORNER_RADIUS = 0.1 * inch;

/** A spacer's bore: a spline or HXL bore as core/bore.fs has it, or a hex or round one its table's `bore` across. */
function spacerBore(bore is SpacerBore, spacer is map) returns Bore
{
    if (bore == SpacerBore.HXL)
    {
        return HXL_BORE;
    }
    const own = switch (bore) {
                SpacerBore.SPLINE_XS : {
                    "shape" : BoreShape.SPLINE,
                    "across" : splineDiameter(SplineType.SPLINE_XS),
                    "splineType" : SplineType.SPLINE_XS,
                    "clearance" : SPLINE_XS_BORE_CLEARANCES[Fit.CLOSE],
                    "fit" : Fit.CLOSE
                },
                SpacerBore.MAX_SPLINE : {
                    "shape" : BoreShape.SPLINE,
                    "across" : splineDiameter(SplineType.MAX_SPLINE),
                    "splineType" : SplineType.MAX_SPLINE,
                    "clearance" : MAX_SPLINE_CLEARANCE
                },
                SpacerBore.ROUND_8MM : { "shape" : BoreShape.ROUND, "across" : spacer.bore, "clearance" : 0 * meter }
            } ?? { "shape" : BoreShape.HEX, "across" : spacer.bore, "clearance" : 0 * meter };
    return mergeMaps(own, { "parameters" : ["bore"], "chamferParameters" : [] }) as Bore;
}

/** An adapter's bore, a hex's flats lined up with its outside's. */
function adapterBore(bore is AdapterBore, adapter is map) returns Bore
{
    if (bore == AdapterBore.SPLINE_XS)
    {
        return spacerBore(SpacerBore.SPLINE_XS, adapter);
    }
    const isHex = bore == AdapterBore.HEX_3_8 || bore == AdapterBore.HEX_7MM;
    const outline = switch (bore) {
                AdapterBore.KEY_8MM : keyedOutline({ "diameter" : adapter.bore, "keyWidth" : adapter.keyWidth, "keyHeight" : adapter.keyHeight }),
                AdapterBore.FALCON : falconOutline()
            };
    return {
                "shape" : isHex ? BoreShape.HEX : BoreShape.ROUND,
                "across" : adapter.bore ?? 0 * meter,
                "clearance" : 0 * meter,
                "outline" : outline,
                "parameters" : ["bore"],
                "chamferParameters" : []
            } as Bore;
}

// TODO: assumed: REV's page doesn't give it
const MAX_SPLINE_CLEARANCE = 0.01 * inch;

/** A pocket for a #10 nut in both faces of a spacer over each of its holes, a flat of each toward the spacer's middle. */
function nutPocketTools(context is Context, id is Id, spacer is map) returns Query
{
    var tools = [];
    for (var side in [1, -1])
    {
        const base = plane(side * spacer.nutFloor / 2 * Z_DIRECTION, side * Z_DIRECTION, X_DIRECTION);
        tools = append(tools, prism(context, id + ("side" ~ side), base, spacer.width / 2, function(sketch is Sketch)
                {
                    for (var i, group in spacer.holes)
                    {
                        const points = holePoints(group);
                        for (var j, angle in group.angles)
                        {
                            skHexAt(sketch, "nut" ~ i ~ "x" ~ j, points[j], spacer.nutWidth, (angle + 30) * degree);
                        }
                    }
                }));
    }
    return qUnion(tools);
}

/** A hex `width` across its flats, centered on `center`, with a corner at `angle`. */
function skHexAt(sketch is Sketch, sketchId is string, center is Vector, width is ValueWithUnits, angle is ValueWithUnits)
{
    skRegularPolygon(sketch, sketchId, {
                "center" : center,
                "firstVertex" : center + width / sqrt(3) * vector(cos(angle), sin(angle)),
                "sides" : 6
            });
}

/** Where `holes` (the table's: each a circle, and angles round it) are on a plane, as 2D vectors. */
function holePoints(holes is map) returns array
{
    return mapArray(holes.angles, angle => holes.circle / 2 * vector(cos(angle * degree), sin(angle * degree)));
}

function holeSpec(holes is map) returns map
{
    if (holes.size == "#8")
    {
        return { "holeDiameter" : 0.17 * inch, "size" : "#8" };
    }
    return holes.tapped ? TAPPED_HOLE_10_32 : WCP_CLEARANCE_HOLE;
}

/** `holes`' tools, `length` along `base`'s normal, each group's at its size. */
function holeTools(context is Context, id is Id, base is Plane, length is ValueWithUnits, holes is array) returns Query
{
    var tools = [];
    for (var i, group in holes)
    {
        tools = append(tools, circleTools(context, id + i, base, length, [group], holeSpec(group).holeDiameter));
    }
    return qUnion(tools);
}

/** Cylinders where `holes` are on `base`, all of one `diameter`. */
function circleTools(context is Context, id is Id, base is Plane, length is ValueWithUnits, holes is array, diameter is ValueWithUnits) returns Query
{
    return pointTools(context, id, base, length, concatenateArrays(mapArray(holes, group => holePoints(group))), diameter);
}

/** A cylinder at each of `points` on `base`, `length` along its normal. */
function pointTools(context is Context, id is Id, base is Plane, length is ValueWithUnits, points is array, diameter is ValueWithUnits) returns Query
{
    if (points == [])
    {
        return qNothing();
    }
    return prism(context, id, base, length, function(sketch is Sketch)
        {
            for (var i, point in points)
            {
                skCircle(sketch, "circle" ~ i, { "center" : point, "radius" : diameter / 2 });
            }
        });
}

/**
 * The slots WCP leaves where the MotionX pattern has holes 30 degrees either side of X: `width` wide, open out along X
 * past `reach` across, from `bottom` up by `length`.
 */
function slotTools(context is Context, id is Id, width is ValueWithUnits, reach is ValueWithUnits, bottom is ValueWithUnits, length is ValueWithUnits) returns Query
{
    return prism(context, id, plane(bottom * Z_DIRECTION, Z_DIRECTION, X_DIRECTION), length, function(sketch is Sketch)
        {
            for (var i, angle in [30, 150, 210, 330])
            {
                const center = 1 * inch * vector(cos(angle * degree), sin(angle * degree));
                const side = center[0] > 0 * meter ? 1 : -1;
                const out = vector(side * reach / 2 + side * OVERRUN, center[1]);
                const up = vector(0 * meter, width / 2);
                skPolyline(sketch, "sides" ~ i, { "points" : [center + up, out + up, out - up, center - up] });
                skArc(sketch, "end" ~ i, { "start" : center + up, "mid" : center - vector(side * width / 2, 0 * meter), "end" : center - up });
            }
        });
}

/** Holes at `points` on `base`, as `markHolesAt` takes them. */
function holesAt(base is Plane, length is ValueWithUnits, points is array) returns array
{
    return mapArray(points, function(point)
        {
            return { "start" : planeToWorld(base, point), "direction" : base.normal, "length" : length };
        });
}

/** Marks `holes`, `length` along `base`'s normal, each group at its size. */
function markHoles(context is Context, id is Id, body is Query, base is Plane, length is ValueWithUnits, holes is array)
{
    for (var i, group in holes)
    {
        markHolesAt(context, id + i, body, holesAt(base, length, holePoints(group)), holeSpec(group));
    }
}

/** A `width` by `height` rectangle centered on the sketch's origin, its corners rounded to `radius`. */
function skRoundedRectangle(sketch is Sketch, width is ValueWithUnits, height is ValueWithUnits, radius is ValueWithUnits)
{
    const x = width / 2 - radius;
    const y = height / 2 - radius;
    const centers = [vector(x, y), vector(-x, y), vector(-x, -y), vector(x, -y)];
    const onCorner = function(i is number, angle is ValueWithUnits) returns Vector
        {
            return centers[i % 4] + radius * vector(cos(angle), sin(angle));
        };
    for (var i = 0; i < 4; i += 1)
    {
        const start = i * 90 * degree;
        const end = start + 90 * degree;
        skArc(sketch, "arc" ~ i, { "start" : onCorner(i, start), "mid" : onCorner(i, start + 45 * degree), "end" : onCorner(i, end) });
        skLineSegment(sketch, "line" ~ i, { "start" : onCorner(i, end), "end" : onCorner(i + 1, end) });
    }
}

function cylinder(context is Context, id is Id, base is Plane, length is ValueWithUnits, diameter is ValueWithUnits) returns Query
{
    return pointTools(context, id, base, length, [vector(0, 0) * meter], diameter);
}

/** Extrudes the outline `draw` sketches on `base`, less any loops inside it, along its normal by `length`. */
function prism(context is Context, id is Id, base is Plane, length is ValueWithUnits, draw is function) returns Query
{
    const sketch = newSketchOnPlane(context, id + "sketch", { "sketchPlane" : base });
    draw(sketch);
    skSolve(sketch);
    opExtrude(context, id + "extrude", {
                "entities" : qSketchRegion(id + "sketch", true),
                "direction" : base.normal,
                "endBound" : BoundingType.BLIND,
                "endDepth" : length
            });
    return qCreatedBy(id + "extrude", EntityType.BODY);
}
