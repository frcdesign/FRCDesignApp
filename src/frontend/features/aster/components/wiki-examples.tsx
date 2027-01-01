import { SimpleGrid } from "@mantine/core";
import { type ReactNode } from "react";
import {
    type ArticleExample,
    ARTICLES
} from "../../../../../skill/src/assembly/articles.ts";
import { Example } from "./article-page";

/** The first example with a model in each of these sections: one that moves, and one that names its parts. */
const SHOWN = [
    { article: ARTICLES.elevator, section: "ways" },
    { article: ARTICLES.gearbox, section: "stages" }
];

const EXAMPLES = SHOWN.flatMap(({ article, section }): ArticleExample[] => {
    const found = article?.sections.find(({ id }) => id === section);
    const all = [
        ...(found?.examples ?? []),
        ...(found?.ways?.flatMap(({ examples }) => examples ?? []) ?? [])
    ];
    return all.filter(({ model }) => model).slice(0, 1);
});

/** Some of the wiki's own examples, to turn and play. */
export default function WikiExamples(): ReactNode {
    return (
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {EXAMPLES.map((example) => (
                <Example key={example.title} example={example} />
            ))}
        </SimpleGrid>
    );
}
