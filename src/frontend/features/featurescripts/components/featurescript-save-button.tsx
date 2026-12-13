import { ActionIcon } from "@mantine/core";
import { type ReactNode } from "react";
import { type FeatureScriptOut } from "@backend/features/featurescripts/contract";
import { SavedIcon } from "../../saved-parts/components/save-button";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    useIsFeatureScriptFavorite,
    useToggleFavoriteMutation
} from "../queries";

interface FeatureScriptSaveButtonProps {
    feature: FeatureScriptOut;
    /** @default false */
    large?: boolean;
}

/** The bookmark a saved part's row has: one save per feature, so a filled one unsaves. */
export function FeatureScriptSaveButton(
    props: FeatureScriptSaveButtonProps
): ReactNode {
    const { feature, large = false } = props;
    const isSaved = useIsFeatureScriptFavorite(feature.id);
    const toggle = useToggleFavoriteMutation(feature);

    return (
        <ActionIcon
            size={large ? "input-sm" : undefined}
            title={isSaved ? m.featureScriptsUnsave() : m.featureScriptsSave()}
            onClick={(event) => {
                // Inside a row, whose click opens the details.
                event.stopPropagation();
                toggle.mutate(!isSaved);
            }}
        >
            <SavedIcon
                filled={isSaved}
                size={large ? IconSize.CONTROL : IconSize.SMALL}
            />
        </ActionIcon>
    );
}
