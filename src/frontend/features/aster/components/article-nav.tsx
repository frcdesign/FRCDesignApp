import { Box, NavLink, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { ListChecksIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Link, useParams } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { robotOf } from "../article-groups";
import { useArticleSearch } from "../queries";
import { robotTeamLine } from "../record-values";
import { useArticleGroups } from "../use-article-groups";
import { useReviews } from "../use-review";
import { ReviewState } from "./review-counts";
import { RobotThumbnail } from "./robot-thumbnail";
import styles from "./article-nav.module.css";

/** Every article by what it's about, beside the one that's open. */
export function ArticleNav(): ReactNode {
    return (
        <Box className={styles.nav} p="sm">
            <ArticleSearch>
                <ArticleGroups />
            </ArticleSearch>
        </Box>
    );
}

function ArticleGroups(): ReactNode {
    const { topic: open } = useParams({ strict: false });
    const reviews = useReviews();
    const groups = useArticleGroups().map(({ name, articles }) => (
        <div key={name}>
            <Text size="xs" c={StatusColor.DIMMED} fw={FontWeight.SEMI_BOLD}>
                {name}
            </Text>
            {articles.map(({ topic, title }) => {
                const robot = robotOf(topic);
                return (
                    <NavLink
                        key={topic}
                        active={topic === open}
                        label={robot?.name ?? title}
                        leftSection={robot && <RobotThumbnail topic={topic} />}
                        rightSection={<ReviewState pieces={reviews?.[topic]} />}
                        description={
                            robot && robotTeamLine(undefined, robot.record)
                        }
                        renderRoot={(others) => (
                            <Link
                                to="/aster/articles/$topic"
                                params={{ topic }}
                                {...others}
                            />
                        )}
                    />
                );
            })}
        </div>
    ));
    return (
        <>
            {reviews && (
                <NavLink
                    label={m.asterChecks()}
                    leftSection={<ListChecksIcon />}
                    rightSection={<ReviewState pieces={reviews.checks} />}
                    renderRoot={(others) => (
                        <Link to="/aster/articles/checks" {...others} />
                    )}
                />
            )}
            {groups}
        </>
    );
}

interface ArticleSearchProps {
    /** What's there until something is searched for. */
    children: ReactNode;
}

export function ArticleSearch(props: ArticleSearchProps): ReactNode {
    const [typed, setTyped] = useState("");
    const [query] = useDebouncedValue(typed.trim(), 200);
    return (
        <Stack>
            <TextInput
                type="search"
                placeholder={m.asterArticleSearch()}
                leftSection={<MagnifyingGlassIcon />}
                value={typed}
                onChange={({ currentTarget }) => setTyped(currentTarget.value)}
            />
            {typed.trim() ? <Hits query={query} /> : props.children}
        </Stack>
    );
}

interface HitsProps {
    query: string;
}

function Hits(props: HitsProps): ReactNode {
    const { data, isError } = useArticleSearch(props.query);
    if (isError || data?.hits.length === 0) {
        return (
            <Text c={StatusColor.DIMMED}>
                {isError
                    ? m.asterArticleSearchFailed()
                    : m.asterArticleNoMatches()}
            </Text>
        );
    }
    return (
        <div>
            {data?.hits.map(({ topic, article, section, title }) => (
                <NavLink
                    key={`${topic} ${section}`}
                    label={title}
                    leftSection={
                        robotOf(topic) && <RobotThumbnail topic={topic} />
                    }
                    description={article}
                    renderRoot={(others) => (
                        <Link
                            to="/aster/articles/$topic"
                            params={{ topic }}
                            hash={section}
                            {...others}
                        />
                    )}
                />
            ))}
        </div>
    );
}
