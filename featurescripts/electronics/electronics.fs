FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");

import(path : "core/coreUtils.fs", version : "");
import(path : "core/decals.fs", version : "");
import(path : "core/robotFeature.fs", version : "");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");
import(path : "electronics/connectorElectronics.fs", version : "");
import(path : "electronics/ctreElectronics.fs", version : "");
import(path : "electronics/limelightElectronics.fs", version : "");
import(path : "electronics/networkElectronics.fs", version : "");
import(path : "electronics/niElectronics.fs", version : "");
import(path : "electronics/powerElectronics.fs", version : "");
import(path : "electronics/revElectronics.fs", version : "");
import(path : "electronics/sensorElectronics.fs", version : "");
import(path : "electronics/signalElectronics.fs", version : "");
import(path : "electronics/swyftElectronics.fs", version : "");
import(path : "electronics/thriftyElectronics.fs", version : "");
import(path : "elevatorBlocks/blockShapes.fs", version : "");
// Also exports the enum used as a parameter type
export import(path : "electronics/electronicTables.gen.fs", version : "");

/**
 * FRCDesign's library electronics, generated for FRCDesignApp: a Part Studio for each device, which sets this feature's
 * one parameter (see electronicTables.ts).
 *
 * Each device is one part: its housing with its mounting holes, and its connectors, levers and lights where they stand,
 * each in its own color. It sits with its mounting face on the XY plane, centered on the origin and up along +Z, and has
 * a mate connector there, pointing up. Each of its power terminals has one too, pointing the way its wire leaves, and
 * so does a sensor's beam, pointing the way it looks.
 */
annotation { "Feature Type Name" : "Electronic device",
        "Feature Type Description" : "An electronic device." ~ CREDIT }
export const libraryElectronicDevice = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Device", "UIHint" : ["REMEMBER_PREVIOUS_VALUE"] }
        definition.device is ElectronicDevice;
    }
    {
        const device = ELECTRONIC_DEVICES[definition.device];

        BUILDERS[device.builder](context, id + "pieces");
        const body = qCreatedBy(id + "pieces", EntityType.BODY)->qBodyType(BodyType.SOLID);
        opBoolean(context, id + "union", { "tools" : body, "operationType" : BooleanOperationType.UNION });
        if (device.holes != undefined)
        {
            makeMountingHoles(context, id + "holes", body, device);
        }

        opMateConnector(context, id + "mateConnector", {
                    "coordSystem" : coordSystem(WORLD_ORIGIN, X_DIRECTION, Z_DIRECTION),
                    "owner" : body
                });
        for (var terminal in device.terminals)
        {
            const across = perpendicularVector(terminal.out);
            opMateConnector(context, id + terminal.id, { "coordSystem" : coordSystem(terminal.at, across, terminal.out), "owner" : body });
        }
        if (device.beam != undefined)
        {
            const across = perpendicularVector(device.beam.along);
            opMateConnector(context, id + "beam", { "coordSystem" : coordSystem(device.beam.from, across, device.beam.along), "owner" : body });
        }

        cleanup(context, id + "deleteSketches", qCreatedBy(id, EntityType.BODY)->qSketchFilter(SketchObject.YES));
        setDeviceProperties(context, body, device);
        for (var i, decal in device.decals == undefined ? [] : device.decals)
        {
            if (decal.radius == undefined)
            {
                printFlat(context, id + "decal" + i, body, decal.on, decal.image, decal.size, decal.system);
            }
            else
            {
                printRound(context, id + "decal" + i, body, decal.on, decal.image, decal.size, decal.system, decal.radius, false);
            }
        }
    });

