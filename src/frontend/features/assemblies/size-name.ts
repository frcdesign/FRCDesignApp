import type { SceneSize } from "../../../../skill/src/assembly/scene.ts";
import { m } from "../../paraglide/messages";

/** `uprightLength` as people read it: `Upright length`. */
export function sizeName(name: string): string {
    const words = wordsOf(name);
    return words[0].toUpperCase() + words.slice(1);
}

function wordsOf(name: string): string {
    return name
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/([A-Za-z])(\d)/g, "$1 $2")
        .toLowerCase();
}

/** `max(uprightLength - 11, 20)` as people read it. */
export function formulaName(formula: string): string {
    return formula.replace(/[A-Za-z]\w*/g, wordsOf).replaceAll("*", "×");
}

export function formatSize({ value, unit }: SceneSize): string {
    const text = String(Number(value.toFixed(3)));
    switch (unit) {
        case "in":
            return m.assemblyViewerInches({ value: text });
        case "mm":
            return m.assemblyViewerMillimeters({ value: text });
        case "deg":
            return m.assemblyViewerDegrees({ value: text });
        case "count":
            return text;
    }
}
