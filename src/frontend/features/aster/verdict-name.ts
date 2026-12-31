import type { Verdict } from "../../../../skill/src/assembly/articles.ts";
import { m } from "../../paraglide/messages";

export function verdictName(verdict: Verdict): string {
    switch (verdict) {
        case "do":
            return m.asterArticleDo();
        case "dont":
            return m.asterArticleDont();
        case "maybe":
            return m.asterArticleMaybe();
    }
}
