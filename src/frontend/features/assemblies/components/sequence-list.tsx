import { Checkbox, Stack, Text, UnstyledButton } from "@mantine/core";
import type { ReactNode } from "react";
import type { SceneSequence } from "../../../../../skill/src/assembly/scene.ts";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import type { Moved } from "../assembly-stage";
import { posesOf } from "../sequences";
import styles from "./focus-list.module.css";

interface SequenceListProps {
    sequences: SceneSequence[];
    /** The one shown. */
    sequence: SceneSequence;
    /** Whether all but its game piece and what drives it is see-through. */
    isSeeThrough: boolean;
    onSeeThrough: (isSeeThrough: boolean) => void;
    onPick: (sequence: string) => void;
    /** Goes to one of its poses. */
    onPose: (at: Moved) => void;
}

/** What a robot does in order, such as scoring or climbing, and each pose on the way. */
export function SequenceList(props: SequenceListProps): ReactNode {
    const { sequences, sequence, isSeeThrough } = props;
    const { onSeeThrough, onPick, onPose } = props;
    return (
        <Stack gap="sm" px="sm" py="xs">
            <Text fz="sm" c={StatusColor.DIMMED}>
                {m.assemblyViewerSequencesHelp()}
            </Text>
            {sequence.piece && (
                <Checkbox
                    label={m.assemblyViewerSeeThrough()}
                    checked={isSeeThrough}
                    onChange={(event) =>
                        onSeeThrough(event.currentTarget.checked)
                    }
                />
            )}
            {sequences.map((each) => (
                <Stack key={each.name} gap={2}>
                    <UnstyledButton
                        className={styles.row}
                        data-active={each.name === sequence.name || undefined}
                        onClick={() => onPick(each.name)}
                    >
                        <Text fz="sm" fw={FontWeight.SEMI_BOLD} truncate>
                            {each.name}
                        </Text>
                    </UnstyledButton>
                    {each.name === sequence.name &&
                        posesOf(each).map(({ pose, at }, i) => (
                            <UnstyledButton
                                // A pose can be gone back to
                                // eslint-disable-next-line react-x/no-array-index-key
                                key={i}
                                className={styles.row}
                                pl="md"
                                onClick={() => onPose(at)}
                            >
                                <Text fz="sm" truncate>
                                    {pose === "start"
                                        ? m.assemblyViewerPoseStart()
                                        : pose}
                                </Text>
                            </UnstyledButton>
                        ))}
                </Stack>
            ))}
        </Stack>
    );
}
