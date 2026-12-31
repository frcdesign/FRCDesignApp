import {
    ActionIcon,
    Anchor,
    Breadcrumbs,
    Group,
    Menu,
    Stack,
    Text,
    Tooltip
} from "@mantine/core";
import {
    CaretRightIcon,
    ChatCircleIcon,
    DotsThreeIcon,
    EyeIcon,
    EyeSlashIcon,
    PauseIcon,
    PlayIcon,
    SelectionForegroundIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type { TaggedGeometry } from "../../../../../skill/src/assembly/comment.ts";
import type {
    AssemblyScene,
    SceneAssembly,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { PartNumber } from "../../../components/part-number";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { assembliesAround, partsInside } from "../assemblies-around";
import { categoryName } from "../category-name";
import { formatAmount } from "../format-amount";
import { formatMass } from "../format-mass";
import { formatLength } from "../format-length";
import { useHover } from "../hovering";
import { gearingOf, travelOf } from "../running";
import { ViewerWindow } from "./viewer-window";

/** The most kinds of part named one by one. */
const MOST_NAMES = 4;

interface PartDetailsProps {
    scene: AssemblyScene;
    /** At least one. */
    picked: ScenePart[];
    /** Edges and faces of theirs that are picked. */
    tagged: readonly TaggedGeometry[];
    onPickAssembly: (assembly: SceneAssembly) => void;
    isHidden: boolean;
    onHide: () => void;
    /** Hides everything else. */
    onIsolate: () => void;
    /** None where comments can't be kept. */
    onComment?: () => void;
    /** Whether it's being moved as far as it goes. */
    isTraveling: boolean;
    onTravel: (isTraveling: boolean) => void;
    /** Everything else that can be done with them. */
    menuItems: ReactNode;
    onClose: () => void;
}

/** What's picked, one kind of part or several, and what can be done with it. */
export function PartDetails(props: PartDetailsProps): ReactNode {
    const { scene, picked, tagged, isHidden, onHide, onIsolate } = props;
    const { onComment, menuItems, onPickAssembly, onClose } = props;
    const hover = useHover();
    const diameters = tagged.flatMap(({ radius }) =>
        radius === undefined
            ? []
            : [
                  m.assemblyViewerDiameter({
                      length: formatLength(2 * radius, scene.units)
                  })
              ]
    );
    const { isTraveling, onTravel } = props;
    const names = [...new Set(picked.map(({ entry }) => entry))];
    const [first] = picked;
    const around = assembliesAround(
        scene.assemblies,
        picked.map(({ id }) => id)
    ).reverse();
    const whole = around.findLast(
        (assembly) =>
            names.length > 1 &&
            picked.length === partsInside(scene.parts, assembly).length
    );
    const path = around.filter(
        ({ id }) => !whole || id.length < whole.id.length
    );
    const title = whole
        ? labelOf(whole.id)
        : names.length > MOST_NAMES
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
            <Tooltip label={m.assemblyViewerIsolate()}>
                <ActionIcon
                    variant="subtle"
                    color={StatusColor.NEUTRAL}
                    onClick={onIsolate}
                >
                    <SelectionForegroundIcon size={IconSize.SMALL} />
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
                <div>
                    {path.length > 0 && (
                        <Breadcrumbs
                            separator={<CaretRightIcon size={IconSize.TINY} />}
                            separatorMargin={4}
                            mb={4}
                            fz="xs"
                        >
                            {path.map((assembly) => (
                                <Anchor
                                    key={assembly.id}
                                    component="button"
                                    inherit
                                    onClick={() => onPickAssembly(assembly)}
                                    {...hover([assembly.id])}
                                >
                                    {labelOf(assembly.id)}
                                </Anchor>
                            ))}
                        </Breadcrumbs>
                    )}
                    <Text fw={FontWeight.SEMI_BOLD} lineClamp={3}>
                        {title}
                    </Text>
                </div>
            }
            actions={actions}
            onClose={onClose}
            canSwipe
        >
            {diameters.length > 0 && (
                <Text px="sm" pb="sm">
                    {diameters.join(" · ")}
                </Text>
            )}
            {names.length === 1 && <PartFacts scene={scene} part={first} />}
            {picked.length === 1 && (
                <PartMotion
                    scene={scene}
                    part={first}
                    isTraveling={isTraveling}
                    onTravel={onTravel}
                />
            )}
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
        part.isGuess
            ? m.assemblyViewerCategoryGuess({
                  category: categoryName(part.category)
              })
            : categoryName(part.category),
        part.modified,
        model.vendor,
        model.material,
        model.massGrams !== undefined &&
            formatMass(model.massGrams, scene.units)
    ].filter(Boolean);
    return (
        <Stack gap={2} px="sm" pb="sm">
            <Text>{model.name}</Text>
            <Group gap="sm" c={StatusColor.DIMMED} fz="sm">
                {model.partNumber && (
                    <PartNumber partNumber={model.partNumber} url={model.url} />
                )}
                <Text inherit>{facts.join(" · ")}</Text>
            </Group>
        </Stack>
    );
}

interface PartMotionProps {
    scene: AssemblyScene;
    part: ScenePart;
    isTraveling: boolean;
    onTravel: (isTraveling: boolean) => void;
}

/** How fast it turns for its motor, and how far it can go. */
function PartMotion(props: PartMotionProps): ReactNode {
    const { scene, part, isTraveling, onTravel } = props;
    const ratio = gearingOf(scene, part);
    const travel = travelOf(scene, part.id);
    if (!ratio && !travel) return undefined;
    const [from, to] = travel?.range ?? [0, 0];
    const far = travel && formatAmount(to - from, travel);
    const TravelIcon = isTraveling ? PauseIcon : PlayIcon;
    return (
        <Stack gap={2} px="sm" pb="sm" fz="sm">
            {ratio && <Text inherit>{m.assemblyViewerGeared({ ratio })}</Text>}
            {travel && far && (
                <Group gap="xs">
                    <Text inherit>
                        {travel.type === "slide"
                            ? m.assemblyViewerSlides({ distance: far })
                            : m.assemblyViewerTurns({ angle: far })}
                    </Text>
                    <Tooltip
                        label={
                            isTraveling
                                ? m.assemblyViewerPause()
                                : m.assemblyViewerPlay()
                        }
                    >
                        <ActionIcon
                            variant="subtle"
                            color={StatusColor.NEUTRAL}
                            onClick={() => onTravel(!isTraveling)}
                        >
                            <TravelIcon size={IconSize.SMALL} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            )}
        </Stack>
    );
}
