FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "testing.fs", version : "");

export function testKrakensBumpIsTangentToItsBody()
{
    const x60 = frontEdges(BLOCK_MOTORS[BlockMotorType.KRAKEN_X60])[0];
    expectEqual(roundedMillimeters(x60[2]), [33.338, 8.024]);
    expectEqual(roundedMillimeters(x60[3]), [22.118, 20.268]);
    // Its side is square to the radius it leaves the body at
    expectTrue(abs(dot(x60[3], x60[2] - x60[3])) < 1e-12 * meter ^ 2, "Side isn't tangent");
    const x44 = frontEdges(BLOCK_MOTORS[BlockMotorType.KRAKEN_X44])[0];
    expectEqual(roundedMillimeters(x44[2]), [25.4, 4.845]);
    expectEqual(roundedMillimeters(x44[3]), [16.22, 14.863]);
}

export function testFlatsAreTheirDistanceFromTheAxis()
{
    for (var type, motor in BLOCK_MOTORS)
    {
        if (motor.flatDistance != undefined)
        {
            const edges = frontEdges(motor);
            expectEqual(size(edges), size(motor.flatAngles));
            for (var edge in edges)
            {
                expectTolerantEquals(norm(edge[0] + edge[1]) / 2, motor.flatDistance);
            }
        }
    }
}

export function testNoseIsTheShaftOrTheSpacerAndItsScrew()
{
    const neo = BLOCK_MOTORS[BlockMotorType.NEO];
    const shaft = noseProfile(neo, false);
    expectTolerantEquals(shaft[size(shaft) - 1], vector(0, 35) * millimeter);
    expectTolerantEquals(shaft[size(shaft) - 2], vector(4, 35) * millimeter);
    const spacer = noseProfile(neo, true);
    expectTolerantEquals(spacer[size(spacer) - 1], vector(0, 37.54) * millimeter);
    expectTolerantEquals(spacer[size(spacer) - 4][0], 0.2495 * inch);
    // A Vortex has no boss, so its shaft starts at its mounting face
    expectTolerantEquals(noseProfile(BLOCK_MOTORS[BlockMotorType.NEO_VORTEX], false)[1], vector(4, 0) * millimeter);
}

// To the reference's measured precision
function roundedMillimeters(point is Vector) returns array
{
    return [roundToPrecision(point[0] / millimeter, 3), roundToPrecision(point[1] / millimeter, 3)];
}
