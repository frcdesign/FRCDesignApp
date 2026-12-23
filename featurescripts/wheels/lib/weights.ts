/**
 * Each wheel's weight as its vendor publishes it, by part number: its mass override. AndyMark's part numbers are keyed
 * without their colour, as a weight is the same in every durometer.
 */

/** In pounds, from the CAD table on each family's product page (wcproducts.com/products/straight-flex-wheels-solid-core, straight-flex-wheels, star-flex-wheels, shooter-components). */
const WCP_POUNDS: Record<string, number> = {
    "WCP-1287": 0.033,
    "WCP-1288": 0.034,
    "WCP-1289": 0.035,
    "WCP-1290": 0.045,
    "WCP-1291": 0.044,
    "WCP-1292": 0.051,
    "WCP-1293": 0.066,
    "WCP-1294": 0.067,
    "WCP-1295": 0.072,
    "WCP-1296": 0.086,
    "WCP-1297": 0.09,
    "WCP-1298": 0.096,
    "WCP-1299": 0.188,
    "WCP-1300": 0.19,
    "WCP-1301": 0.198,
    "WCP-1302": 0.263,
    "WCP-1303": 0.274,
    "WCP-1304": 0.29,
    "WCP-1073": 0.151,
    "WCP-1074": 0.161,
    "WCP-1075": 0.168,
    "WCP-1281": 0.03,
    "WCP-1282": 0.031,
    "WCP-1283": 0.032,
    "WCP-1284": 0.039,
    "WCP-1285": 0.04,
    "WCP-1286": 0.041,
    "WCP-1358": 0.195,
    "WCP-1359": 0.196,
    "WCP-1360": 0.204,
    "WCP-1361": 0.292,
    "WCP-1362": 0.313,
    "WCP-1363": 0.335,
    "WCP-2204": 0.055,
    "WCP-2205": 0.055,
    "WCP-2206": 0.058,
    "WCP-2088": 0.123,
    "WCP-2089": 0.135,
    "WCP-2090": 0.135,
    "WCP-1811": 0.048,
    "WCP-1812": 0.045,
    "WCP-1813": 0.052,
    "WCP-1356": 0.125,
    "WCP-0406": 0.126,
    "WCP-1357": 0.133,
    "WCP-2818": 0.998
};

/**
 * In pounds, from each family's Specifications (andymark.com/products/compliant-wheels, stealth-and-sushi-wheels,
 * smoothgrip-wheels, flywheels-for-stealth-wheel, sds-4-in-brass-flywheel, and the omni and mecanum wheels pages).
 * Stealth and Sushi Wheels list a weight for
 * each diameter, in the diameters' order.
 */
const ANDYMARK_POUNDS: Record<string, number> = {
    // Compliant wheels: 2 in, 2.25 in, 3 in
    "am-3462": 0.035,
    "am-3571": 0.035,
    "am-3572": 0.035,
    "am-3949": 0.08,
    "am-3950": 0.08,
    "am-3945": 0.12,
    "am-3946": 0.12,
    "am-4537": 0.12,
    // Sushi rollers, then 2, 3 and 4 in Stealth wheels
    "am-4541": 0.03,
    "am-4590": 0.03,
    "am-4592": 0.03,
    "am-3155": 0.1,
    "am-3436": 0.1,
    "am-3664": 0.1,
    "am-3156": 0.1,
    "am-4716": 0.17,
    "am-4718": 0.17,
    "am-4719": 0.17,
    "am-4717": 0.17,
    "am-2647": 0.3,
    "am-3435": 0.3,
    "am-3665": 0.3,
    "am-2648": 0.3,
    "am-0144a": 0.58,
    "am-5437": 0.38,
    "am-4685": 0.8,
    "am-5564": 1.54,
    // 2 in dualie omni wheels, 3 in omni wheels, then DuraOmni wheels: 4 and 6 in
    "am-3951": 0.076,
    "am-3952": 0.076,
    "am-3902": 0.076,
    "am-4044": 0.076,
    "am-4967": 0.27,
    "am-4967a": 0.27,
    "am-3047": 0.59,
    "am-3154": 0.99,
    // Mecanum wheels: 4 in HD, 6 in SR, 8 in MK, then 2.25 in HD vectored intake wheels
    "am-3918L": 0.9,
    "am-3918R": 0.9,
    "am-4763L": 0.9,
    "am-4763R": 0.9,
    "am-3479L": 2.2,
    "am-3479R": 2.2,
    "am-3340L": 4.58,
    "am-3340R": 4.58,
    "am-4418L": 0.22,
    "am-4418R": 0.22
};

