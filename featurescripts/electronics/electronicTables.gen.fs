FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");
import(path : "core/tappedHole.fs", version : "");

/* Generated from electronicTables.ts by `fs gen` -- DO NOT EDIT */

export enum ElectronicDevice
{
    annotation { "Name" : "SystemCore" }
    SYSTEM_CORE,
    annotation { "Name" : "Power Distribution Hub (PDH)" }
    POWER_DISTRIBUTION_HUB,
    annotation { "Name" : "Robot Battery" }
    BATTERY,
    annotation { "Name" : "120A Main Breaker" }
    MAIN_BREAKER,
    annotation { "Name" : "Robot Radio (VH-109)" }
    RADIO,
    annotation { "Name" : "Robot Signal Light (RSL)" }
    SIGNAL_LIGHT,
    annotation { "Name" : "SPARK MAX Brushless Motor Controller" }
    SPARK_MAX,
    annotation { "Name" : "Mini Power Module (MPM)" }
    MINI_POWER_MODULE,
    annotation { "Name" : "CANrange Distance Sensor" }
    CANRANGE,
    annotation { "Name" : "LaserCAN Distance Sensor" }
    LASERCAN,
    annotation { "Name" : "CAN Lidar Distance Sensor" }
    ANDYMARK_LIDAR,
    annotation { "Name" : "Time-of-Flight Distance Sensor (SEN-36005)" }
    TIME_OF_FLIGHT,
    annotation { "Name" : "2m Distance Sensor" }
    REV_DISTANCE_SENSOR,
    annotation { "Name" : "Color Sensor V3" }
    COLOR_SENSOR,
    annotation { "Name" : "Banner Retroreflective Sensor (DQ12AB6LV)" }
    RETROREFLECTIVE_SENSOR,
    annotation { "Name" : "Banner Diffuse Sensor (Q20ND)" }
    DIFFUSE_SENSOR,
    annotation { "Name" : "Through Bore Encoder" }
    THROUGH_BORE_ENCODER,
    annotation { "Name" : "5mm IR Break Beam Emitter" }
    BREAK_BEAM_EMITTER_5,
    annotation { "Name" : "5mm IR Break Beam Receiver" }
    BREAK_BEAM_RECEIVER_5,
    annotation { "Name" : "3mm IR Break Beam Emitter" }
    BREAK_BEAM_EMITTER_3,
    annotation { "Name" : "3mm IR Break Beam Receiver" }
    BREAK_BEAM_RECEIVER_3,
    annotation { "Name" : "Pigeon 2.0 IMU" }
    PIGEON
}

const CIRCUIT_BOARD = material("FR-4", 1.85 * gram / centimeter ^ 3);

