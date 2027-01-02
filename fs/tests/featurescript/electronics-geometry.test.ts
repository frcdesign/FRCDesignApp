/**
 * The electronics, built offline as `fs render` builds them (on brepkit): each device is one solid, the size of its
 * vendor's STEP file or drawing, with its mounting holes where they are, and its vendor's part number and weight.
 */

import { CONTROL_DEVICES } from "../../../featurescripts/electronics/electronicTables.ts";
import { corners, testDevices, type Measured } from "./electronic-devices.ts";

/** In mm: each device's lowest and highest corners, and its mounting holes' diameter and centers. */
const MEASURED: Record<string, Measured> = {
    // roboRIO-2.0.step
    roboRio: { low: [-73.08, -71.59, 0], high: [73.08, 71.59, 34.71] },
    // CANivore.STEP, with its terminals' levers
    canivore: { low: [-19.69, -28.16, 0], high: [19.69, 27.56, 19.3], diameter: 3.26, holes: [[-11.43, -20.32], [11.43, 20.32]], height: 10 },
    // CTRE's guide gives its size. Its holes are FRCDesignLib's.
    voltageRegulatorModule: { low: [-28.194, -25.781, 0], high: [28.194, 25.781, 19.91], diameter: 3.81, holes: corners(23.876, 21.463), height: 10 },
    // FRCDesignLib's CAD
    powerDistributionPanel: { low: [-118, -53.34, 0], high: [117.4, 53.34, 36.58], diameter: 5.004, holes: corners(111.125, 45.97) },
    andyMarkPowerDistribution: { low: [-128.7, -51.04, 0], high: [110.7, 51.04, 39.88], diameter: 5.14, holes: corners(101.6, 44.45) },
    candle: { low: [-38.1, -12.7, -10.8], high: [38.1, 12.7, 11.7], diameter: 4.88, holes: [[-31.75, 0], [31.75, 0]], height: -5 },
    vortexSoloAdapter: { low: [-30, -25.4, 0], high: [41.56, 25.4, 28.26] },
    // SYSTEMCORE_SIMPLIFIED_STEP.step
    systemCore: { low: [-67.75, -35.75, 0], high: [67.75, 35.75, 28.62], diameter: 4.5, holes: corners(64, 32) },
    // REV-11-1850.STEP. Its levers' edges are drawn straight, so they stop 0.4 mm short of its bowed ones.
    powerDistributionHub: { low: [-55.96, -114.41, 0], high: [55.96, 112.71, 39.75], diameter: 5, holes: corners(50.8, 107.95) },
    // REV-11-1956.STEP, its levers likewise
    miniPowerModule: { low: [-23.81, -43.26, 0], high: [23.81, 42.86, 29.52], diameter: 5, holes: corners(19.05, 38.1) },
    // REV-11-2158.STEP, without its data port's plug
    sparkMax: { low: [-40.62, -17.25, 0], high: [40.62, 17.25, 25] },
    // ES17-12.pdf
    battery: { low: [-90.5, -38, 0], high: [90.5, 38, 167] },
    // Anderson's SB50 datasheet: 1.89 by 1.38 by 0.63 in, with its ribs and its wires' ends
    batteryConnector: { low: [-18.4, -24, 0], high: [18.4, 28, 15.9], diameter: 3.7, holes: [[0, -1.5], [0, 17.6]] },
    // bussmann-series-180.pdf, its trip button above the 1.44 in it gives for its cover
    mainBreaker: { low: [-24.13, -36.71, 0], high: [24.13, 36.71, 41.5], diameter: 6.86, holes: [[-13.34, 28.32], [13.34, -28.32]] },
    // Citrus Circuits' CAD, with its levers
    // SR-CAN-DIRECT-02.step and SR-CAN-INJECT-02.step, turned end for end
    cannectDirect: { low: [-35.25, -16.25, 0], high: [35.25, 16.25, 18.9], diameter: 5.08, holes: corners(25.4, 12.7) },
    cannectInject: { low: [-18.25, -16.25, 0], high: [18.25, 16.25, 18.9], diameter: 5.08, holes: [[0, -12.7], [0, 12.7]] },
    terminalBlock: { low: [-34, -18.55, -1.9], high: [34, 18.55, 18.87], diameter: 3.5, holes: corners(30.5, 14.5), height: 0.8 },
    // VH-109-DR.pdf, with its power connector
    radio: { low: [-57.57, -27, 0], high: [59.67, 27, 30] },
    // werma-206-x00-00.pdf
    signalLight: { low: [-28.5, -28.5, -34], high: [28.5, 28.5, 53] },
    // REV's model of it on a NEO Vortex, its wires cut short
    sparkFlex: { low: [-30, -25.4, 0], high: [41.5, 25.4, 28.2], diameter: 4.039, holes: [[-25.4, 0], [25.4, 0], ...corners(17.96, 17.96)] },
    // FRCDesignLib's CAD and The Thrifty Bot's drawing, its wires cut short
    thriftyNova: { low: [-40.5, -27.28, 0], high: [40.25, 27.28, 21.76], diameter: 4.039, holes: [[-12.6, 1.86], [12.8, 1.86]] },
    // REV-11-1855.STEP
    servoHub: { low: [-23.81, -45.07, 0], high: [23.81, 42.86, 18.22], diameter: 5, holes: corners(19.05, 38.1) },
    // FRCDesignLib's CAD and CTRE's guide, its levers standing out
    candi: { low: [-30.84, -13.38, 0], high: [30.84, 13.38, 18.3], diameter: 3.302, holes: [[-12.7, 0], [12.7, 0]] },
    // WCP-1692.step, with its mounting plate
    talonFxs: {
        low: [-57.15, -18.16, 0],
        high: [57.15, 18.16, 27.15],
        diameter: 5.334,
        holes: [[-50.8, 0], [50.8, 0]]
    },
    // FRCDesignLib's CAD
    pneumaticHub: { low: [-55.56, -23.81, 0], high: [55.56, 23.81, 18.6] },
    orangePi5: { low: [-50, -33.9, -3.2], high: [52.05, 30.9, 17], diameter: 3, holes: corners(47, 27.9), height: 0.6 },
    // Its HDMI port stands out
    orangePi5Case: { low: [-69.65, -35.5, 0], high: [69.65, 34.75, 31.1], diameter: 5.33, holes: corners(63.5, 25.4) },
    zincV: { low: [-36.5, -9, -1.85], high: [33.35, 9, 10.15], diameter: 3.2, holes: [[-19.05, 0], [19.05, 0]], height: 0.8 },
    mitoCandria: {
        low: [-67.6, -29.9, 0],
        high: [65.73, 29.9, 31],
        diameter: 4.039,
        holes: [[-33.98, -8.22], [42.22, -8.22], [-33.98, 17.18], [42.22, 17.18]]
    },
    brainboxesSwitch: { low: [-58.8, -50.5, 0], high: [48.35, 50.5, 26.9], diameter: 4, holes: corners(14.7, 44.5), height: 1 },
    tpLinkSwitch: { low: [-51.75, -34.75, 0], high: [51.75, 34.75, 22] },
    // The Kraken X60's powerpole board in FRCDesignLib, their tongues past where they meet
    powerpolePair: { low: [-7.96, -3.95, -3.9], high: [7.96, 3.95, 20.6] },
    molexSl: { low: [-3.7, -2.65, 0], high: [3.7, 2.65, 11.7] },
    // Ferrules Direct's pages, its barrel 14 mm from its hole
    lbf410: { low: [-6.4, -6.85, 0], high: [18.55, 6.85, 28.9] },
    lbf414: { low: [-8.4, -6.85, 0], high: [18.55, 6.85, 28.9] },
    lb410: { low: [-6.4, -6.85, 0], high: [35.5, 6.85, 9.1] },
    lb414: { low: [-8.4, -6.85, 0], high: [36.7, 6.85, 9.1] }
};

testDevices("electronics", CONTROL_DEVICES, MEASURED);
