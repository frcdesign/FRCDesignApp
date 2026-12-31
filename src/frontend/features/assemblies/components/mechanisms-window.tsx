import { ScrollArea, Stack, Text, UnstyledButton } from "@mantine/core";
import type { ReactNode } from "react";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { formatAmount } from "../format-amount";
import { useHover } from "../hovering";
import { type MovingMechanism, partsMovedBy } from "../mechanisms";
import styles from "./focus-window.module.css";
import { ViewerWindow } from "./viewer-window";

interface MechanismsWindowProps {
    scene: AssemblyScene;
    mechanisms: MovingMechanism[];
    /** The one shown, by its driver's id. */
    movement: string;
    onPick: (movement: string) => void;
    onClose: () => void;
}

/** What moves on a robot, by mechanism, and how far. */
export function MechanismsWindow(props: MechanismsWindowProps): ReactNode {
    const { scene, mechanisms, movement, onPick, onClose } = props;
    const hover = useHover();
    return (
        <ViewerWindow
            name="mechanisms"
            width="17rem"
            // Under the cube
            initialPlace={{ top: 200, right: 16 }}
            title={
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.assemblyViewerMechanisms()}
                </Text>
            }
            onClose={onClose}
        >
            <ScrollArea.Autosize className={styles.list}>
                <Stack gap="sm" px="sm" pb="sm">
                    <Text fz="sm" c={StatusColor.DIMMED}>
                        {m.assemblyViewerMechanismsHelp()}
                    </Text>
                    {mechanisms.map((mechanism) => (
                        <Stack key={mechanism.id ?? ""} gap={2}>
                            <Text
                                fz="sm"
                                fw={FontWeight.SEMI_BOLD}
                                {...hover(mechanism.id ? [mechanism.id] : [])}
                            >
                                {mechanism.name}
                            </Text>
                            {mechanism.movements.map((each) => (
                                <UnstyledButton
                                    key={each.id}
                                    className={styles.row}
                                    data-active={
                                        each.id === movement || undefined
                                    }
                                    onClick={() => onPick(each.id)}
                                    {...hover(() => [
                                        ...partsMovedBy(scene, mechanism, each)
                                            .moving
                                    ])}
                                >
                                    <Text fz="sm" truncate flex={1}>
                                        {each.name}
                                    </Text>
                                    <Text fz="sm" c={StatusColor.DIMMED}>
                                        {formatAmount(each.travel, each.driver)}
                                    </Text>
                                </UnstyledButton>
                            ))}
                        </Stack>
                    ))}
                </Stack>
            </ScrollArea.Autosize>
        </ViewerWindow>
    );
}
