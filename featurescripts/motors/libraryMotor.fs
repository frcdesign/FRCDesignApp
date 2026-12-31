FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/cim.fs", version : "");
import(path : "motors/falcon500.fs", version : "");
import(path : "motors/krakenX44.fs", version : "");
import(path : "motors/krakenX60.fs", version : "");
// Also exports the enums used as parameter types
export import(path : "motors/libraryMotorTables.gen.fs", version : "");
import(path : "motors/minion.fs", version : "");
import(path : "motors/motors775.fs", version : "");
import(path : "motors/neo.fs", version : "");
import(path : "motors/neo20.fs", version : "");
import(path : "motors/neo550.fs", version : "");
import(path : "motors/neoVortex.fs", version : "");

/**
 * The motors every library part shares: a swerve, a gearbox or a Part Studio of its own takes a `LibraryMotor` and a
 * `MotorWiring`, and builds it here. A motor with no detailed model is its block motor.
 */

const DETAILED_MOTORS = {
        LibraryMotor.KRAKEN_X60 : { "build" : buildKrakenX60, "print" : printKrakenX60 },
        LibraryMotor.KRAKEN_X44 : { "build" : buildKrakenX44, "print" : printKrakenX44 },
        LibraryMotor.NEO_VORTEX : { "build" : buildNeoVortex, "print" : printNeoVortex },
        LibraryMotor.NEO_2_0 : { "build" : buildNeo20, "print" : printNeo20 },
        LibraryMotor.NEO : { "build" : buildNeo, "print" : printNeo },
        LibraryMotor.NEO_550 : { "build" : buildNeo550, "print" : printNeo550 },
        LibraryMotor.FALCON_500_V3 : { "build" : buildFalcon500V3, "print" : printFalcon500V3 },
        LibraryMotor.FALCON_500_V1_V2 : { "build" : buildFalcon500V1V2, "print" : printFalcon500V1V2 },
        LibraryMotor.MINION : { "build" : buildMinion, "print" : printMinion },
        LibraryMotor.THRIFTY_PULSAR : { "build" : buildThriftyPulsar },
        LibraryMotor.RS_775 : { "build" : build775RedLine },
        LibraryMotor.CIM : { "build" : buildCim }
    };

/**
 * Builds a motor as one body, without its properties: its mounting face on the XY plane, its shaft up, and what its wires
 * leave by toward +X, then all moved by its `place`.
 *
 * @param motor {{
 *      @field motor {LibraryMotor} : Not NONE.
 *      @field wiring {MotorWiring} : A Kraken's. Other motors' is ignored.
 *      @field mounted {boolean} : Whether it leaves out what's inside what it's mounted on: its shaft and its holes.
 *      @field place {Transform}
 * }}
 */
export function buildLibraryMotor(context is Context, id is Id, motor is map) returns Query
{
    const detailed = DETAILED_MOTORS[motor.motor];
    var body;
    if (detailed != undefined)
    {
        body = detailed.build(context, id, motor.wiring, motor.mounted);
    }
    else
    {
        body = buildBlockMotor(context, id, {
                    "motor" : BLOCK_MOTOR_TYPES[motor.motor],
                    "powerpoleBoard" : false,
                    "spacer" : false,
                    "pinion" : undefined,
                    "nose" : !motor.mounted,
                    "mountingHoles" : !motor.mounted
                });
        colorFaces(context, body, BLACK);
    }
    opTransform(context, id + "place", { "bodies" : body, "transform" : motor.place });
    return body;
}

/** Prints a motor's logos on `body`, which it's part of: once all that joins it has, as its faces are. */
export function printLibraryMotor(context is Context, id is Id, body is Query, motor is map)
{
    const detailed = DETAILED_MOTORS[motor.motor];
    if (detailed != undefined && detailed.print != undefined)
    {
        detailed.print(context, id, body, motor.wiring, motor.place);
    }
}

/** A motor's published weight, with its Powerpole board where it has one. */
export function motorMass(motor is LibraryMotor, wiring) returns ValueWithUnits
{
    const listed = BLOCK_MOTORS[BLOCK_MOTOR_TYPES[motor]];
    return listed.mass + (wiring == MotorWiring.POWERPOLE_BOARD ? listed.boardMass ?? (0 * kilogram) : 0 * kilogram);
}
