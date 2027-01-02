import { Button, Menu, Text } from "@mantine/core";
import {
    CircleDashedIcon,
    ClockCounterClockwiseIcon,
    EyeIcon,
    XIcon
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { CHECKS_TOPIC } from "@backend/features/aster/checks-contract";
import {
    INTRO_PIECE,
    MARKS,
    type ReviewedPiece,
    WHOLE_ARTICLE
} from "../../../../../skill/src/assembly/article-marks.ts";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { MARK_LOOK, markHelp, markName } from "../mark-look";
import { openSinceMarked } from "../open-since-marked";
import { useOpenReview } from "../use-review";
import { MarkIcon } from "./mark-icon";

interface MarkButtonProps {
    /** A piece, a section with its cards, or `WHOLE_ARTICLE`. */
    target: string;
}

/** Marks some of the article that's open green, yellow or red. Nothing for whoever can't. */
export function MarkButton(props: MarkButtonProps): ReactNode {
    const { target } = props;
    const review = useOpenReview();
    if (!review) return null;
    const { topic, pieces, mark, keep, saving } = review;
    const piece =
        target === WHOLE_ARTICLE
            ? wholeOf(pieces)
            : pieces.find(({ id }) => id === target);
    const marked = piece?.mark;
    return (
        <Menu position="bottom-start">
            <Menu.Target>
                <Button
                    flex="none"
                    size="compact-sm"
                    variant={marked ? "light" : "subtle"}
                    color={
                        marked ? MARK_LOOK[marked].color : StatusColor.NEUTRAL
                    }
                    leftSection={
                        marked ? (
                            <MarkIcon mark={marked} />
                        ) : (
                            <CircleDashedIcon />
                        )
                    }
                    loading={saving === target}
                    data-piece={target}
                >
                    {target === WHOLE_ARTICLE
                        ? m.asterMarkArticle()
                        : labelOf(piece)}
                </Button>
            </Menu.Target>
            <Menu.Dropdown>
                <Menu.Label>{coveredBy(topic, target)}</Menu.Label>
                {piece?.since === "changed" && (
                    <Menu.Item
                        leftSection={<ClockCounterClockwiseIcon />}
                        onClick={() => openSinceMarked(topic, target, keep)}
                    >
                        {m.asterSeeChanges()}
                    </Menu.Item>
                )}
                {piece?.since && (
                    <Menu.Item
                        leftSection={<EyeIcon />}
                        onClick={() => keep(target)}
                    >
                        {m.asterMarkSeen()}
                    </Menu.Item>
                )}
                {MARKS.map((each) => (
                    <Menu.Item
                        key={each}
                        leftSection={<MarkIcon mark={each} />}
                        onClick={() => mark(target, each)}
                    >
                        {markName(each)}
                        <Text size="xs" c={StatusColor.DIMMED}>
                            {markHelp(each)}
                        </Text>
                    </Menu.Item>
                ))}
                {piece?.isOwn && (
                    <Menu.Item
                        leftSection={<XIcon />}
                        onClick={() => mark(target, undefined)}
                    >
                        {m.asterMarkClear()}
                    </Menu.Item>
                )}
            </Menu.Dropdown>
        </Menu>
    );
}

/** The whole article's own mark, which whatever isn't a card and has none of its own shows. */
function wholeOf(pieces: ReviewedPiece[]): ReviewedPiece | undefined {
    const found = pieces.find(
        ({ id, mark, isOwn }) => mark && !isOwn && !id.includes("/")
    );
    return found && { id: WHOLE_ARTICLE, mark: found.mark, isOwn: true };
}

function labelOf(piece: ReviewedPiece | undefined): string {
    if (!piece?.mark) return m.asterMark();
    const mark = markName(piece.mark);
    switch (piece.since) {
        case "changed":
            return m.asterMarkChanged({ mark });
        case "new":
            return m.asterMarkNew({ mark });
        case undefined:
            return mark;
    }
}

function coveredBy(topic: string, target: string): string {
    if (topic === CHECKS_TOPIC) return m.asterMarkCheck();
    if (target === WHOLE_ARTICLE) return m.asterMarkArticle();
    if (target === INTRO_PIECE) return m.asterArticleIntro();
    return target.includes("/") ? m.asterMarkCard() : m.asterMarkSection();
}
