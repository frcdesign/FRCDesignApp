import { Button, Group, Paper, Stack } from "@mantine/core";
import { ArrowDownIcon, ArrowRightIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useRef } from "react";
import {
    isToReview,
    WHOLE_ARTICLE
} from "../../../../../skill/src/assembly/article-marks.ts";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import { useArticleGroups } from "../use-article-groups";
import { type Review, useReviews } from "../use-review";
import { MarkButton } from "./mark-button";
import { ReviewCounts } from "./review-counts";
import styles from "./article-page.module.css";

interface ReviewBarProps {
    review: Review;
}

/** Marks the whole article, and goes through what's still to look at. */
export function ReviewBar(props: ReviewBarProps): ReactNode {
    const { topic, pieces, failure } = props.review;
    const navigate = useNavigate();
    const reviews = useReviews();
    const topics = useArticleGroups().flatMap(({ articles }) =>
        articles.map(({ topic }) => topic)
    );
    /** Where it last went, as the next can be too near the end to scroll to. */
    const lastRef = useRef(-1);
    const isLeft = pieces.some(isToReview);
    const here = topics.indexOf(topic);
    const nextTopic = [
        ...topics.slice(here + 1),
        ...topics.slice(0, here)
    ].find((each) => reviews?.[each]?.some(isToReview));
    const goToNext = () => {
        const isNext = (index: number) => isToReview(pieces[index]);
        const order = [...pieces.keys()];
        const next =
            order.find((index) => index > lastRef.current && isNext(index)) ??
            order.find(isNext);
        if (next === undefined) return;
        lastRef.current = next;
        document
            .querySelector(`[data-piece="${CSS.escape(pieces[next].id)}"]`)
            ?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    return (
        <Paper withBorder shadow="sm" p="xs" className={styles.review}>
            <Stack gap="xs">
                <Group gap="sm" justify="space-between" wrap="wrap">
                    <Group gap="sm">
                        <MarkButton target={WHOLE_ARTICLE} />
                        <ReviewCounts pieces={pieces} />
                    </Group>
                    {isLeft && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            rightSection={<ArrowDownIcon />}
                            onClick={goToNext}
                        >
                            {m.asterReviewNext()}
                        </Button>
                    )}
                    {!isLeft && nextTopic && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            rightSection={<ArrowRightIcon />}
                            onClick={() =>
                                void navigate({
                                    to: "/aster/articles/$topic",
                                    params: { topic: nextTopic }
                                })
                            }
                        >
                            {m.asterReviewNextArticle()}
                        </Button>
                    )}
                </Group>
                {failure && <Callout status={Status.ERROR} text={failure} />}
            </Stack>
        </Paper>
    );
}