const BUILDERS = {
        "buildRoboRio" : buildRoboRio,
        "buildSystemCore" : buildSystemCore,
        "buildVoltageRegulatorModule" : buildVoltageRegulatorModule,
        "buildPowerDistributionPanel" : buildPowerDistributionPanel,
        "buildAndyMarkPowerDistribution" : buildAndyMarkPowerDistribution,
        "buildCandle" : buildCandle,
        "buildLimelight4" : buildLimelight4,
        "buildLimelight3G" : buildLimelight3G,
        "buildLimelight3" : buildLimelight3,
        "buildCanivore" : buildCanivore,
        "buildPowerDistributionHub" : buildPowerDistributionHub,
        "buildMiniPowerModule" : buildMiniPowerModule,
        "buildSparkMax" : buildSparkMax,
        "buildSparkFlex" : buildSparkFlex,
        "buildServoHub" : buildServoHub,
        "buildCandi" : buildCandi,
        "buildThriftyNova" : buildThriftyNova,
        "buildVortexSoloAdapter" : buildVortexSoloAdapter,
        "buildTalonFxs" : buildTalonFxs,
        "buildBattery" : buildBattery,
        "buildBatteryConnector" : buildBatteryConnector,
        "buildMainBreaker" : buildMainBreaker,
        "buildTerminalBlock" : buildTerminalBlock,
        "buildCannectDirect" : buildCannectDirect,
        "buildCannectInject" : buildCannectInject,
        "buildRadio" : buildRadio,
        "buildSignalLight" : buildSignalLight,
        "buildCanRange" : buildCanRange,
        "buildCanCoder" : buildCanCoder,
        "buildLaserCan" : buildLaserCan,
        "buildAndyMarkLidar" : buildAndyMarkLidar,
        "buildFusionTimeOfFlight" : buildFusionTimeOfFlight,
        "buildRevDistanceSensor" : buildRevDistanceSensor,
        "buildColorSensor" : buildColorSensor,
        "buildMagneticLimitSwitch" : buildMagneticLimitSwitch,
        "buildLimitSwitchMagnet" : buildLimitSwitchMagnet,
        "buildRetroreflectiveSensor" : buildRetroreflectiveSensor,
        "buildDiffuseSensor" : buildDiffuseSensor,
        "buildBreakBeamEmitter5" : buildBreakBeamEmitter5,
        "buildBreakBeamReceiver5" : buildBreakBeamReceiver5,
        "buildBreakBeamEmitter3" : buildBreakBeamEmitter3,
        "buildBreakBeamReceiver3" : buildBreakBeamReceiver3,
        "buildThroughBoreEncoder" : buildThroughBoreEncoder,
        "buildWcpThroughBoreEncoder" : buildWcpThroughBoreEncoder,
        "buildPigeon" : buildPigeon,
        "buildLongEncoderMagnet" : buildLongEncoderMagnet,
        "buildFlatEncoderMagnet" : buildFlatEncoderMagnet,
        "buildRingEncoderMagnet" : buildRingEncoderMagnet,
        "buildUsbCamera38" : buildUsbCamera38,
        "buildThriftyCam" : buildThriftyCam,
        "buildPneumaticHub" : buildPneumaticHub,
        "buildOrangePi5" : buildOrangePi5,
        "buildZincV" : buildZincV,
        "buildOrangePiCase" : buildOrangePiCase,
        "buildMitoCandria" : buildMitoCandria,
        "buildBrainboxesSwitch" : buildBrainboxesSwitch,
        "buildTpLinkSwitch" : buildTpLinkSwitch,
        "buildPowerpolePair" : buildPowerpolePair,
        "buildMolexSl" : buildMolexSl,
        "buildLug10" : buildLug10,
        "buildLug14" : buildLug14,
        "buildStraightLug10" : buildStraightLug10,
        "buildStraightLug14" : buildStraightLug14
    };

function makeMountingHoles(context is Context, id is Id, body is Query, device is map)
{
    const holes = device.holes;
    const circles = mapArray(holes.at, center => circle(center, holes.spec.holeDiameter / millimeter));
    buildPiece(context, id + "tools", device.color, [[prism(Z_DIRECTION, holes.from - 1, holes.from + holes.length + 1, circles)]], millimeter);
    opBoolean(context, id + "cut", {
                "tools" : qCreatedBy(id + "tools", EntityType.BODY)->qBodyType(BodyType.SOLID),
                "targets" : body,
                "operationType" : BooleanOperationType.SUBTRACTION
            });
    markHolesAt(context, id, body, mapArray(holes.at, center => {
                        "start" : vector(center[0], center[1], holes.from) * millimeter,
                        "direction" : Z_DIRECTION,
                        // A slot opens toward the middle, so its wall is on its far side
                        "wallDirection" : normalize(vector(center[0], center[1], 0)),
                        "length" : holes.length * millimeter
                    }), holes.spec);
}

function setDeviceProperties(context is Context, body is Query, device is map)
{
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.NAME, "value" : device.name });
    setDescription(context, body, device);
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.VENDOR, "value" : device.vendor });
    if (device.partNumber != undefined)
    {
        setProperty(context, { "entities" : body, "propertyType" : PropertyType.PART_NUMBER, "value" : device.partNumber });
    }
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MATERIAL, "value" : device.material });
    // Its circuit boards and plates aren't modeled, so its volume doesn't give its weight
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.MASS_OVERRIDE, "value" : device.mass });
    setProperty(context, { "entities" : body, "propertyType" : PropertyType.APPEARANCE, "value" : device.color });
}
