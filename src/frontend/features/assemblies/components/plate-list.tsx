import {
    Badge,
    Card,
    Group,
    SimpleGrid,
    Stack,
    Switch,
    Text
} from "@mantine/core";
import { type ReactNode, useEffect, useRef } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Packs } from "../assembly-stage";
import { type CommentStore, openOnPlate } from "../comments";
import { useHover } from "../hovering";
import { plateSummary } from "../plate-summary";
import type { PlateReviewState } from "../use-plate-review";
import { PlatePicture } from "./plate-picture";
import styles from "./plate-review.module.css";

interface PlateListProps {
    scene: AssemblyScene;
    packs?: Packs;
    review: PlateReviewState;
    pose: string;
    comments?: CommentStore;
}

/** Every plate of a robot, to go through one by one and comment on. */
export function PlateList(props: PlateListProps): ReactNode {
    const { scene, packs, review, pose, comments } = props;
    const { plates, lastIndex, open } = review;
    const { canFilter, isPocketedOnly, setIsPocketedOnly } = review;
    const startRef = useRef<HTMLButtonElement>(null);
    const hover = useHover();
    useEffect(() => startRef.current?.focus(), []);
    return (
        <Stack gap="sm" p="sm">
            {canFilter && (
                <Switch
                    size="sm"
                    label={m.plateReviewHideUnpocketed()}
                    checked={isPocketedOnly}
                    onChange={(event) =>
                        setIsPocketedOnly(event.currentTarget.checked)
                    }
                />
            )}
            <SimpleGrid minColWidth="14rem" spacing="xs">
                {plates.map(({ plate, part }, i) => {
                    const count = openOnPlate(comments, plate, part).length;
                    return (
                        <Card
                            key={part.id}
                            component="button"
                            ref={i === lastIndex ? startRef : undefined}
                            data-autofocus={i === lastIndex || undefined}
                            withBorder
                            p="xs"
                            ta="start"
                            className={styles.card}
                            onClick={() => open(i)}
                            {...hover(plate.parts)}
                        >
                            <PlatePicture
                                plate={plate}
                                part={part}
                                pose={pose}
                                packs={packs}
                            />
                            <Group
                                gap="xs"
                                justify="space-between"
                                wrap="nowrap"
                            >
                                <Text
                                    size="sm"
                                    fw={FontWeight.SEMI_BOLD}
                                    truncate
                                >
                                    {labelOf(part.entry)}
                                </Text>
                                {count > 0 && (
                                    <Badge circle color={StatusColor.INFO}>
                                        {count}
                                    </Badge>
                                )}
                            </Group>
                            <Text size="xs" c={StatusColor.DIMMED} truncate>
                                {plateSummary(plate, part, scene.units)}
                            </Text>
                        </Card>
                    );
                })}
            </SimpleGrid>
        </Stack>
    );
}
