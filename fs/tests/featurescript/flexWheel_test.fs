FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "wheels/flexWheel.fs", version : "");
import(path : "testing.fs", version : "");

// Swyft's 2.5 in wheel's fins, and the windows between its spokes
const FINS = { "count" : 10, "angle" : -7.37 * degree, "floor" : 26.681 * millimeter, "offset" : 10.16 * millimeter, "thickness" : 2.54 * millimeter,
        "fillet" : 1.27 * millimeter };
const SWEPT = { "count" : 10, "angle" : 28.624 * degree, "center" : 19.3, "sides" : [
                { "angle" : -36 * degree, "offset" : 11.43, "fillet" : 1.27 },
                { "arc" : [0, 0, 24.141], "inside" : true, "fillet" : 1.27 },
                { "angle" : 180 * degree, "offset" : -8.89, "fillet" : 1.27 }
            ] };
// REV's 3 in MAXSpline wheel's windows
const CURVED = { "count" : 9, "angle" : -16.989 * degree, "center" : 28.675, "sides" : [
                { "arc" : [11.21, -14.885, 19.34], "inside" : false, "fillet" : 1.524 },
                { "arc" : [0, 0, 33.781], "inside" : true, "fillet" : 0 },
                { "arc" : [18.154, -4.196, 15.229], "inside" : true, "fillet" : 1.524 },
                { "arc" : [0, 0, 24.418], "inside" : false, "fillet" : 1.524 }
            ] };

function start(entity is array) returns Vector
{
    return vector(entity[1], entity[2]);
}

function end(entity is array) returns Vector
{
    const last = size(entity) - 2;
    return vector(entity[last], entity[last + 1]);
}

function expectClosed(section is array)
{
    for (var i, entity in section)
    {
        expectTolerantEquals(end(entity) * millimeter, start(section[(i + 1) % size(section)]) * millimeter);
    }
}

export function testSectionsAreClosedLoops()
{
    expectClosed(flexWindowSection(SWEPT));
    expectClosed(flexWindowSection(CURVED));
    expectClosed(finnedSection(31.75 * millimeter, FINS));
}

export function testUnfilletedCornersHaveNoArc()
{
    // Three sides, each with a fillet; and four, one corner sharp
    expectEqual(size(flexWindowSection(SWEPT)), 6);
    expectEqual(size(flexWindowSection(CURVED)), 7);
}

export function testFinsReachTheRimFromTheDisc()
{
    const section = finnedSection(31.75 * millimeter, FINS);
    expectEqual(size(section), 60);
    // A fin starts on the disc, and its tip's round is centered half its thickness in from the rim
    expectTolerantEquals(norm(start(section[0])), 26.681);
    const tip = (start(section[2]) + end(section[2])) / 2;
    expectTolerantEquals(norm(tip), 31.75 - 1.27);
    expectTolerantEquals(norm(end(section[2]) - start(section[2])), 2.54);
}

export function testProfileStepsOrSlopesFromTheHub()
{
    const wheel = { "diameter" : 50.8 * millimeter, "width" : 12 * millimeter };
    const hub = { "diameter" : 18 * millimeter, "width" : 12.7 * millimeter };
    expectEqual(size(flexProfile(wheel)), 4);
    expectEqual(size(flexProfile(mergeMaps(wheel, { "hub" : mergeMaps(hub, { "drafted" : true }) }))), 6);
    expectEqual(size(flexProfile(mergeMaps(wheel, { "hub" : mergeMaps(hub, { "drafted" : false }) }))), 8);
}
