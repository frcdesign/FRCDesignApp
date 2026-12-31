import type { Article } from "../../../../skill/src/assembly/articles.ts";

/** Saves an article as the JSON it's kept as, to change and send back. */
export function saveArticleFile(article: Article): void {
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(article, null, 4)], {
            type: "application/json"
        })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${article.title}.json`;
    link.click();
    // The click starts the download before the url is let go
    setTimeout(() => URL.revokeObjectURL(url));
}
