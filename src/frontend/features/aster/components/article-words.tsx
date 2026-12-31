import { Image, Stack, Text } from "@mantine/core";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { ArticleSection } from "../../../../../skill/src/assembly/articles.ts";
import { AppHoverCard } from "../../../components/app-hover-card";
import { FontWeight, RENDER_BACKGROUND } from "../../../lib/style-constants";
import { ArticleText } from "../../assemblies/components/article-text";
import {
    type ArticleComponent,
    type Mention,
    mentionsIn
} from "../article-components";
import { useComponentPicture } from "../queries";
import styles from "./article-words.module.css";

const Mentions = createContext<Map<string, Mention[]>>(new Map());

interface SectionMentionsProps {
    section: ArticleSection;
    children: ReactNode;
}

/** Has a section's words show the first of each component they name. */
export function SectionMentions(props: SectionMentionsProps): ReactNode {
    const { section, children } = props;
    const mentions = useMemo(() => mentionsIn(section), [section]);
    return <Mentions value={mentions}>{children}</Mentions>;
}

interface ArticleWordsProps {
    children: string;
}

/** `ArticleText`, with a card on each component that its section names here first. */
export function ArticleWords(props: ArticleWordsProps): ReactNode {
    const mentions = useContext(Mentions).get(props.children) ?? [];
    const withCards = (from: number, words: string): ReactNode[] => {
        const pieces: ReactNode[] = [];
        let at = from;
        for (const { component, start, end } of mentions) {
            if (start < from || end > from + words.length) continue;
            pieces.push(words.slice(at - from, start - from));
            pieces.push(
                <ComponentCard key={component.id} component={component}>
                    {words.slice(start - from, end - from)}
                </ComponentCard>
            );
            at = end;
        }
        pieces.push(words.slice(at - from));
        return pieces;
    };
    return <ArticleText renderWords={withCards}>{props.children}</ArticleText>;
}

interface ComponentCardProps {
    component: ArticleComponent;
    children: string;
}

function ComponentCard(props: ComponentCardProps): ReactNode {
    const { component, children } = props;
    return (
        <AppHoverCard
            padding="sm"
            target={<span className={styles.component}>{children}</span>}
        >
            <ComponentDetails component={component} />
        </AppHoverCard>
    );
}

interface ComponentDetailsProps {
    component: ArticleComponent;
}

function ComponentDetails(props: ComponentDetailsProps): ReactNode {
    const { id, title, text } = props.component;
    const picture = useComponentPicture(id);
    return (
        <Stack gap="xs" w={240}>
            {picture && (
                <Image
                    src={picture}
                    h={140}
                    fit="contain"
                    bg={RENDER_BACKGROUND}
                    bdrs="sm"
                />
            )}
            <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
            <Text size="sm">{text}</Text>
        </Stack>
    );
}