/** In pounds, from each product's description on thethriftybot.com: a wheel's, where it's sold in packs. */
const THRIFTY_POUNDS: Record<string, number> = {
    "TTB-0032": 0.038,
    "TTB-0372": 0.038,
    "TTB-0066": 0.106,
    "TTB-0376": 0.106,
    "TTB-0057": 0.21,
    "TTB-0332": 0.11,
    "TTB-0369": 0.11,
    "TTB-0334": 0.13,
    "TTB-0367": 0.13,
    "TTB-0010": 0.07
};

/** In grams: REV's from revrobotics.com/ion-compliant-wheels, ion-flap-wheels, ion-grip-wheels and ion-omni-wheels, a wheel's; SWYFT's from its intake wheels' weight table and steel flywheels' page. */
const GRAMS: Record<string, number> = {
    "REV-21-2029-PK4": 18,
    "REV-21-2030-PK4": 18,
    "REV-21-2031-PK4": 18,
    "REV-21-6555": 13,
    "REV-21-2452": 84,
    "REV-21-2456": 84,
    "REV-21-2453": 128,
    "REV-21-2457": 128,
    "REV-21-2704-PK4": 9.07,
    "REV-21-2705-PK4": 9.07,
    "REV-21-2706-PK4": 9.07,
    "REV-21-6567": 126,
    "REV-21-6568": 126,
    "REV-21-6559": 126,
    "REV-21-2044-PK4": 23.8,
    "REV-21-2043-PK4": 23.8,
    "REV-21-2026-PK4": 23.8,
    "REV-21-2472": 39,
    "REV-21-2473": 157,
    "REV-21-2474": 267,
    "REV-21-2475": 384,
    "REV-21-2476": 490,
    "SR-INTAKEWHEEL-1.5in-0.5inHEX-02": 11,
    "SR-INTAKEWHEEL-2.5in-0.5inHEX-02": 18,
    "SR-INTAKEWHEEL-3.5in-0.5inHEX-02": 35,
    "SR-INTAKEWHEEL-4.5in-0.5inHEX-02": 53,
    "SR-FLYWHEEL-72mm": 186,
    "SR-FLYWHEEL-96mm": 339,
    "SR-FLYWHEEL-4in": 256
};

const POUND = 0.45359237;

/** AndyMark's part number less its colour, as its specifications give it. */
const family = (partNumber: string): string => partNumber.replace(/_[a-z]+$/, "");

/** A wheel's published weight in kilograms, or undefined where its vendor publishes none. */
export function publishedKilograms(partNumber: string): number | undefined {
    const pounds = WCP_POUNDS[partNumber] ?? ANDYMARK_POUNDS[family(partNumber)] ?? THRIFTY_POUNDS[partNumber];
    if (pounds !== undefined) return pounds * POUND;
    const grams = GRAMS[partNumber];
    return grams === undefined ? undefined : grams / 1000;
}

/** A wheel's published weight, as FeatureScript, or undefined where its vendor publishes none. */
export function publishedMass(partNumber: string): string | undefined {
    const pounds = WCP_POUNDS[partNumber] ?? ANDYMARK_POUNDS[family(partNumber)] ?? THRIFTY_POUNDS[partNumber];
    if (pounds !== undefined) return `${pounds} * pound`;
    const grams = GRAMS[partNumber];
    return grams === undefined ? undefined : `${grams} * gram`;
}
