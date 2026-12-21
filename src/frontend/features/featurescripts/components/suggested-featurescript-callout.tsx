import { type ReactNode } from "react";
import { type InsertableOut } from "@backend/features/library/contract";
import { Callout, CalloutButton } from "../../../components/callout";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { openFeatureScriptMenu } from "../open-featurescript-menu";
import { useSuggestedFeatureScript } from "../queries";
import { FeatureScriptIcon } from "./featurescript-icon";

interface SuggestedFeatureScriptCalloutProps {
    insertable: InsertableOut;
    /** Before the FeatureScript's popup opens, as a menu closes itself. */
    onOpen: () => void;
}

/** Points a part a released FeatureScript makes at that feature. */
export function SuggestedFeatureScriptCallout(
    props: SuggestedFeatureScriptCalloutProps
): ReactNode {
    const { insertable, onOpen } = props;
    const feature = useSuggestedFeatureScript(
        insertable.documentId,
        insertable.elementId
    );

    if (!feature) {
        return null;
    }

    return (
        <Callout
            text={m.featureScriptsSuggested({ name: feature.name })}
            action={
                <CalloutButton
                    icon={
                        <FeatureScriptIcon
                            iconUrl={feature.iconUrl}
                            size={IconSize.SMALL}
                        />
                    }
                    onClick={() => {
                        onOpen();
                        openFeatureScriptMenu(feature);
                    }}
                >
                    {m.featureScriptsSuggestedOpen()}
                </CalloutButton>
            }
        />
    );
}
