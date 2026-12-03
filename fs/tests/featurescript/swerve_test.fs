FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "swerve/swerveParts.fs", version : "");
import(path : "testing.fs", version : "");

// A 1 in pulley and a 2 in one, 3 in apart along X
const CENTERS = [vector(0, 0) * inch, vector(3, 0) * inch];
const RADII = [0.5 * inch, 1 * inch];

export function testBeltLoopIsClosed()
{
    const loop = beltLoop(CENTERS, RADII);
    expectEqual(size(loop), 4);
    for (var k = 0; k < 4; k += 1)
    {
        const entity = loop[k];
        const next = loop[(k + 1) % 4];
        const end = entity[0] == 0 ? [entity[3], entity[4]] : [entity[5], entity[6]];
        expectTolerantEquals(vector(end), vector(next[1], next[2]));
    }
}

export function testBeltTangentsTouchBothPulleys()
{
    const loop = beltLoop(CENTERS, RADII);
    // The first runs from the small pulley to the large one, the second back
    expectTolerantEquals(norm(vector(loop[0][1], loop[0][2])), 12.7);
    expectTolerantEquals(norm(vector(loop[0][3], loop[0][4]) - vector(76.2, 0)), 25.4);
    expectTolerantEquals(norm(vector(loop[2][1], loop[2][2]) - vector(76.2, 0)), 25.4);
    expectTolerantEquals(norm(vector(loop[2][3], loop[2][4])), 12.7);
}

export function testBeltWrapsTheLargerPulleyTheLongWay()
{
    // The larger pulley's arc passes its far side, the smaller's its near side
    const loop = beltLoop(CENTERS, RADII);
    expectTolerantEquals(vector(loop[1][3], loop[1][4]), vector(101.6, 0));
    expectTolerantEquals(vector(loop[3][3], loop[3][4]), vector(-12.7, 0));
}
