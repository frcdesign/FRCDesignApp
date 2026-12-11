FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "spacers/spacers.fs", version : "");
import(path : "bearings/bearings.fs", version : "");
import(path : "testing.fs", version : "");

// Every spacer the set makes, through every level
function made(level is map) returns array
{
    var found = [];
    for (var _, entry in level)
    {
        found = append(found, entry.outerDiameter is ValueWithUnits ? [entry] : made(entry));
    }
    return concatenateArrays(found);
}

export function testEverySpacersProfileCloses()
{
    for (var spacer in made(SPACERS))
    {
        const points = spacerProfile(spacer);
        expectEqual(points[0], points[size(points) - 1]);
        expectTolerantEquals(points[2][1], spacer.length);
        expectTrue(boreRadius(spacer.boreShape) < spacer.outerDiameter / 2, spacer.name ~ "'s bore isn't inside it");
    }
}
