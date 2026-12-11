FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "wheels/starWheel.fs", version : "");
import(path : "testing.fs", version : "");

// WCP's 6 tooth star (WCP-2204): round tips, a root circle between its fillets
const SIX = { "count" : 6, "rootRadius" : 15.872 * millimeter, "tipRadius" : 38.1 * millimeter, "rootToothWidth" : 10.636 * millimeter,
        "tipToothWidth" : 5.331 * millimeter, "rootFillet" : 3 * millimeter, "tipFillet" : 3 * millimeter, "width" : 12.7 * millimeter,
        "hubRadius" : 33.954 * millimeter, "toothThickness" : 11.645 * millimeter, "tipThickness" : 11.645 * millimeter };

// WCP's 9 tooth star (WCP-1357): a full round between its teeth
const NINE = { "count" : 9, "rootRadius" : 20.537 * millimeter, "tipRadius" : 63.502 * millimeter, "rootToothWidth" : 10.264 * millimeter,
        "tipToothWidth" : 5.694 * millimeter, "rootFillet" : 3 * millimeter, "tipFillet" : 3 * millimeter };

// Each entity's start and end, as vectors in mm
function ends(section is array) returns array
{
    var found = [];
    for (var entity in section)
    {
        const last = size(entity) - 2;
        found = append(found, [vector(entity[1], entity[2]), vector(entity[last], entity[last + 1])]);
    }
    return found;
}

function radii(section is array) returns array
{
    var found = [];
    for (var pair in ends(section))
    {
        found = concatenateArrays([found, [norm(pair[0]), norm(pair[1])]]);
    }
    return found;
}

export function testToothReachesItsTipAndNoFurther()
{
    for (var model in [SIX, NINE])
    {
        const found = radii(toothSection(model));
        expectTolerantEquals(max(found), model.tipRadius / millimeter);
    }
}

export function testToothEndsOnTheGapsAxes()
{
    for (var model in [SIX, NINE])
    {
        // The ends furthest round from the tooth's axis, either side
        var widest = 0 * degree;
        for (var pair in ends(toothSection(model)))
        {
            for (var point in pair)
            {
                widest = max(widest, abs(atan2(point[1] * meter, point[0] * meter)));
            }
        }
        expectTolerantEquals(widest, 180 * degree / model.count);
    }
}

export function testRootCircleIsKeptBetweenFillets()
{
    // Only a root circle's arc ends on it at the gap's axis
    const gap = 180 * degree / SIX.count;
    const onAxis = vector(cos(gap), sin(gap)) * SIX.rootRadius / millimeter;
    var found = false;
    for (var pair in ends(toothSection(SIX)))
    {
        found = found || norm(pair[1] - onAxis) < 1e-9;
    }
    expectTrue(found, "the root circle meets the gap's axis");
}

export function testFlatTeethProfileHasNoStep()
{
    const flat = mergeMaps(SIX, { "hubRadius" : SIX.tipRadius, "toothThickness" : SIX.width, "tipThickness" : SIX.width });
    expectEqual(size(thicknessProfile(flat)), 4);
    expectEqual(size(thicknessProfile(SIX)), 8);
    expectEqual(size(thicknessProfile(mergeMaps(SIX, { "recessRadius" : 18 * millimeter, "recessDepth" : 1.5 * millimeter }))), 12);
}
