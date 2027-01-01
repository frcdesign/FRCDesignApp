import { Code, Text } from "@mantine/core";
import { Fragment, type ReactNode } from "react";
import { AppLink } from "../../../components/app-link";

interface ArticleTextProps {
    /** Draws a link to one of the app's own pages. @default as any other */
    renderOwnLink?: (url: string, words: string) => ReactNode;
    /** Can hold `[words](url)`, and code between backticks. */
    children: string;
    /** Where the app is, for links to its own pages. @default this page's */
    appUrl?: string;
    /** Draws the words between links, from where they start in the whole text. */
    renderWords?: (start: number, words: string) => ReactNode;
    /** In another text, such as a title, whose size it takes. */
    isInline?: boolean;
}

const LINK_OR_CODE = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;

/** An article's own words, with their links. */
export function ArticleText(props: ArticleTextProps): ReactNode {
    const { children, appUrl = "", renderOwnLink, isInline } = props;
    const { renderWords = (_, words) => words } = props;
    const pieces: ReactNode[] = [];
    let from = 0;
    for (const found of children.matchAll(LINK_OR_CODE)) {
        const [whole, words, url, code] = found;
        pieces.push(renderWords(from, children.slice(from, found.index)));
        pieces.push(
            code ? (
                <Code>{code}</Code>
            ) : renderOwnLink && url.startsWith("/") ? (
                renderOwnLink(url, words)
            ) : (
                <AppLink
                    href={url.startsWith("/") ? appUrl + url : url}
                    inherit
                >
                    {words}
                </AppLink>
            )
        );
        from = found.index + whole.length;
    }
    pieces.push(renderWords(from, children.slice(from)));
    return (
        <Text inherit={isInline} span={isInline}>
            {pieces.map((piece, i) => (
                <Fragment key={i}>{piece}</Fragment>
            ))}
        </Text>
    );
}
