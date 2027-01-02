FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "blockMotors/blockMotor.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
import(path : "motors/cim.fs", version : "");
import(path : "motors/falcon500.fs", version : "");
import(path : "motors/krakenShapes.fs", version : "");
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

// Where each Kraken's wires join it, in millimeters, by how it's wired: a crimped wire's end, or the middle of a connector on its board. CAN high's is yellow
const MOTOR_LEADS = {
        LibraryMotor.KRAKEN_X60 : {
            MotorWiring.RING_TERMINALS : ringLeads([12.7, 14.25, -69.4], [18, 6.5, -68.9], X60_RING_ANGLE),
            MotorWiring.POWERPOLE_BOARD : boardLeads([40.35, 0.1, -41.7], [32.2, 12.15, -55])
        },
        LibraryMotor.KRAKEN_X44 : {
            MotorWiring.RING_TERMINALS : ringLeads([10.19, 11.89, -69.71], [16.23, 6.3, -68.59], X44_RING_ANGLE),
            MotorWiring.POWERPOLE_BOARD : boardLeads([31.52, 0.15, -42.41], [18.75, 16.72, -55.71])
        }
    };

const AFTER_PREFIX = { "power" : "Power", "powerPositive" : "PowerPositive", "powerNegative" : "PowerNegative",
        "can" : "Can", "canHigh" : "CanHigh", "canLow" : "CanLow" };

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

/**
 * Marks where wires join a motor on `body`, which it's part of, with the way each wire leaves. A Kraken's are its power and
 * CAN: between the ends of its crimped wires, or over its board's connectors. Other motors have none.
 *
 * @param prefix {string} : Before their names, such as `drive`, where the body has more than one motor.
 */
export function markMotorLeads(context is Context, id is Id, body is Query, motor is map, prefix is string)
{
    const leads = (MOTOR_LEADS[motor.motor] ?? {})[motor.wiring] ?? {};
    for (var name, lead in leads)
    {
        opMateConnector(context, id + (prefix == "" ? name : prefix ~ AFTER_PREFIX[name]), {
                    "coordSystem" : motor.place * coordSystem(vector(lead.at) * millimeter, perpendicularVector(lead.out), lead.out),
                    "owner" : body
                });
    }
}

// From each screw's axis, at its wire's height, to its wire's end
function ringLeads(power is array, can is array, angle is ValueWithUnits) returns map
{
    const end = (screw, length, sign) => {
            const out = vector(cos(angle), sign * sin(angle), 0);
            return { "at" : vector(screw[0], sign * screw[1], screw[2]) + length * out, "out" : out };
        };
    return { "powerPositive" : end(power, POWER_RING_LENGTH, 1), "powerNegative" : end(power, POWER_RING_LENGTH, -1),
            "canHigh" : end(can, CAN_RING_LENGTH, 1), "canLow" : end(can, CAN_RING_LENGTH, -1) };
}

// The wires come out of what plugs into its connectors, beside the motor
function boardLeads(power is array, can is array) returns map
{
    return { "power" : { "at" : power, "out" : Z_DIRECTION }, "can" : { "at" : can, "out" : Z_DIRECTION } };
}

/** A motor's published weight, with its Powerpole board where it has one. */
export function motorMass(motor is LibraryMotor, wiring) returns ValueWithUnits
{
    const listed = BLOCK_MOTORS[BLOCK_MOTOR_TYPES[motor]];
    return listed.mass + (wiring == MotorWiring.POWERPOLE_BOARD ? listed.boardMass ?? (0 * kilogram) : 0 * kilogram);
}
