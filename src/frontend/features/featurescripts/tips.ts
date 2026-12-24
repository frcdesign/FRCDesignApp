import { m } from "../../paraglide/messages";
import frameColored from "./tip-pictures/frame-colored.webp";
import colorTiedHolesDark from "./tip-pictures/frame-dialog-color-tied-holes-dark.webp";
import colorTiedHolesLight from "./tip-pictures/frame-dialog-color-tied-holes-light.webp";
import selectionTypeDark from "./tip-pictures/frame-dialog-selection-type-dark.webp";
import selectionTypeLight from "./tip-pictures/frame-dialog-selection-type-light.webp";
import tieHolesDark from "./tip-pictures/frame-dialog-tie-holes-dark.webp";
import tieHolesLight from "./tip-pictures/frame-dialog-tie-holes-light.webp";
import frameEdge from "./tip-pictures/frame-edge.webp";
import frameFace from "./tip-pictures/frame-face.webp";
import frameHoles from "./tip-pictures/frame-holes.webp";
import frameNinePoints from "./tip-pictures/frame-nine-points.webp";
import framePoint from "./tip-pictures/frame-point.webp";
import frameTiedHoles from "./tip-pictures/frame-tied-holes.webp";
import frameUncolored from "./tip-pictures/frame-uncolored.webp";

// The pictures are drawn by `scripts/featurescript-tips.ts`.

interface TipPicture {
    src: string;
    /** What sets it apart from the tip's other pictures. */
    label?: string;
}

/** A parameter a tip names, and where it is in the feature's dialog, in each of Onshape's themes. */
export interface TipParameter {
    name: string;
    light: string;
    dark: string;
}

export interface FeatureTip {
    title: string;
    /** Given what to put for its parameter's name. */
    text: (parameter: string) => string;
    parameter?: TipParameter;
    pictures: TipPicture[];
}

/** What people commonly miss or misread in a feature, by its type; none for most. */
export function featureTips(featureType: string): FeatureTip[] {
    switch (featureType) {
        case "robotFrame":
            return [
                {
                    title: m.featureScriptsFrameNinePointsTitle(),
                    text: () => m.featureScriptsFrameNinePoints(),
                    pictures: [{ src: frameNinePoints }]
                },
                {
                    title: m.featureScriptsFrameSelectionTitle(),
                    text: (parameter) =>
                        m.featureScriptsFrameSelection({ parameter }),
                    parameter: {
                        name: "Selection type",
                        light: selectionTypeLight,
                        dark: selectionTypeDark
                    },
                    // Labeled with the feature's own option names
                    pictures: [
                        { src: frameEdge, label: "Edge" },
                        { src: frameFace, label: "Face" },
                        { src: frameHoles, label: "Holes" },
                        { src: framePoint, label: "Point" }
                    ]
                },
                {
                    title: m.featureScriptsFrameTiedHolesTitle(),
                    text: (parameter) =>
                        m.featureScriptsFrameTiedHoles({ parameter }),
                    parameter: {
                        name: "Tie holes to end",
                        light: tieHolesLight,
                        dark: tieHolesDark
                    },
                    pictures: [{ src: frameTiedHoles }]
                },
                {
                    title: m.featureScriptsFrameTiedColorsTitle(),
                    text: (parameter) =>
                        m.featureScriptsFrameTiedColors({ parameter }),
                    parameter: {
                        name: "Color tied holes",
                        light: colorTiedHolesLight,
                        dark: colorTiedHolesDark
                    },
                    pictures: [
                        { src: frameColored, label: m.featureScriptsTipOn() },
                        { src: frameUncolored, label: m.featureScriptsTipOff() }
                    ]
                }
            ];
        default:
            return [];
    }
}
