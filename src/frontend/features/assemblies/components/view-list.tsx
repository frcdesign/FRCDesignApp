import { Accordion, Checkbox, Text } from "@mantine/core";
import {
    GearSixIcon,
    GraphIcon,
    type Icon,
    PathIcon,
    PlayCircleIcon,
    RulerIcon,
    SpiralIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Moved } from "../assembly-stage";
import type { Network } from "../connections";
import type { Focus } from "../focus";
import { ConnectionsDiagram } from "./connections-diagram";
import { CordList } from "./cord-list";
import { MovementList } from "./movement-list";
import { SequenceList } from "./sequence-list";
import { SizeList } from "./size-list";

/** One that draws only some of the robot. */
export type DrawnView = Exclude<ViewId, "plates">;

const ICONS: Record<DrawnView, Icon> = {
    running: PlayCircleIcon,
    mechanisms: GearSixIcon,
    rigging: SpiralIcon,
    sequences: PathIcon,
    connections: GraphIcon,
    sizes: RulerIcon
};

interface ViewListProps {
    scene: AssemblyScene;
    views: DrawnView[];
    view?: ViewId;
    /** What's in the open one. */
    focus?: Focus;
    /** Whether what each view is about is drawn in color. */
    isHighlighted: boolean;
    onHighlight: (isHighlighted: boolean) => void;
    onView: (view: ViewId | undefined) => void;
    /** One movement, sequence or size of the open view, by its id. */
    onMovement: (view: DrawnView, movement: string) => void;
    onWheel: (part: string) => void;
    /** Goes to one of a sequence's poses. */
    onPose: (at: Moved) => void;
    selected: ReadonlySet<string>;
    onNetwork: (network: Network) => void;
    onPick: (parts: string[]) => void;
}

/** Ways to look at only some of a robot. The open one is what's drawn, and closing it draws everything. */
export function ViewList(props: ViewListProps): ReactNode {
    const { scene, views, view, focus, onView, onMovement, onWheel } = props;
    const { isHighlighted, onHighlight, onPose } = props;
    const { selected, onNetwork, onPick } = props;
    return (
        <>
            <Checkbox
                px="md"
                py="xs"
                label={m.assemblyViewerHighlight()}
                checked={isHighlighted}
                onChange={(event) => onHighlight(event.currentTarget.checked)}
            />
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
                                {each === "running" && (
                                    <Text
                                        fz="sm"
                                        px="sm"
                                        py="xs"
                                        c={StatusColor.DIMMED}
                                    >
                                        {m.assemblyViewerRunningHelp()}
                                    </Text>
                                )}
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
                                        onPick={(name) =>
                                            onMovement(each, name)
                                        }
                                        onPose={onPose}
                                    />
                                )}
                                {each === "sizes" && focus?.sizing && (
                                    <SizeList
                                        {...focus.sizing}
                                        onPick={(id) => onMovement(each, id)}
                                    />
                                )}
                                {each === "rigging" && focus?.rigging && (
                                    <CordList
                                        cords={focus.rigging.cords}
                                        onPick={onWheel}
                                    />
                                )}
                                {each === "connections" &&
                                    focus?.connections && (
                                        <ConnectionsDiagram
                                            view={focus.connections}
                                            selected={selected}
                                            onNetwork={onNetwork}
                                            onPick={onPick}
                                        />
                                    )}
                            </Accordion.Panel>
                        </Accordion.Item>
                    );
                })}
            </Accordion>
        </>
    );
}

function viewName(view: DrawnView): string {
    switch (view) {
        case "running":
            return m.assemblyViewerRunning();
        case "mechanisms":
            return m.assemblyViewerMechanisms();
        case "rigging":
            return m.assemblyViewerRigging();
        case "sequences":
            return m.assemblyViewerSequences();
        case "connections":
            return m.assemblyViewerConnections();
        case "sizes":
            return m.assemblyViewerSizes();
    }
}
