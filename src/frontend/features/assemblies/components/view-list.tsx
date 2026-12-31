import { Accordion } from "@mantine/core";
import {
    GearSixIcon,
    GraphIcon,
    type Icon,
    SpiralIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { ViewId } from "../../../../../skill/src/assembly/view-ids.ts";
import { m } from "../../../paraglide/messages";
import type { Network } from "../connections";
import type { Focus } from "../focus";
import { ConnectionsDiagram } from "./connections-diagram";
import { CordList } from "./cord-list";
import { MovementList } from "./movement-list";

/** One that draws only some of the robot. */
export type DrawnView = Exclude<ViewId, "plates">;

const ICONS: Record<DrawnView, Icon> = {
    mechanisms: GearSixIcon,
    rigging: SpiralIcon,
    connections: GraphIcon
};

interface ViewListProps {
    scene: AssemblyScene;
    views: DrawnView[];
    view?: ViewId;
    /** What's in the open one. */
    focus?: Focus;
    onView: (view: ViewId | undefined) => void;
    onMovement: (movement: string) => void;
    onWheel: (part: string) => void;
    selected: ReadonlySet<string>;
    onNetwork: (network: Network) => void;
    onPick: (parts: string[]) => void;
}

/** Ways to look at only some of a robot. The open one is what's drawn, and closing it draws everything. */
export function ViewList(props: ViewListProps): ReactNode {
    const { scene, views, view, focus, onView, onMovement, onWheel } = props;
    const { selected, onNetwork, onPick } = props;
    return (
        <Accordion
            value={view ?? null}
            onChange={(opened) => onView(views.find((each) => each === opened))}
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
                                    onPick={onMovement}
                                />
                            )}
                            {each === "rigging" && focus?.rigging && (
                                <CordList
                                    cords={focus.rigging.cords}
                                    onPick={onWheel}
                                />
                            )}
                            {each === "connections" && focus?.connections && (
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
    );
}

function viewName(view: DrawnView): string {
    switch (view) {
        case "mechanisms":
            return m.assemblyViewerMechanisms();
        case "rigging":
            return m.assemblyViewerRigging();
        case "connections":
            return m.assemblyViewerConnections();
    }
}
