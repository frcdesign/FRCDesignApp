import { Accordion, Box, Checkbox } from "@mantine/core";
import {
    GearSixIcon,
    type Icon,
    PathIcon,
    SpiralIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import { m } from "../../../paraglide/messages";
import type { Moved } from "../assembly-stage";
import type { Focus } from "../focus";
import { CordList } from "./cord-list";
import { DetailSwitch } from "./detail-switch";
import { MovementList } from "./movement-list";
import { SequenceList } from "./sequence-list";

/** One that draws only some of the robot. */
export type DrawnView = Exclude<ViewId, "plates">;

const ICONS: Record<DrawnView, Icon> = {
    mechanisms: GearSixIcon,
    rigging: SpiralIcon,
    sequences: PathIcon
};

interface ViewListProps {
    scene: AssemblyScene;
    views: DrawnView[];
    view?: ViewId;
    /** What's in the open one. */
    focus?: Focus;
    /** Whether what the view is about is drawn in color. */
    isHighlighted: boolean;
    onHighlight: (isHighlighted: boolean) => void;
    onView: (view: ViewId | undefined) => void;
    /** One movement or sequence of the open view, by its id. */
    onMovement: (view: DrawnView, movement: string) => void;
    onWheel: (part: string) => void;
    /** Goes to one of a sequence's poses. */
    onPose: (at: Moved) => void;
}

/** Ways to look at only some of a robot. The open one is what's drawn, and closing it draws everything. */
export function ViewList(props: ViewListProps): ReactNode {
    const { scene, views, view, focus, onView, onMovement, onWheel } = props;
    const { isHighlighted, onHighlight, onPose } = props;
    return (
        <>
            <Accordion
                value={view ?? null}
                onChange={(opened) =>
                    onView(views.find((each) => each === opened))
                }
                styles={{ content: { padding: 0 } }}
            >
                {views.map((each) => {
                    const ViewIcon = ICONS[each];
                    return (
                        <Accordion.Item key={each} value={each}>
                            <Accordion.Control icon={<ViewIcon size={20} />}>
                                {viewName(each)}
                            </Accordion.Control>
                            <Accordion.Panel>
                                {each === "mechanisms" && focus?.moving && (
                                    <MovementList
                                        scene={scene}
                                        mechanisms={focus.moving.mechanisms}
                                        movement={focus.moving.movement.id}
                                        onPick={(id) => onMovement(each, id)}
                                    />
                                )}
                                {each === "sequences" && focus?.sequence && (
                                    <SequenceList
                                        sequences={scene.sequences ?? []}
                                        sequence={focus.sequence}
                                        isSeeThrough={isHighlighted}
                                        onSeeThrough={onHighlight}
                                        onPick={(name) =>
                                            onMovement(each, name)
                                        }
                                        onPose={onPose}
                                    />
                                )}
                                {each === "rigging" && focus?.rigging && (
                                    <>
                                        <Checkbox
                                            px="sm"
                                            pt="xs"
                                            label={m.assemblyViewerHighlight()}
                                            checked={isHighlighted}
                                            onChange={(event) =>
                                                onHighlight(
                                                    event.currentTarget.checked
                                                )
                                            }
                                        />
                                        <CordList
                                            cords={focus.rigging.cords}
                                            onPick={onWheel}
                                        />
                                    </>
                                )}
                            </Accordion.Panel>
                        </Accordion.Item>
                    );
                })}
            </Accordion>
            <Box p="md">
                <DetailSwitch />
            </Box>
        </>
    );
}

function viewName(view: DrawnView): string {
    switch (view) {
        case "mechanisms":
            return m.assemblyViewerMechanisms();
        case "rigging":
            return m.assemblyViewerRigging();
        case "sequences":
            return m.assemblyViewerSequences();
    }
}
