import { Code, Text } from "@mantine/core";
import { Fragment, type ReactNode } from "react";
import { AppLink } from "../../../components/app-link";

interface ArticleTextProps {
    /** Can hold `[words](url)`, and code between backticks. */
    children: string;
    /** Where the app is, for links to its own pages. @default this page's */
    appUrl?: string;
}

const LINK_OR_CODE = /\[([^\]]+)\]\(([^)]+)\)|`([^`]+)`/g;

/** An article's own words, with their links. */
export function ArticleText(props: ArticleTextProps): ReactNode {
    const { children, appUrl = "" } = props;
    const pieces: ReactNode[] = [];
    let from = 0;
    for (const found of children.matchAll(LINK_OR_CODE)) {
        const [whole, words, url, code] = found;
        pieces.push(children.slice(from, found.index));
        pieces.push(
            code ? (
                <Code>{code}</Code>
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
    pieces.push(children.slice(from));
    return (
        <Text>
            {pieces.map((piece, i) => (
                <Fragment key={i}>{piece}</Fragment>
            ))}
        </Text>
    );
}
