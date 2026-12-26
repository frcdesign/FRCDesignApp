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
    ElectronicDevice.SYSTEM_CORE : { "builder" : "buildSystemCore", "name" : "SystemCore", "vendor" : "AndyMark", "partNumber" : "am-6000", "url" : "https://andymark.com/products/limelight-systemcore", "material" : ABS, "color" : BLACK, "mass" : 0.215 * kilogram },
    ElectronicDevice.POWER_DISTRIBUTION_HUB : { "builder" : "buildPowerDistributionHub", "name" : "Power Distribution Hub (PDH)", "vendor" : "REV", "partNumber" : "REV-11-1850", "url" : "https://www.revrobotics.com/rev-11-1850/", "material" : ABS, "color" : BLACK, "mass" : 0.517 * kilogram },
    ElectronicDevice.BATTERY : { "builder" : "buildBattery", "name" : "Robot Battery", "vendor" : "MK Battery", "partNumber" : "ES17-12", "url" : "https://andymark.com/products/mk-es17-12-12v-sla-battery-set-of-2", "material" : ABS, "color" : LIGHT_GRAY, "mass" : 5.86 * kilogram },
    ElectronicDevice.MAIN_BREAKER : { "builder" : "buildMainBreaker", "name" : "120A Main Breaker", "vendor" : "AndyMark", "partNumber" : "am-0282a", "url" : "https://andymark.com/products/surface-mount-120-amp-breaker-by-eaton-bussmann", "material" : ABS, "color" : BLACK, "mass" : 0.108862 * kilogram },
    ElectronicDevice.RADIO : { "builder" : "buildRadio", "name" : "Robot Radio (VH-109)", "vendor" : "WCP", "partNumber" : "WCP-1538", "url" : "https://wcproducts.com/products/frc-radio", "material" : ABS, "color" : BLACK, "mass" : 0.181437 * kilogram },
    ElectronicDevice.SIGNAL_LIGHT : { "builder" : "buildSignalLight", "name" : "Robot Signal Light (RSL)", "vendor" : "AndyMark", "partNumber" : "am-3583", "url" : "https://andymark.com/products/robot-signal-light", "material" : POLYCARBONATE, "color" : BLACK, "mass" : 0.0492148 * kilogram },
    ElectronicDevice.SPARK_MAX : { "builder" : "buildSparkMax", "name" : "SPARK MAX Brushless Motor Controller", "vendor" : "REV", "partNumber" : "REV-11-2158", "url" : "https://www.revrobotics.com/rev-11-2158/", "material" : ABS, "color" : WHITE, "mass" : 0.1133 * kilogram },
    ElectronicDevice.MINI_POWER_MODULE : { "builder" : "buildMiniPowerModule", "name" : "Mini Power Module (MPM)", "vendor" : "REV", "partNumber" : "REV-11-1956", "url" : "https://www.revrobotics.com/rev-11-1956/", "material" : ABS, "color" : BLACK, "mass" : 0.057 * kilogram }
};
