import { m } from "../../paraglide/messages";
import frameColored from "./tip-pictures/frame-colored.webp";
import frameEdge from "./tip-pictures/frame-edge.webp";
import frameFace from "./tip-pictures/frame-face.webp";
import frameHoles from "./tip-pictures/frame-holes.webp";
import frameNinePoints from "./tip-pictures/frame-nine-points.webp";
import framePoint from "./tip-pictures/frame-point.webp";
import frameTiedHoles from "./tip-pictures/frame-tied-holes.webp";
import frameUncolored from "./tip-pictures/frame-uncolored.webp";

interface TipPicture {
    /** Drawn by `scripts/featurescript-tips.ts`. */
    src: string;
    /** What sets it apart from the tip's other pictures. */
    label?: string;
}

export interface FeatureTip {
    title: string;
    pictures: TipPicture[];
}

/** What people commonly miss or misread in a feature, by its type; none for most. */
export function featureTips(featureType: string): FeatureTip[] {
    switch (featureType) {
        case "robotFrame":
            return [
                {
                    title: m.featureScriptsFrameNinePoints(),
                    pictures: [{ src: frameNinePoints }]
                },
                {
                    title: m.featureScriptsFrameSelection(),
                    // Labeled with the feature's own option names
                    pictures: [
                        { src: frameEdge, label: "Edge" },
                        { src: frameFace, label: "Face" },
                        { src: frameHoles, label: "Holes" },
                        { src: framePoint, label: "Point" }
                    ]
                },
                {
                    title: m.featureScriptsFrameTiedHoles(),
                    pictures: [{ src: frameTiedHoles }]
                },
                {
                    title: m.featureScriptsFrameTiedColors(),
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
