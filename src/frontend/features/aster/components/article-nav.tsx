import { Box, NavLink, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Link, useParams } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { FontWeight, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { groupArticles, groupName, robotOf } from "../article-groups";
import { useArticleSearch, useArticlesQuery } from "../queries";
import { robotTeamLine } from "../record-values";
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
    const { data } = useArticlesQuery();
    return groupArticles(data?.articles ?? []).map(({ group, articles }) => (
        <div key={group}>
            <Text size="xs" c={StatusColor.DIMMED} fw={FontWeight.SEMI_BOLD}>
                {groupName(group)}
            </Text>
            {articles.map(({ topic, title }) => {
                const robot = robotOf(topic);
                return (
                    <NavLink
                        key={topic}
                        active={topic === open}
                        label={robot?.name ?? title}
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
