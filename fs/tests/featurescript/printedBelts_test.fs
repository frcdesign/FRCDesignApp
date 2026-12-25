FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "printedBelts/printedBelt.fs", version : "");
import(path : "released/belt/robotBeltCommon.fs", version : "");
import(path : "testing.fs", version : "");

const ALL_BELT_TYPES = [BeltType._2_MM_GT2, BeltType._3_MM_GT2, BeltType._3_MM_HTD, BeltType._5_MM_HTD, BeltType.RT25];

function center(arc is map) returns Vector
{
    // The perpendicular bisectors of start-mid and mid-end meet at the arc's center
    const a = arc.start;
    const b = arc.mid;
    const c = arc.end;
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    const sa = squaredNorm(a);
    const sb = squaredNorm(b);
    const sc = squaredNorm(c);
    return vector((sa * (b[1] - c[1]) + sb * (c[1] - a[1]) + sc * (a[1] - b[1])) / d,
        (sa * (c[0] - b[0]) + sb * (a[0] - c[0]) + sc * (b[0] - a[0])) / d);
}

export function testEveryProfileIsOneClosedTangentLoop()
{
    for (var beltType in ALL_BELT_TYPES)
    {
        const teeth = 40;
        const arcs = printedBeltProfile(beltType, teeth, 1.6 * millimeter).arcs;
        expectEqual(size(arcs), 4 * teeth);
        for (var i, arc in arcs)
        {
            const next = arcs[(i + 1) % size(arcs)];
            expectEqual(arc.end, next.start);
            // Neighbors meet tangent: their centers are in line with the point they share
            const a = normalize(center(arc) - arc.end);
            const b = normalize(center(next) - arc.end);
            expectTolerantEquals(asin(a[0] * b[1] - a[1] * b[0]), 0 * radian);
        }
    }
}

export function testTeethAreRobotBeltsAtItsPitch()
{
    const teeth = 60;
    const info = getBeltModelInfo(BeltType._5_MM_HTD);
    const pitchRadius = teeth * 5 * millimeter / (2 * PI);
    const profile = printedBeltProfile(BeltType._5_MM_HTD, teeth, 1.6 * millimeter);
    // Each tooth's arc is centered toothOffset inside the pitch circle, toothRadius round, a pitch apart round it
    const first = center(profile.arcs[1]);
    const second = center(profile.arcs[5]);
    expectTolerantEquals(norm(first), pitchRadius - info.toothOffset);
    expectTolerantEquals(norm(profile.arcs[1].mid - first), info.toothRadius);
    expectTolerantEquals(norm(second - first) / (pitchRadius - info.toothOffset), 2 * sin(PI / teeth * radian));
    // Lands are insideThickness inside the pitch circle, and the back the back thickness outside them
    expectTolerantEquals(norm(profile.arcs[3].mid), pitchRadius - info.insideThickness);
    expectTolerantEquals(profile.outerRadius, pitchRadius - info.insideThickness + 1.6 * millimeter);
}

export function testTooFewTeethIsAnError()
{
    expectContains(expectThrows(function() { printedBeltProfile(BeltType._3_MM_GT2, 5, 1.6 * millimeter); }), "Too few teeth");
}

export function testNamesMatchTheRecords()
{
    expectEqual(printedBeltName(BeltType._5_MM_HTD, 9 * millimeter, 60, 2.4 * millimeter),
        "60T 5mm HTD Printed Belt, 9 mm wide, 2.4 mm back (Custom)");
    expectEqual(printedBeltName(BeltType.RT25, 0.5 * inch, 19, 2 * millimeter), "19T RT25 Printed Belt, 12.7 mm wide, 2 mm back (Custom)");
}

export function testAHiddenWidthIsTheOneItsCatalogPrints()
{
    const definition = { "beltType" : PrintedBeltType._3_MM_HTD, "width" : 9 * millimeter };
    expectTolerantEquals(printedBeltWidth(mergeMaps(definition, { "catalog" : PrintedBeltCatalog.FTC })), 15 * millimeter);
    // FRC doesn't print it, so it's any width
    expectTolerantEquals(printedBeltWidth(mergeMaps(definition, { "catalog" : PrintedBeltCatalog.FRC })), 9 * millimeter);
    const htd = { "beltType" : PrintedBeltType._5_MM_HTD, "width" : 15 * millimeter };
    expectTolerantEquals(printedBeltWidth(mergeMaps(htd, { "catalog" : PrintedBeltCatalog.FRC })), 15 * millimeter);
    expectTolerantEquals(printedBeltWidth(mergeMaps(htd, { "catalog" : PrintedBeltCatalog.FTC })), 9 * millimeter);
}
