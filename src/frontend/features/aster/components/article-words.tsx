import { Image, Stack, Text, useMantineTheme } from "@mantine/core";
import {
    createContext,
    Fragment,
    type ReactNode,
    useContext,
    useMemo
} from "react";
import type {
    ArticleLabel,
    ArticleSection
} from "../../../../../skill/src/assembly/articles.ts";
import { AppHoverCard } from "../../../components/app-hover-card";
import { FontWeight } from "../../../lib/style-constants";
import { ArticleText } from "../../assemblies/components/article-text";
import { labelColor } from "../../assemblies/example-focus";
import {
    type ArticleComponent,
    type Mention,
    mentionsIn,
    mentionsInTexts,
    withLabels
} from "../article-components";
import { pointingAt } from "../pointing";
import { useComponentPicture } from "../queries";
import { PartModel } from "./example-model";
import { WikiLink } from "./wiki-link";
import styles from "./article-words.module.css";

const NONE: Mention[] = [];
const COMPONENTS_ID = "component-lessons";
/** Lighter than what's drawn, to read on the page. */
const TEXT_SHADE = 4;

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

/** What an example picks out, which its own words point at. */
interface Pointing {
    labels: ArticleLabel[];
    pointed?: ArticleLabel;
    onPoint: (label: ArticleLabel | undefined) => void;
}

const Pointed = createContext<Pointing | undefined>(undefined);

interface PointingProviderProps {
    value: Pointing | undefined;
    children: ReactNode;
}

/** Lets the words inside point at what an example picks out. */
export function PointingProvider(props: PointingProviderProps): ReactNode {
    const { value, children } = props;
    return <Pointed value={value}>{children}</Pointed>;
}

interface ArticleWordsProps {
    /** In a title, whose size it takes. */
    isInline?: boolean;
    children: string;
}

/** `ArticleText`, with a card on each component that its section names here first, and an example's labels in their colors. */
export function ArticleWords(props: ArticleWordsProps): ReactNode {
    const { children, isInline } = props;
    const mentions = useContext(Mentions).get(children) ?? NONE;
    const pointing = useContext(Pointed);
    const marks = useMemo(
        () => withLabels(children, mentions, pointing?.labels ?? []),
        [children, mentions, pointing?.labels]
    );
    const withCards = (from: number, words: string) =>
        withMarks(
            words,
            marks,
            (mark, named) =>
                "component" in mark ? (
                    <ComponentCard component={mark.component}>
                        {named}
                    </ComponentCard>
                ) : (
                    <LabeledWords label={mark.label} pointing={pointing!}>
                        {named}
                    </LabeledWords>
                ),
            from
        );
    return (
        <ArticleText
            isInline={isInline}
            renderWords={withCards}
            renderOwnLink={(url, words) => (
                <WikiLink href={url}>{words}</WikiLink>
            )}
        >
            {children}
        </ArticleText>
    );
}

interface LabeledWordsProps {
    label: ArticleLabel;
    pointing: Pointing;
    children: string;
}

function LabeledWords(props: LabeledWordsProps): ReactNode {
    const { label, pointing, children } = props;
    const { labels, pointed, onPoint } = pointing;
    const { colors } = useMantineTheme();
    const color = labelColor(
        labels.indexOf(label),
        (name) => colors[name][TEXT_SHADE]
    );
    return (
        <span
            className={styles.labeled}
            style={{ color }}
            {...pointingAt(label, onPoint, pointed === label)}
        >
            {children}
        </span>
    );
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
            interactive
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
    const { id, parts = [id], title, text } = props.component;
    const picture = useComponentPicture(id);
    return (
        <Stack gap="xs" w={280}>
            <PartModel
                robot={COMPONENTS_ID}
                parts={parts}
                fallback={<Image src={picture} h="100%" fit="contain" />}
                className={styles.model}
            />
            <Text fw={FontWeight.SEMI_BOLD}>{title}</Text>
            <Text size="sm">{text}</Text>
        </Stack>
    );
}

interface WordsWithCardsProps {
    children: string;
}

/** Plain text, such as Claude's replies, with a card on each part where the text first names it. */
export function WordsWithCards(props: WordsWithCardsProps): ReactNode {
    const { children } = props;
    const mentions = useMemo(
        () => mentionsInTexts([children]).get(children) ?? NONE,
        [children]
    );
    return withMarks(children, mentions, ({ component }, words) => (
        <ComponentCard component={component}>{words}</ComponentCard>
    ));
}

/** Words with some of them drawn another way. `from` is where they start in what the marks are places in. */
function withMarks<Mark extends { start: number; end: number }>(
    words: string,
    marks: readonly Mark[],
    draw: (mark: Mark, words: string) => ReactNode,
    from = 0
): ReactNode[] {
    const pieces: ReactNode[] = [];
    let at = from;
    for (const mark of marks) {
        const { start, end } = mark;
        if (start < from || end > from + words.length) continue;
        pieces.push(words.slice(at - from, start - from));
        pieces.push(draw(mark, words.slice(start - from, end - from)));
        at = end;
    }
    pieces.push(words.slice(at - from));
    return pieces.map((piece, i) => <Fragment key={i}>{piece}</Fragment>);
}
