import { AspectRatio, Button, Card, Group, Image, Text } from "@mantine/core";
import { ArrowSquareOutIcon, PuzzlePieceIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { type FeatureScriptOut } from "@backend/features/featurescripts/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import {
    IconSize,
    PrimaryColor,
    RENDER_BACKGROUND
} from "../../../lib/style-constants";
import { SectionNotice } from "../../../components/app-notice";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import { RequireSignIn } from "../../auth/components/require-access";
import { useExampleUrl } from "../queries";
import { AutoAssemblyNotice } from "./auto-assembly-notice";
import { FeatureScriptAddButton } from "./featurescript-add-button";
import { FeatureScriptDialog } from "./featurescript-dialog";
import { FeatureScriptStatus } from "./featurescript-status";
import { FeatureScriptMenuItems } from "./featurescript-menu-items";
import { MenuButton } from "../../../components/app-menu";
import { FeatureScriptSaveButton } from "./featurescript-save-button";
import { FeatureScriptTips } from "./featurescript-tips";

/** The stored large thumbnail's side, which the hero shrinks from but never grows past. */
const HERO_SIZE = 300;

interface FeatureScriptHeroProps {
    feature: FeatureScriptOut;
}

/** The example's thumbnail across the top, or the app's empty state without an example. */
function FeatureScriptHero(props: FeatureScriptHeroProps): ReactNode {
    const { feature } = props;
    if (!feature.thumbnailUrls) {
        if (feature.exampleElementId) {
            return undefined;
        }
        return (
            <SectionNotice
                icon={
                    <PuzzlePieceIcon
                        size={IconSize.SECTION}
                        color={PrimaryColor.FILLED}
                    />
                }
                title={m.featureScriptsNoExample()}
            />
        );
    }
    return (
        <Card p="xs" radius="sm" bg={RENDER_BACKGROUND}>
            <AspectRatio ratio={1} w="100%" maw={HERO_SIZE} mx="auto">
                <Image src={feature.thumbnailUrls.large} fit="contain" alt="" />
            </AspectRatio>
        </Card>
    );
}

interface FeatureScriptMenuProps {
    feature: FeatureScriptOut;
}

/** The popup a row opens, as a part's opens the insert menu. */
export function FeatureScriptMenu(props: FeatureScriptMenuProps): ReactNode {
    const { feature } = props;
    const modal = useAppModal();
    const exampleUrl = useExampleUrl(feature.exampleElementId);

    return (
        <>
            <AppModalBody>
                <FeatureScriptHero feature={feature} />
                <Text style={{ whiteSpace: "pre-line" }}>
                    {feature.description}
                </Text>
                {feature.autoAssembly && (
                    <AutoAssemblyNotice onOpen={modal.close} />
                )}
                <FeatureScriptDialog featureType={feature.featureType} />
                <FeatureScriptTips featureType={feature.featureType} />
            </AppModalBody>
            <AppModalFooter>
                <Group gap="sm">
                    <RequireSignIn>
                        <FeatureScriptSaveButton feature={feature} large />
                    </RequireSignIn>
                    <FeatureScriptStatus feature={feature} />
                    <MenuButton large wide>
                        <FeatureScriptMenuItems feature={feature} inPopup />
                    </MenuButton>
                </Group>
                <Group gap="sm" ml="auto" justify="flex-end" wrap="wrap">
                    {exampleUrl && (
                        <Button
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(exampleUrl)}
                        >
                            {m.featureScriptsOpenExample()}
                        </Button>
                    )}
                    {/* Closed once sent, so the feature's dialog in Onshape is what shows. */}
                    <FeatureScriptAddButton
                        feature={feature}
                        primary
                        onAdd={modal.close}
                    />
                </Group>
            </AppModalFooter>
        </>
    );
}
