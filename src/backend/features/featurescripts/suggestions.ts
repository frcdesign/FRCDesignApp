/**
 * The library parts a released FeatureScript can make, by the feature's type,
 * so a part's insert menu can point at it. A leaf module: the frontend matches
 * parts against it.
 *
 * Parts are named by document and tab, which outlast versions; the name is for
 * reading the list. A part a feature makes only some of (a pinion with a motor
 * bore, a shifter gear) is left out.
 */

/** Each document's parts: the part's name → its tab. */
type PartsByDocument = Readonly<
    Record<string, Readonly<Record<string, string>>>
>;

/** FRCDesign Lib's Extrusions & Shafts. */
const EXTRUSIONS_AND_SHAFTS = "360f7941a43b138116bd29b6";
/** FRCDesign Lib's Gears. */
const GEARS = "8ca1bcd2ce433ef31ae559db";
/** FRCDesign Lib's Pulleys & Belt Accessories. */
const PULLEYS_AND_BELT_ACCESSORIES = "7348c911d6b36d3b222c1dfe";
/** FRCDesign Lib's Shaft & Bearing Accessories. */
const SHAFT_AND_BEARING_ACCESSORIES = "871d0cad06b1c23db69c5d1e";
/** FRCDesign Lib's Spacers & Standoffs. */
const SPACERS_AND_STANDOFFS = "c4dcc85e670893bc8e75e785";
/** FRCDesign Lib's Structure. */
const STRUCTURE = "b0e317da377b0565c96fc265";
/** Config Lib's Pulleys & Sprockets. */
const CONFIG_PULLEYS_AND_SPROCKETS = "10f95c1c843890d2c6bc8e1c";
/** Config Lib's Shafts & Collars & Bearings. */
const CONFIG_SHAFTS_AND_COLLARS_AND_BEARINGS = "51595963ff8376d871dc5832";
/** Config Lib's Standoffs, Spacers, & Beams. */
const CONFIG_STANDOFFS_SPACERS_AND_BEAMS = "c35c5483f4a0608a90dbbef3";
/** Config Lib's Structure. */
const CONFIG_STRUCTURE = "d27f6611d9012810fbaf7f9a";

export const SUGGESTED_FEATURESCRIPTS: Readonly<
    Record<string, PartsByDocument>