/** What builds each device, and its properties. */
export const ELECTRONIC_DEVICES = {
    ElectronicDevice.SYSTEM_CORE : { "builder" : "buildSystemCore", "name" : "SystemCore", "vendor" : "AndyMark", "partNumber" : "am-6000", "url" : "https://andymark.com/products/limelight-systemcore", "material" : ABS, "color" : BLACK, "mass" : 0.215 * kilogram, "terminals" : [] },
    ElectronicDevice.POWER_DISTRIBUTION_HUB : { "builder" : "buildPowerDistributionHub", "name" : "Power Distribution Hub (PDH)", "vendor" : "REV", "partNumber" : "REV-11-1850", "url" : "https://www.revrobotics.com/rev-11-1850/", "material" : ABS, "color" : BLACK, "mass" : 0.517 * kilogram, "terminals" : [{ "id" : "batteryPositive", "at" : vector(20, -112, 20) * millimeter, "out" : vector(0, -1, 0) }, { "id" : "batteryNegative", "at" : vector(33, -112, 20) * millimeter, "out" : vector(0, -1, 0) }] },
    ElectronicDevice.BATTERY : { "builder" : "buildBattery", "name" : "Robot Battery", "vendor" : "MK Battery", "partNumber" : "ES17-12", "url" : "https://andymark.com/products/mk-es17-12-12v-sla-battery-set-of-2", "material" : ABS, "color" : LIGHT_GRAY, "mass" : 5.86 * kilogram, "terminals" : [{ "id" : "positive", "at" : vector(70, -24.6, 163.3) * millimeter, "out" : vector(0, 0, 1) }, { "id" : "negative", "at" : vector(-70, -24.6, 163.3) * millimeter, "out" : vector(0, 0, 1) }] },
    ElectronicDevice.MAIN_BREAKER : { "builder" : "buildMainBreaker", "name" : "120A Main Breaker", "vendor" : "AndyMark", "partNumber" : "am-0282a", "url" : "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann", "material" : ABS, "color" : BLACK, "mass" : 0.108862 * kilogram, "terminals" : [{ "id" : "stud1", "at" : vector(13.34, 28.32, 21.2) * millimeter, "out" : vector(0, 1, 0) }, { "id" : "stud2", "at" : vector(-13.34, -28.32, 21.2) * millimeter, "out" : vector(0, -1, 0) }] },
    ElectronicDevice.RADIO : { "builder" : "buildRadio", "name" : "Robot Radio (VH-109)", "vendor" : "WCP", "partNumber" : "WCP-1538", "url" : "https://wcproducts.com/products/frc-radio", "material" : ABS, "color" : BLACK, "mass" : 0.181437 * kilogram, "terminals" : [{ "id" : "power", "at" : vector(59.7, 13.7, 12.1) * millimeter, "out" : vector(1, 0, 0) }] },
    ElectronicDevice.SIGNAL_LIGHT : { "builder" : "buildSignalLight", "name" : "Robot Signal Light (RSL)", "vendor" : "AndyMark", "partNumber" : "am-3583", "url" : "https://andymark.com/products/robot-signal-light", "material" : POLYCARBONATE, "color" : BLACK, "mass" : 0.0492148 * kilogram, "terminals" : [] },
    ElectronicDevice.SPARK_MAX : { "builder" : "buildSparkMax", "name" : "SPARK MAX Brushless Motor Controller", "vendor" : "REV", "partNumber" : "REV-11-2158", "url" : "https://www.revrobotics.com/rev-11-2158/", "material" : ABS, "color" : WHITE, "mass" : 0.1133 * kilogram, "terminals" : [{ "id" : "positive", "at" : vector(-40.6, 4.9, 7.6) * millimeter, "out" : vector(-1, 0, 0) }, { "id" : "negative", "at" : vector(-40.6, -4.9, 7.6) * millimeter, "out" : vector(-1, 0, 0) }, { "id" : "motor", "at" : vector(40.6, 0, 7.6) * millimeter, "out" : vector(1, 0, 0) }] },
    ElectronicDevice.MINI_POWER_MODULE : { "builder" : "buildMiniPowerModule", "name" : "Mini Power Module (MPM)", "vendor" : "REV", "partNumber" : "REV-11-1956", "url" : "https://www.revrobotics.com/rev-11-1956/", "material" : ABS, "color" : BLACK, "mass" : 0.057 * kilogram, "terminals" : [{ "id" : "positive", "at" : vector(-4.1, -43, 13) * millimeter, "out" : vector(0, -1, 0) }, { "id" : "negative", "at" : vector(3.4, -43, 13) * millimeter, "out" : vector(0, -1, 0) }] },
    ElectronicDevice.CANRANGE : { "builder" : "buildCanRange", "name" : "CANrange Distance Sensor", "vendor" : "WCP", "partNumber" : "WCP-1699", "url" : "https://wcproducts.com/products/wcp-1699", "material" : ABS, "color" : BLACK, "mass" : 0.01701 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(0, -19.558, 6.5) * millimeter, "out" : vector(0, -1, 0) }], "holes" : { "spec" : { "holeDiameter" : 3.302 * millimeter, "size" : "#4" }, "at" : [[-12.7, 0], [12.7, 0]], "from" : 3.302, "length" : 11.938 }, "beam" : { "from" : vector(0, 0, 18.034) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.LASERCAN : { "builder" : "buildLaserCan", "name" : "LaserCAN Distance Sensor", "vendor" : "Grapple Robotics", "partNumber" : "lasercan", "url" : "https://grapplerobotics.au/product/lasercan/", "material" : CIRCUIT_BOARD, "color" : BLACK, "mass" : 0.0019 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-12.5, -3.3, 1.6) * millimeter, "out" : vector(-1, 0, 0) }, { "id" : "wiresOn", "at" : vector(12.5, 3.3, 1.6) * millimeter, "out" : vector(1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 3.2 * millimeter, "size" : "M3" }, "at" : [[-9, 9], [9, -9]], "from" : 0, "length" : 1.6 }, "beam" : { "from" : vector(0, 0, 3.2) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.ANDYMARK_LIDAR : { "builder" : "buildAndyMarkLidar", "name" : "CAN Lidar Distance Sensor", "vendor" : "AndyMark", "partNumber" : "am-5684", "url" : "https://andymark.com/products/lidar-distance-sensor-andymark-standard-sensors", "material" : ABS, "color" : BLACK, "mass" : 0.0097 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-15.621, 0, 7.75) * millimeter, "out" : vector(-1, 0, 0) }], "holes" : { "spec" : CLEARANCE_HOLE_10, "at" : [[-19.05, 0], [19.05, 0]], "from" : 0, "length" : 2.032 }, "beam" : { "from" : vector(2.3, 0, 12.954) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.TIME_OF_FLIGHT : { "builder" : "buildFusionTimeOfFlight", "name" : "Time-of-Flight Distance Sensor (SEN-36005)", "vendor" : "Playing With Fusion", "partNumber" : "SEN-36005", "url" : "https://www.playingwithfusion.com/productview.php?pdid=96", "material" : ABS, "color" : BLACK, "mass" : 0.0086 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(0, -8.945, 3) * millimeter, "out" : vector(0, -1, 0) }], "holes" : { "spec" : { "holeDiameter" : 3.3 * millimeter }, "at" : [[-24.595, 0], [24.595, 0]], "from" : 0, "length" : 6.35 }, "beam" : { "from" : vector(0, 0, 9.91) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.REV_DISTANCE_SENSOR : { "builder" : "buildRevDistanceSensor", "name" : "2m Distance Sensor", "vendor" : "REV", "partNumber" : "REV-31-1505", "url" : "https://www.revrobotics.com/rev-31-1505/", "material" : ABS, "color" : BLACK, "mass" : 0.0068 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(11.05, 0, 9.5) * millimeter, "out" : vector(1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 3.6 * millimeter, "size" : "M3" }, "at" : [[-16, 0], [16, 0]], "from" : 0, "length" : 3 }, "beam" : { "from" : vector(2, 0, 16.5) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.COLOR_SENSOR : { "builder" : "buildColorSensor", "name" : "Color Sensor V3", "vendor" : "REV", "partNumber" : "REV-31-1557", "url" : "https://www.revrobotics.com/rev-31-1557/", "material" : ABS, "color" : BLACK, "mass" : 0.007 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(11.05, 0, 9.5) * millimeter, "out" : vector(1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 3.6 * millimeter, "size" : "M3" }, "at" : [[-16, 0], [16, 0]], "from" : 0, "length" : 3 }, "beam" : { "from" : vector(-2.45, -1.1, 16.8) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.RETROREFLECTIVE_SENSOR : { "builder" : "buildRetroreflectiveSensor", "name" : "Banner Retroreflective Sensor (DQ12AB6LV)", "vendor" : "WCP", "partNumber" : "WCP-2565", "url" : "https://wcproducts.com/products/wcp-2565", "material" : NYLON, "color" : BLACK, "mass" : 0.0026 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-1.87, -14.5, 4) * millimeter, "out" : vector(0, -1, 0) }], "holes" : { "spec" : { "holeDiameter" : 3 * millimeter, "size" : "M3" }, "at" : [[2.8, -7.6], [2.8, 7.4]], "from" : 0, "length" : 8 }, "beam" : { "from" : vector(6.2, -2.5, 4) * millimeter, "along" : vector(1, 0, 0) } },
    ElectronicDevice.DIFFUSE_SENSOR : { "builder" : "buildDiffuseSensor", "name" : "Banner Diffuse Sensor (Q20ND)", "vendor" : "WCP", "partNumber" : "WCP-2566", "url" : "https://wcproducts.com/products/wcp-2566", "material" : ABS, "color" : BLACK, "mass" : 0.0089 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-7.25, -13.25, 6) * millimeter, "out" : vector(-0.7071067811865476, -0.7071067811865476, 0) }], "holes" : { "spec" : TAPPED_HOLE_M3, "at" : [[6.7, -12.7], [6.7, 12.7]], "from" : 0, "length" : 12 }, "beam" : { "from" : vector(10, 0.55, 6) * millimeter, "along" : vector(1, 0, 0) } },
    ElectronicDevice.THROUGH_BORE_ENCODER : { "builder" : "buildThroughBoreEncoder", "name" : "Through Bore Encoder", "vendor" : "REV", "partNumber" : "REV-11-1271", "url" : "https://www.revrobotics.com/rev-11-1271/", "material" : ABS, "color" : BLACK, "mass" : 0.023 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(0, -36.1, 8.5) * millimeter, "out" : vector(0, -1, 0) }], "holes" : { "spec" : { "holeDiameter" : 5 * millimeter, "size" : "#10" }, "at" : [[19.73, 16], [-19.73, -16]], "from" : 0, "length" : 5 } },
    ElectronicDevice.BREAK_BEAM_EMITTER_5 : { "builder" : "buildBreakBeamEmitter5", "name" : "5mm IR Break Beam Emitter", "vendor" : "Adafruit", "partNumber" : "2168", "url" : "https://www.adafruit.com/product/2168", "material" : ABS, "color" : BLACK, "mass" : 0.003 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-10, 0, 3) * millimeter, "out" : vector(-1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 2.4 * millimeter }, "at" : [[-5, 0]], "from" : 0, "length" : 8 }, "beam" : { "from" : vector(5, 0, 12.5) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.BREAK_BEAM_RECEIVER_5 : { "builder" : "buildBreakBeamReceiver5", "name" : "5mm IR Break Beam Receiver", "vendor" : "Adafruit", "partNumber" : "2168", "url" : "https://www.adafruit.com/product/2168", "material" : ABS, "color" : BLACK, "mass" : 0.003 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-10, 0, 3) * millimeter, "out" : vector(-1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 2.4 * millimeter }, "at" : [[-5, 0]], "from" : 0, "length" : 8 }, "beam" : { "from" : vector(5, 0, 12.5) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.BREAK_BEAM_EMITTER_3 : { "builder" : "buildBreakBeamEmitter3", "name" : "3mm IR Break Beam Emitter", "vendor" : "Adafruit", "partNumber" : "2167", "url" : "https://www.adafruit.com/product/2167", "material" : ABS, "color" : BLACK, "mass" : 0.003 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-10, 0, 3) * millimeter, "out" : vector(-1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 2.4 * millimeter }, "at" : [[-5, 0]], "from" : 0, "length" : 8 }, "beam" : { "from" : vector(5, 0, 11.5) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.BREAK_BEAM_RECEIVER_3 : { "builder" : "buildBreakBeamReceiver3", "name" : "3mm IR Break Beam Receiver", "vendor" : "Adafruit", "partNumber" : "2167", "url" : "https://www.adafruit.com/product/2167", "material" : ABS, "color" : BLACK, "mass" : 0.003 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(-10, 0, 3) * millimeter, "out" : vector(-1, 0, 0) }], "holes" : { "spec" : { "holeDiameter" : 2.4 * millimeter }, "at" : [[-5, 0]], "from" : 0, "length" : 8 }, "beam" : { "from" : vector(5, 0, 11.5) * millimeter, "along" : vector(0, 0, 1) } },
    ElectronicDevice.PIGEON : { "builder" : "buildPigeon", "name" : "Pigeon 2.0 IMU", "vendor" : "WCP", "partNumber" : "WCP-1521", "url" : "https://wcproducts.com/products/wcp-1521", "material" : POLYCARBONATE, "color" : BLACK, "mass" : 0.03039 * kilogram, "terminals" : [{ "id" : "wires", "at" : vector(0, 24.6, 4.5) * millimeter, "out" : vector(0, 1, 0) }], "holes" : { "spec" : { "holeDiameter" : 3.264 * millimeter, "size" : "#4" }, "at" : [[-14.478, 14.478], [14.478, -14.478]], "from" : 0, "length" : 9.398 } }
};
