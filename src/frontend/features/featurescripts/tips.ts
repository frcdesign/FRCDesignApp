import { m } from "../../paraglide/messages";

export interface FeatureTip {
    title: string;
    text: string;
}

/** What people commonly miss or misread in a feature, by its type; none for most. */
export function featureTips(featureType: string): FeatureTip[] {
    switch (featureType) {
        case "robotFrame":
            return [
                {
                    title: m.featureScriptsFrameNinePointsTitle(),
                    text: m.featureScriptsFrameNinePoints()
                },
                {
                    title: m.featureScriptsFrameSelectionTitle(),
                    text: m.featureScriptsFrameSelection()
                },
                {
                    title: m.featureScriptsFrameTiedHolesTitle(),
                    text: m.featureScriptsFrameTiedHoles()
                },
                {
                    title: m.featureScriptsFrameTiedColorsTitle(),
                    text: m.featureScriptsFrameTiedColors()
                }
            ];
        default:
            return [];
    }
}
