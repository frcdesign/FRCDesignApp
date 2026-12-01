/**
 * Writes index.html, which shows every icon: the named ones by folder, then the numbered ones.
 *
 * Run it after naming or adding icons: `npx tsx fs/onshape_icons/make-index.ts`.
 */

import * as fs from "node:fs";
import { modulePath } from "../src/cli/definitions.ts";
import { comparePaths, dirname, stem } from "../src/util/path.ts";
import { htmlEscape } from "../src/util/text.ts";

const FOLDER = dirname(modulePath(import.meta.url));

const HEAD = `<!doctype html>
<meta charset="utf-8">
<title>Onshape icons</title>
<style>
  body { margin: 16px; font: 11px sans-serif; background: #888; color: #fff; }
  body.light { background: #fff; color: #333; }
  h2 { font-size: 13px; margin: 16px 0 6px; }
  main { display: flex; flex-wrap: wrap; gap: 2px; }
  figure { margin: 0; width: 64px; height: 64px; display: flex; flex-direction: column; align-items: center;
    justify-content: center; border: 1px solid rgba(0, 0, 0, 0.15); }
  figure.named { width: 112px; }
  figcaption { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  img { max-width: 48px; max-height: 40px; min-width: 16px; }
</style>
<label><input type="checkbox" onchange="document.body.classList.toggle('light', this.checked)"> White background</label>
`;

/** @param source The icon's path relative to this folder. */
export function figure(source: string, caption: string, named: boolean): string {
    return (
        `<figure${named ? ' class="named"' : ""}><img src="${htmlEscape(source)}" alt="">` +
        `<figcaption title="${htmlEscape(caption)}">${htmlEscape(caption)}</figcaption></figure>`
    );
}

/** The index of the icons in `folder`: each subfolder's, then the numbered `svg-<n>.svg` ones beside them. */
export function makeIndex(folder: string): string {
    const entries = fs.readdirSync(folder, { withFileTypes: true });
    const parts = [HEAD];
    const folders = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(comparePaths);
    for (const name of folders) {
        parts.push(`<h2>${htmlEscape(name)}/</h2>\n<main>\n`);
        const icons = fs
            .readdirSync(`${folder}/${name}`, { withFileTypes: true })
            .filter((entry) => entry.isFile() && entry.name.endsWith(".svg"))
            .map((entry) => entry.name)
            .sort(comparePaths);
        parts.push(...icons.map((icon) => figure(`${name}/${icon}`, stem(icon), true) + "\n"));
        parts.push("</main>\n");
    }
    const numbered = entries
        .filter((entry) => entry.isFile() && /^svg-.*\.svg$/.test(entry.name))
        .map((entry) => entry.name)
        .sort((a, b) => Number(stem(a).replace(/\D/g, "")) - Number(stem(b).replace(/\D/g, "")));
    parts.push("<h2>Unnamed</h2>\n<main>\n");
    parts.push(...numbered.map((icon) => figure(icon, stem(icon).replace(/^svg-/, ""), false) + "\n"));
    parts.push("</main>\n");
    return parts.join("");
}

const script = process.argv[1]?.replaceAll("\\", "/");
if (script && /\/make-index\.ts$/.test(script)) fs.writeFileSync(`${FOLDER}/index.html`, makeIndex(FOLDER));