> = {
    robotFrame: {
        [CONFIG_STANDOFFS_SPACERS_AND_BEAMS]: {
            "S - Square Beam (GB)": "c8bef58919b7ff6411fe8e3a",
            "S - U Beam  (GB)": "66a8df602c566de061562647",
            "S - L Beam (GB)": "004830f6ca7091f86031df95",
            "S - Flat Beam (GB)": "9148ed443386fa4bc23f5ea2"
        },
        [CONFIG_STRUCTURE]: {
            "S - Gotube (GB)": "91d2df9148c40283cdb82957"
        },
        [EXTRUSIONS_AND_SHAFTS]: {
            "Aluminum Box Tube (WCP)": "ebea1875d8de5eb9017f3381",
            "Aluminum Box Tube - VersaFrame (VEX)": "f79de3fe644a5b9ce437efbe",
            "Aluminum Box Tube (AM)": "549b020597d690a54d20ab1b",
            "Aluminum Box Tube (TTB)": "dc2d247793ac129b73b86256",
            "Aluminum Box Tube - MAXTube (REV)": "b3403ce7d4e61feb2e8fca6e",
            "CF Box Tube (WCP)": "44626756a2117f0875946b9c",
            "Aluminum Box Tube (LAI)": "fdfbbd562eb475cf3a3ac14e",
            "Aluminum Box Tube (SWYFT)": "0600cf026df5865989267bd6",
            "Aluminum Angle (WCP)": "35143e068418c842307c1fb4",
            "Aluminum Angle (REV)": "dc6910c2976d85940b6f68c7",
            "Aluminum C-Channel (WCP)": "0eb23b3e63b88796e6579cda",
            'Aluminum Extrusion - 1" (REV)': "3e3255943c66d7d18e7db4d6"
        }
    },
    robotSpacer: {
        [CONFIG_STANDOFFS_SPACERS_AND_BEAMS]: {
            "S - Spacers (GB)": "a5dc74f6899efc0bf5daf632"
        },
        [SPACERS_AND_STANDOFFS]: {
            "Custom Spacer": "026c5b9ce07c8175d44cd6f1",
            "Custom Round ID Spacer": "63e04ec3d41109c45fe72517",
            "Custom Snap-On Hex Shaft Spacer": "0f28aa1406ce60249a1b89d1",
            "Custom Spacer Stack": "cd611ff763c41a516c3ecde9",
            '1/2" Hex Shaft Spacer (AM)': "a0fe5a98ea2e56e86865e9d5",
            '1/2" Hex Shaft Spacer (WCP)': "0383171bda5db2409b9b6f58",
            '1/2" Hex Shaft Spacer (REV)': "d7cf478306805cac836721dc",
            '1/2" Hex Shaft Spacer (TTB)': "feedaede8bde747e2e1111fa",
            '1/2" Rounded Hex Shaft Spacer (Swyft)': "b3f187177be976127f350315",
            '1/2" Hex Shaft Spacer (VEX)': "9d5dd3e5146833f58936f45c",
            '1/2" ThunderHex Shaft Spacer Stock (VEX)':
                "e600b305c8f6777be102fc65",
            '1/2" Hex Shaft Spacer Stock (AM)': "0a05ca39abbaa3ee956b231e",
            '3/8" Hex Shaft Spacer (AM)': "e61308fea2ab20cd1ca6df5a",
            '3/8" Hex Shaft Spacer (WCP)': "6e2f0baa524c49b23be08886",
            '3/8" Hex Shaft Spacer (Swyft)': "ad20941a6a7a99e34f00e24b",
            '3/8" Hex Shaft Spacer (VEX)': "1e4a17ceca2b4012c7eaaf70",
            "#8 Aluminum Spacer (AM)": "13ec5d636e94868050504d9d",
            "#10 Spacer (AM)": "26ac19231e0a9d18ab222ff7",
            "#10 Aluminum Spacer (WCP)": "466b83531e35ad462b258386",
            "#10 Nylon Spacer (REV)": "c9ec94ebc3e17813e4a8d914",
            "#10 Aluminum Spacer (MCM)": "03fe942eed39b775105e23f4",
            '1/4" ID Aluminum Spacer (AM)': "d3faee9a4e1e5ef199d05f4a",
            '3/8" ID Spacer (AM)': "10b22b6947531962ade0155d",
            '1/2" ID Spacer (AM)': "0c1099703993d66dc91e1233",
            "MAXSpline Spacer (REV)": "1e7953a6e39e9656f73c7c2e",
            "Motor Shaft Spacer - 8mm ID": "2eb1dea5a5275d401445c76c"
        },
        [SHAFT_AND_BEARING_ACCESSORIES]: {
            "Shaft Component Spacer (AM)": "339dbf3c7acf13c50dc4c23c",
            "Shaft Component Spacer (VEX)": "cf2163fcdf2e2227e1d09588"
        }
    },
    robotShaft: {
        [CONFIG_SHAFTS_AND_COLLARS_AND_BEARINGS]: {
            "Custom Shaft": "bd3c1ed477908e6ed32dd30e"
        },
        [EXTRUSIONS_AND_SHAFTS]: {
            "Hex Shaft (SWYFT)": "42907714dd183f31775e71a3",
            "Hex Shaft (WCP)": "9f4aace5c3f38ced43b69179",
            "Hex Shaft (VEX)": "37cb7458824b096f26de09ac",
            "Hex Shaft (TTB)": "7ef6dc6725354cb2ae41057d",
            "Hex Shaft (REV)": "b8dcb64c5a473f3ef0f1447c",
            "Hex Shaft (AM)": "3df8d629f75699b88f9e00a4",
            "Spline - 15t SplineXS (SWYFT)": "b5156e833801a49b436ff038",
            "Spline - SplineXL (WCP)": "d64d6336a82383f0fd911f02",
            "Spline - MAXSpline (REV)": "482b8f4a4fd8d685dce3c32b",
            "Spline - 15t SplineXS (TTB)": "f149e24f5597fa0716b1c4c6",
            "Spline - 15t SplineXS (REV)": "cf151f3a70aec34bd69ade8b",
            "Spline - 15t SplineXS (WCP)": "45dcfe18b79531d5e7ff4f4a"
        }
    },
    robotNutStrip: {
        [STRUCTURE]: {
            "Nut Strip (REV)": "617faa3414035fc49e25bc9f",
            "Nut Strip (WCP)": "35fac3305fac3ec6dbac9dca",
            "Nut Strip (LAI)": "ec1ee75c39fcb52457ac2896"
        }
    },
    robotBearingHat: {
        [SHAFT_AND_BEARING_ACCESSORIES]: {
            "Bearing Retention Hat (WCP)": "c5041a53e6746dbc5de1296e",
            "Bearing Retention Hat (TTB)": "56fcb19121320cabc079e003",
            "Bearing Retention Hat (LAI)": "652a23bcb5d0631efb082e93",
            "Bearing Retention Plate (REV)": "80a27e534bcf454aa9b15f79"
        }
    },
    robotGear: {
        [GEARS]: {
            '10 DP Gear - 1/2" Hex Bore (WCP)': "07e6944fe89c0aca35b9df4e",
            '10 DP Gear - 1/2" Hex Bore (VEX)': "08145b6d167fc593742f5601",
            '20 DP Gear - 1/2" Hex Bore (WCP)': "77cc8576a7ce824614e92f59",
            '20 DP Gear - 1/2" Hex Bore (REV)': "0b476183cb5cb280d5b3be66",
            '20 DP Gear - 1/2" Hex Bore (AM)': "f83638c130304b94ce7b810a",
            '20 DP Gear - 1/2" Hex Bore (VEX)': "5e0a5e8e991bf285cf21c91b",
            '32 DP Gear - 1/2" Hex Bore (AM)': "a45e14cfb55640cf546cafdb",
            '20 DP Gear - 3/8" Hex Bore (WCP)': "600c046e77cea13646c4f0d7",
            '20 DP Gear - 3/8" Hex Bore (AM)': "a2e8febac3611b11b71bfc64",
            '20 DP Gear - 3/8" Hex Bore (VEX)': "5b59a89d27863ce39dd9e54b",
            '32 DP Gear - 3/8" Hex Bore (WCP)': "2b209738a9d05b24956a8148",
            '32 DP Gear - 3/8" Hex Bore (AM)': "171ae9bece78485c7aa5449a",
            '32 DP Gear - 3/8" Hex Bore (VEX)': "0d598dd043ff6461c59fad85",
            "Pinion Gear - 8mm SplineXS Bore": "134b256234065055cada0066",
            "Bevel Gear (WCP)": "7156e05c9219356f139033a0",
            "Bevel Gear (AM)": "184ca716f7f131bc3d5b3743",
            "Bevel Gear (VEX)": "10ba9c3cb953a8c910af93a6",
            "Bevel Gear (TTB)": "2577abfecd49ae9e1a74a0fe",
            "Spline - SplineXL Gear (WCP)": "2eb2545424ce344b6f806a62",
            "Spline - MAXSpline Gear (REV)": "e2b04d3fd719ef08f5d08438",
            "20 DP Gear - Round Bore (AM)": "2ccf2962d64ae3d04ce0d465",
            "10 DP Involute Gear Profile (VEX)": "43d9c59218c9a9ebb8db020b",
            "Gear Rack (WCP)": "c9bc333665c9c31f7d52aeac",
            '20 DP Gear - 1.125" Bearing Bore (VEX)':
                "2ae37e779958e22514b9192e",
            "20 DP Gear - 8mm SplineXS Bore (REV)": "602c8331de635367f992163c",
            "20 DP Gear - 8mm SplineXS Bore (WCP)": "da1fde3d3f2f235ce2658918"
        }
    },
    robotPulley: {
        [CONFIG_PULLEYS_AND_SPROCKETS]: {
            "Custom Pulley": "f36fbcd059de95d42ac72613",
            "S - Pulley (GB)": "1420a92fed80ce6ab2fad982"
        },
        [PULLEYS_AND_BELT_ACCESSORIES]: {
            'HTD 5mm Pulley - 1/2" Hex Bore (WCP)': "b568cf62768f549c2f067e7c",
            'HTD 5mm Aluminum Pulley - 1/2" Hex Bore (AM)':
                "fbfc78aa11c89b54018c4082",
            "HTD 5mm Plastic Pulley (AM)": "6e8ff1d6ea010e9b62e9d882",
            'HTD 5mm Pulley - 1/2" Hex Bore (LAI)': "99f9d1ab489e9b9e9e66ea92",
            'HTD 5mm Pulley - 1/2" Hex Bore (VEX)': "ff7d6124b9b99e0006351a34",
            'HTD 5mm Pulley - 1/2" Hex Bore (TTB)': "81ac4d707b69ba4fb7a8b60b",
            "HTD 5mm Pulley - Bearing Bore": "d148072de8ea8b794663e7a0",
            "HTD 5mm VersaPulley (VEX)": "079fa13fd1a76926aa28d7de",
            "HTD 5mm Pulley - 8mm SplineXS (WCP)": "93606c837542e027d88bd777",
            "HTD 5mm Pulley - 8mm SplineXS (TTB)": "91fde2019e187d8ccd573c49",
            "GT2 2mm Pulley - Custom Configurable": "d5bacee4ba70d31047c4e250",
            'GT2 3mm Pulley - 1/2" Hex Bore (WCP)': "20e0bbb1b40c631ffc67166e",
            'GT2 3mm Pulley - 1/2" Hex Bore (VEX)': "e0b78b7fc5296db321f026d1",
            "GT2 3mm Pulley - 8mm SplineXS (WCP)": "096f4cd30a1e062da4489310",
            'RT25 Pulley - 1/2" Hex Bore (REV)': "b2b2c7e65105d8b88f38a7f0",
            "RT25 Pulley - MAXSpline Bore (REV)": "e1e749203c17965a05557e98",
            "Belt Idler Pulley (WCP)": "6c702f61d77cba9ee1f390ab",
            "Belt Idler Pulley (LAI)": "56fb4d2c094b992a6d3b423b",
            "Custom Configurable Pulley": "5a1597359079e8bf4a5dbefb"
        }
    },
    frcBeltCalculator: {
        [CONFIG_PULLEYS_AND_SPROCKETS]: {
            "Custom Belt": "e58319eda8968a69852ee379"
        }
    }
};

const BY_PART = new Map<string, string>(
    Object.entries(SUGGESTED_FEATURESCRIPTS).flatMap(
        ([featureType, documents]) =>
            Object.entries(documents).flatMap(([documentId, parts]) =>
                Object.values(parts).map((elementId) => [
                    partKey(documentId, elementId),
                    featureType
                ])
            )
    )
);

function partKey(documentId: string, elementId: string): string {
    return `${documentId}/${elementId}`;
}

/** The type of the feature that makes this part, if one does. */
export function suggestedFeatureType(
    documentId: string,
    elementId: string
): string | undefined {
    return BY_PART.get(partKey(documentId, elementId));
}
