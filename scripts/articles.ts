/** Lists `articles/` for `articles.ts`, so that adding one changes no file that another adds to. */
import { readdirSync, writeFileSync } from "node:fs";
// Here and not in package.json, a change to which starts the Onshape workflow
import "./check-words.ts";

const FOLDER = new URL("../articles/", import.meta.url);
const OUT = new URL("../skill/src/assembly/articles.gen.ts", import.meta.url);

const ids = readdirSync(FOLDER)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length))
    .sort();
const imports = ids.map(
    (id, i) =>
        `import a${i} from "../../../articles/${id}.json" with { type: "json" };`
);
const entries = ids.map((id, i) => `    "${id}": a${i}`);
writeFileSync(
    OUT,
    `${imports.join("\n")}\n\nexport const ARTICLE_FILES = {\n${entries.join(",\n")}\n};\n`
);
