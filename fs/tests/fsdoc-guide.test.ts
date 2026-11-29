/** Tests for fs fsdoc's copy of Onshape's FeatureScript guide (fs/src/cli/fsdoc.ts), on pages written here. */

import { expect, it } from "vitest";
import { BASE, convert, crawl } from "../src/cli/fsdoc.ts";

const PAGE = `<!doctype html><html><head><title>Feature UI</title></head><body>
<div class="fs-sidebar"><a href="index.html">FeatureScript</a><a href="library.html">Library</a>
<a href="tutorials/slot.html">Tutorial</a></div>
<div class="fs-doc-body"><h1>Feature UI</h1>
<p>Call <code>defineFeature</code> with a <em>precondition</em>, as in <a href="syntax.html#if">if</a>
or <a href="https://example.com/x">elsewhere</a>; a * b.</p>
<div class="fs-block-row"><pre><code>export const f = defineFeature(function(context is Context)
    precondition { }
</code></pre></div>
<ul><li>One<li>Two<ol><li>First</li></ol></ul>
<table><tr><th>Name</th><th>Type</th></tr><tr><td>depth</td><td><code>a | b</code></td></tr></table>
<img src="images/dialog.png" alt="Dialog">
</div></body></html>`;

it("convert", () => {
    const [markdown, links] = convert("uispec.html", PAGE);
    expect(markdown.startsWith(`<!-- Copied from ${BASE}uispec.html by \`fs fsdoc\`; don't edit it here. -->\n\n# Feature UI\n`)).toBe(
        true
    );
    expect(markdown).toContain(
        "Call `defineFeature` with a *precondition*, as in [if](syntax.md#if) or [elsewhere](https://example.com/x); a \\* b."
    );
    expect(markdown).toContain("```\nexport const f = defineFeature(function(context is Context)\n    precondition { }\n```");
    expect(markdown).toContain("- One\n- Two\n\n   1. First");
    expect(markdown).toContain("| Name | Type |\n| --- | --- |\n| depth | `a \\| b` |");
    expect(markdown).toContain(`![Dialog](${BASE}images/dialog.png)`);
    // The sidebar isn't copied, but its links are followed; the library's documentation isn't
    expect(markdown).not.toContain("Tutorial");
    expect(links).toEqual(new Set(["index.html", "syntax.html", "tutorials/slot.html"]));
});

it("crawl links pages relative to each other", async () => {
    const pages: Record<string, string> = {
        "index.html": '<div class="fs-doc-body"><a href="tutorials/slot.html">Slot</a></div>',
        "tutorials/slot.html": '<div class="fs-doc-body"><a href="../index.html">Home</a><a href="next.html">Next</a></div>',
        "tutorials/next.html": '<div class="fs-doc-body"><p>Done</p></div>'
    };
    const fetched: string[] = [];
    const copies = await crawl((url) => {
        fetched.push(url);
        return pages[url.slice(BASE.length)]!;
    });
    expect([...copies.keys()].sort()).toEqual(Object.keys(pages).sort());
    expect(fetched.length).toBe(3);
    expect(copies.get("tutorials/slot.html")).toContain("[Home](../index.md)");
    expect(copies.get("tutorials/slot.html")).toContain("[Next](next.md)");
    expect(copies.get("index.html")).toContain("[Slot](tutorials/slot.md)");
});
