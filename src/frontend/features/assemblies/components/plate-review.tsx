import {
    Badge,
    Card,
    Group,
    Modal,
    ScrollArea,
    SimpleGrid,
    Switch,
    Text
} from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Packs } from "../assembly-stage";
import type { CommentStore } from "../comments";
import { EMPTY_DRAFT, type PlateDraft } from "../plate-draft";
import { plateSummary } from "../plate-summary";
import { isPocketed, type Plate } from "../plates";
import { PlatePage } from "./plate-page";
import { PlatePicture } from "./plate-picture";
import styles from "./plate-review.module.css";

interface PlateReviewProps {
    scene: AssemblyScene;
    packs?: Packs;
    /** In the order they're gone through. */
    plates: Plate[];
    pose: string;
    /** None where comments can't be kept. */
    comments?: CommentStore;
    /** Shows a plate's copies where they are on the robot. */
    onShow: (names: string[]) => void;
    onClose: () => void;
}

/** Every plate of a robot, to go through one by one and comment on. */
export function PlateReview(props: PlateReviewProps): ReactNode {
    const { scene, packs, pose, comments, onShow, onClose } = props;
    const [isPocketedOnly, setIsPocketedOnly] = useLocalStorage({
        key: "plate-review-pocketed-only",
        defaultValue: false,
        getInitialValueInEffect: false
    });
    const pocketed = props.plates.filter(isPocketed);
    // A robot published before that was measured has none to tell apart
    const canFilter =
        pocketed.length > 0 && pocketed.length < props.plates.length;
    const plates = canFilter && isPocketedOnly ? pocketed : props.plates;
    /** By its first copy, which is what's kept if the robot changes meanwhile. */
    const [openId, setOpenId] = useState<string>();
    /** The one last open, to go on from. */
    const [lastId, setLastId] = useState<string>();
    /** What's written and not sent, by plate. */
    const [drafts, setDrafts] = useState<Record<string, PlateDraft>>({});
    const byId = useMemo(
        () => new Map(scene.parts.map((part) => [part.id, part])),
        [scene]
    );
    const partOf = ({ parts }: Plate) => byId.get(parts[0])!;
    const index = plates.findIndex(({ parts }) => parts[0] === openId);
    const plate = plates.at(index);
    const isOpen = index >= 0 && plate !== undefined;

    const open = (next: number) => {
        const id = plates.at(next)?.parts[0];
        // Past the last is back to all of them
        setOpenId(next < plates.length ? id : undefined);
        if (id) setLastId(id);
    };

    return (
        <Modal
            opened
            onClose={onClose}
            title={
                <Group gap="lg">
                    {m.assemblyViewerReviewPlates()}
                    {canFilter && !isOpen && (
                        <Switch
                            size="sm"
                            label={m.plateReviewHideUnpocketed()}
                            checked={isPocketedOnly}
                            onChange={(event) =>
                                setIsPocketedOnly(event.currentTarget.checked)
                            }
                        />
                    )}
                </Group>
            }
            fullScreen
            // One that's open goes back to all of them
            closeOnEscape={!isOpen}
            padding={0}
            classNames={{ content: styles.content, body: styles.body }}
            styles={{ header: { padding: "var(--mantine-spacing-sm)" } }}
        >
            {isOpen ? (
                <PlatePage
                    scene={scene}
                    packs={packs}
                    plate={plate}
                    part={partOf(plate)}
                    pose={pose}
                    number={index + 1}
                    total={plates.length}
                    comments={comments}
                    said={openOn(comments, plate, partOf(plate))}
                    draft={drafts[openId!] ?? EMPTY_DRAFT}
                    onDraft={(change) =>
                        setDrafts((all) => ({
                            ...all,
                            [openId!]: change(all[openId!] ?? EMPTY_DRAFT)
                        }))
                    }
                    onGo={open}
                    onShow={onShow}
                    onBack={() => setOpenId(undefined)}
                />
            ) : (
                <PlateGrid
                    scene={scene}
                    packs={packs}
                    plates={plates}
                    partOf={partOf}
                    pose={pose}
                    comments={comments}
                    startsAt={Math.max(
                        plates.findIndex(({ parts }) => parts[0] === lastId),
                        0
                    )}
                    onOpen={open}
                />
            )}
        </Modal>
    );
}

interface PlateGridProps extends Pick<
    PlateReviewProps,
    "scene" | "packs" | "plates" | "pose" | "comments"
> {
    /** The copy that stands for them all. */
    partOf: (plate: Plate) => ScenePart;
    /** The one that Enter opens, by its index. */
    startsAt: number;
    onOpen: (index: number) => void;
}

function PlateGrid(props: PlateGridProps): ReactNode {
    const { scene, packs, plates, partOf, pose, comments } = props;
    const { startsAt, onOpen } = props;
    const startRef = useRef<HTMLButtonElement>(null);
    useEffect(() => startRef.current?.focus(), []);
    return (
        <ScrollArea h="100%">
            <SimpleGrid minColWidth="20rem" spacing="sm" p="sm">
                {plates.map((plate, i) => {
                    const part = partOf(plate);
                    const count = openOn(comments, plate, part).length;
                    return (
                        <Card
                            key={part.id}
                            component="button"
                            ref={i === startsAt ? startRef : undefined}
                            data-autofocus={i === startsAt || undefined}
                            withBorder
                            p="xs"
                            ta="start"
                            className={styles.card}
                            onClick={() => onOpen(i)}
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
        </ScrollArea>
    );
}

/** The open comments that name a plate, rather than an assembly it's in. */
function openOn(
    store: CommentStore | undefined,
    { parts }: Plate,
    { entry }: ScenePart
): PlacedComment[] {
    const names = new Set([...parts, entry]);
    return (store?.comments ?? []).filter(
        (comment) =>
            comment.status === "open" &&
            comment.parts.some((name) => names.has(name))
    );
}
