FeatureScript 2960;
import(path : "onshape/std/common.fs", version : "2960.0");
import(path : "core/robotProperties.fs", version : "");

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
    MINI_POWER_MODULE
}

/** What builds each device, and its properties. */
export const ELECTRONIC_DEVICES = {
    ElectronicDevice.SYSTEM_CORE : { "builder" : "buildSystemCore", "name" : "SystemCore", "vendor" : "AndyMark", "partNumber" : "am-6000", "material" : ABS, "color" : BLACK, "mass" : 0.215 * kilogram, "terminals" : [] },
    ElectronicDevice.POWER_DISTRIBUTION_HUB : { "builder" : "buildPowerDistributionHub", "name" : "Power Distribution Hub (PDH)", "vendor" : "REV", "partNumber" : "REV-11-1850", "material" : ABS, "color" : BLACK, "mass" : 0.517 * kilogram, "terminals" : [{ "id" : "batteryPositive", "at" : vector(20, -112, 20) * millimeter, "out" : vector(0, -1, 0) }, { "id" : "batteryNegative", "at" : vector(33, -112, 20) * millimeter, "out" : vector(0, -1, 0) }] },
    ElectronicDevice.BATTERY : { "builder" : "buildBattery", "name" : "Robot Battery", "vendor" : "MK Battery", "partNumber" : "ES17-12", "material" : ABS, "color" : LIGHT_GRAY, "mass" : 5.86 * kilogram, "terminals" : [{ "id" : "positive", "at" : vector(70, -24.6, 163.3) * millimeter, "out" : vector(0, 0, 1) }, { "id" : "negative", "at" : vector(-70, -24.6, 163.3) * millimeter, "out" : vector(0, 0, 1) }] },
    ElectronicDevice.MAIN_BREAKER : { "builder" : "buildMainBreaker", "name" : "120A Main Breaker", "vendor" : "AndyMark", "partNumber" : "am-0282a", "material" : ABS, "color" : BLACK, "mass" : 0.108862 * kilogram, "terminals" : [{ "id" : "stud1", "at" : vector(13.34, 28.32, 21.2) * millimeter, "out" : vector(0, 1, 0) }, { "id" : "stud2", "at" : vector(-13.34, -28.32, 21.2) * millimeter, "out" : vector(0, -1, 0) }] },
    ElectronicDevice.RADIO : { "builder" : "buildRadio", "name" : "Robot Radio (VH-109)", "vendor" : "WCP", "partNumber" : "WCP-1538", "material" : ABS, "color" : BLACK, "mass" : 0.181437 * kilogram, "terminals" : [{ "id" : "power", "at" : vector(59.7, 13.7, 12.1) * millimeter, "out" : vector(1, 0, 0) }] },
    ElectronicDevice.SIGNAL_LIGHT : { "builder" : "buildSignalLight", "name" : "Robot Signal Light (RSL)", "vendor" : "AndyMark", "partNumber" : "am-3583", "material" : POLYCARBONATE, "color" : BLACK, "mass" : 0.0492148 * kilogram, "terminals" : [] },
    ElectronicDevice.SPARK_MAX : { "builder" : "buildSparkMax", "name" : "SPARK MAX Brushless Motor Controller", "vendor" : "REV", "partNumber" : "REV-11-2158", "material" : ABS, "color" : WHITE, "mass" : 0.1133 * kilogram, "terminals" : [{ "id" : "positive", "at" : vector(-40.6, 4.9, 7.6) * millimeter, "out" : vector(-1, 0, 0) }, { "id" : "negative", "at" : vector(-40.6, -4.9, 7.6) * millimeter, "out" : vector(-1, 0, 0) }, { "id" : "motor", "at" : vector(40.6, 0, 7.6) * millimeter, "out" : vector(1, 0, 0) }] },
    ElectronicDevice.MINI_POWER_MODULE : { "builder" : "buildMiniPowerModule", "name" : "Mini Power Module (MPM)", "vendor" : "REV", "partNumber" : "REV-11-1956", "material" : ABS, "color" : BLACK, "mass" : 0.057 * kilogram, "terminals" : [{ "id" : "positive", "at" : vector(-4.1, -43, 13) * millimeter, "out" : vector(0, -1, 0) }, { "id" : "negative", "at" : vector(3.4, -43, 13) * millimeter, "out" : vector(0, -1, 0) }] }
};
