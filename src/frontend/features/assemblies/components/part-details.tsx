import { ActionIcon, Group, Menu, Stack, Text, Tooltip } from "@mantine/core";
import {
    ChatCircleIcon,
    DotsThreeIcon,
    EyeIcon,
    EyeSlashIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { PartNumber } from "../../../components/part-number";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { categoryName } from "../category-name";
import { formatMass } from "../format-mass";
import { ViewerWindow } from "./viewer-window";

/** The most kinds of part named one by one. */
const MOST_NAMES = 4;

interface PartDetailsProps {
    scene: AssemblyScene;
    /** At least one. */
    picked: ScenePart[];
    isHidden: boolean;
    onHide: () => void;
    /** None where comments can't be kept. */
    onComment?: () => void;
    /** Everything else that can be done with them. */
    menuItems: ReactNode;
    onClose: () => void;
}

/** What's picked, one kind of part or several, and what can be done with it. */
export function PartDetails(props: PartDetailsProps): ReactNode {
    const { scene, picked, isHidden, onHide, onComment } = props;
    const { menuItems, onClose } = props;
    const names = [...new Set(picked.map(({ entry }) => entry))];
    const [first] = picked;
    const title =
        names.length > MOST_NAMES
            ? m.assemblyViewerPartCount({ count: picked.length })
            : names.length > 1
              ? names.map(labelOf).join(", ")
              : labelOf(picked.length > 1 ? first.entry : first.id);
    const actions = (
        <>
            {onComment && (
                <Tooltip label={m.assemblyViewerComment()}>
                    <ActionIcon
                        variant="subtle"
                        color={StatusColor.NEUTRAL}
                        onClick={onComment}
                    >
                        <ChatCircleIcon size={IconSize.SMALL} />
                    </ActionIcon>
                </Tooltip>
            )}
            <Tooltip
                label={
                    isHidden ? m.assemblyViewerShow() : m.assemblyViewerHide()
                }
            >
                <ActionIcon
                    variant="subtle"
                    color={StatusColor.NEUTRAL}
                    onClick={onHide}
                >
                    {isHidden ? (
                        <EyeIcon size={IconSize.SMALL} />
                    ) : (
                        <EyeSlashIcon size={IconSize.SMALL} />
                    )}
                </ActionIcon>
            </Tooltip>
            <Menu position="bottom-end" shadow="md" width={220}>
                <Menu.Target>
                    <ActionIcon variant="subtle" color={StatusColor.NEUTRAL}>
                        <DotsThreeIcon size={IconSize.SMALL} />
                    </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>{menuItems}</Menu.Dropdown>
            </Menu>
        </>
    );
    return (
        <ViewerWindow
            name="part"
            width="22rem"
            // Above the buttons in the corner
            initialPlace={{ bottom: 72, right: 16 }}
            title={
                <Text fw={FontWeight.SEMI_BOLD} lineClamp={3}>
                    {title}
                </Text>
            }
            actions={actions}
            onClose={onClose}
        >
            {names.length === 1 && <PartFacts scene={scene} part={first} />}
        </ViewerWindow>
    );
}

interface PartFactsProps {
    scene: AssemblyScene;
    part: ScenePart;
}

function PartFacts(props: PartFactsProps): ReactNode {
    const { scene, part } = props;
    const model = scene.models[part.model];
    const facts = [
        categoryName(part.category),
        part.modified,
        model.vendor,
        model.material,
        model.massGrams !== undefined &&
            formatMass(model.massGrams, scene.units)
    ].filter(Boolean);
    return (
        <Stack gap={2} px="sm" pb="sm">
            <Text>{model.name}</Text>
            <Group gap="sm" c={StatusColor.DIMMED}>
                {model.partNumber && (
                    <PartNumber partNumber={model.partNumber} url={model.url} />
                )}
                <Text inherit>{facts.join(" · ")}</Text>
            </Group>
        </Stack>
    );
}
