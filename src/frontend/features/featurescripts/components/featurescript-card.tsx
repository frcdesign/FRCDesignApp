import { Group } from "@mantine/core";
import { type ReactNode } from "react";
import { type FeatureScriptOut } from "@backend/features/featurescripts/contract";
import { CardTitle, ItemRow } from "../../../components/item-row";
import { IconSize } from "../../../lib/style-constants";
import { RequireSignIn } from "../../auth/components/require-access";
import { openFeatureScriptMenu } from "../open-featurescript-menu";
import { AutoAssemblyBadge } from "./auto-assembly-badge";
import { FeatureScriptAddButton } from "./featurescript-add-button";
import { FeatureScriptSaveButton } from "./featurescript-save-button";
import { FeatureScriptIcon } from "./featurescript-icon";
import { FeatureScriptMenuItems } from "./featurescript-menu-items";
import { FeatureScriptStatus } from "./featurescript-status";
import { ProgramBadges } from "./program-badges";

interface FeatureScriptCardProps {
    feature: FeatureScriptOut;
}

/** A row: its icon and name, the owner's card, then Add, the heart and the menu. */
export function FeatureScriptCard(props: FeatureScriptCardProps): ReactNode {
    const { feature } = props;
    return (
        <ItemRow
            onClick={() => openFeatureScriptMenu(feature)}
            left={
                <CardTitle
                    title={feature.name}
                    thumbnail={
                        <FeatureScriptIcon
                            iconUrl={feature.iconUrl}
                            size={IconSize.CONTROL}
                        />
                    }
                    badge={
                        <>
                            <ProgramBadges featureType={feature.featureType} />
                            {feature.autoAssembly && <AutoAssemblyBadge />}
                            <FeatureScriptStatus feature={feature} />
                        </>
                    }
                />
            }
            menuItems={<FeatureScriptMenuItems feature={feature} />}
            actions={
                <Group gap={4} wrap="nowrap">
                    <FeatureScriptAddButton feature={feature} />
                    <RequireSignIn>
                        <FeatureScriptSaveButton feature={feature} />
                    </RequireSignIn>
                </Group>
            }
        />
    );
}
