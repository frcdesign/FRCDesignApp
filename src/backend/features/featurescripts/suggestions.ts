/**
 * The library parts a released FeatureScript can make, by the feature's type,
 * so a part's insert menu can point at it. A leaf module: the frontend matches
 * parts against it.
 *
 * Parts are named by document and tab, which outlast versions; the name is for
 * reading the list. robotSpacer and robotPulley build custom parts, so they
 * are suggested for the library's custom ones only; robotGear for none.
 */

/** Each document's parts: the part's name → its tab. */
type PartsByDocument = Readonly<
    Record<string, Readonly<Record<string, string>>>
>;

/** FRCDesign Lib's Extrusions & Shafts. */
const EXTRUSIONS_AND_SHAFTS = "360f7941a43b138116bd29b6";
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
        [SPACERS_AND_STANDOFFS]: {
            "Custom Spacer": "026c5b9ce07c8175d44cd6f1",
            "Custom Round ID Spacer": "63e04ec3d41109c45fe72517",
            "Custom Snap-On Hex Shaft Spacer": "0f28aa1406ce60249a1b89d1",
            "Custom Spacer Stack": "cd611ff763c41a516c3ecde9"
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
    robotPulley: {
        [CONFIG_PULLEYS_AND_SPROCKETS]: {
            "Custom Pulley": "f36fbcd059de95d42ac72613"
        },
        [PULLEYS_AND_BELT_ACCESSORIES]: {
            "GT2 2mm Pulley - Custom Configurable": "d5bacee4ba70d31047c4e250",
            "Custom Configurable Pulley": "5a1597359079e8bf4a5dbefb"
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
