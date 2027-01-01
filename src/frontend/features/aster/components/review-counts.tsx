import { Group, Text } from "@mantine/core";
import { CircleDashedIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import {
    isToReview,
    MARKS,
    type ReviewedPiece
} from "../../../../../skill/src/assembly/article-marks.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { MarkIcon } from "./mark-icon";

interface ReviewCountsProps {
    /** Absent for whoever can't review them. */
    pieces: ReviewedPiece[] | undefined;
}

/** How many sections and cards have each mark, and how many are still to look at. */
export function ReviewCounts(props: ReviewCountsProps): ReactNode {
    const { pieces } = props;
    if (!pieces) return null;
    const left = pieces.filter(isToReview).length;
    const marked = MARKS.map((mark) => ({
        mark,
        count: pieces.filter((each) => each.mark === mark && !isToReview(each))
            .length
    }));
    return (
        <Group gap="sm">
            {marked.map(
                ({ mark, count }) =>
                    count > 0 && (
                        <Group key={mark} gap={4}>
                            <MarkIcon mark={mark} />
                            <Text size="sm">{count}</Text>
                        </Group>
                    )
            )}
            {left > 0 && (
                <Text size="sm" c={StatusColor.DIMMED}>
                    {m.asterReviewLeft({ count: left })}
                </Text>
            )}
        </Group>
    );
}

/** An article at a glance: how many are still to look at, or its worst mark once none are. */
export function ReviewState(props: ReviewCountsProps): ReactNode {
    const { pieces } = props;
    if (!pieces) return null;
    const left = pieces.filter(isToReview).length;
    const worst = MARKS.findLast((each) =>
        pieces.some(({ mark }) => mark === each)
    );
    if (!left) return worst && <MarkIcon mark={worst} />;
    return (
        <Group gap={4} wrap="nowrap" c={StatusColor.DIMMED}>
            <CircleDashedIcon />
            <Text size="xs">{left}</Text>
        </Group>
    );
}
