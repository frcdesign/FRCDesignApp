import { Stack, Text, UnstyledButton } from "@mantine/core";
import { Fragment, type ReactNode } from "react";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { formatAmount } from "../format-amount";
import { useHover } from "../hovering";
import { type MovingMechanism, partsMovedBy } from "../mechanisms";
import styles from "./focus-list.module.css";

interface MovementListProps {
    scene: AssemblyScene;
    mechanisms: MovingMechanism[];
    /** The one shown, by its driver's id. */
    movement: string;
    onPick: (movement: string) => void;
}

/** What moves on a robot, by mechanism, and how far. */
export function MovementList(props: MovementListProps): ReactNode {
    const { scene, mechanisms, movement, onPick } = props;
    const hover = useHover();
    return (
        <Stack gap="sm" px="sm" py="xs">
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
                        <Fragment key={each.id}>
                            <UnstyledButton
                                className={styles.row}
                                data-active={each.id === movement || undefined}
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
                            {each.lift?.[0].id === each.id && (
                                <Text fz="xs" px={4} c={StatusColor.DIMMED}>
                                    {m.assemblyViewerLiftHelp()}
                                </Text>
                            )}
                        </Fragment>
                    ))}
                </Stack>
            ))}
        </Stack>
    );
}
