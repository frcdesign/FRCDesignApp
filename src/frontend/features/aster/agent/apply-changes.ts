import type { FileChange } from "@backend/features/aster/jobs-contract";
import { PartsError } from "../../../../../skill/src/library.ts";

/** A robot's files with an agent's changes, made in order. */
export function applyChanges(
    files: Readonly<Record<string, string>>,
    changes: readonly FileChange[]
): Map<string, string> {
    const changed = new Map(Object.entries(files));
    for (const { path, content, edits = [], isDeleted } of changes) {
        if (isDeleted) {
            changed.delete(path);
            continue;
        }
        let text = content ?? changed.get(path);
        if (text === undefined) {
            throw new PartsError(
                `The robot has no ${path}. Give its content to add it`
            );
        }
        for (const edit of edits) {
            const count = text.split(edit.old).length - 1;
            if (count !== 1) {
                throw new PartsError(
                    `${path}: ${JSON.stringify(edit.old.slice(0, 80))} is in it ${count} times, not once`
                );
            }
            // Not a pattern for what's put in, as a plain string would be
            text = text.replace(edit.old, () => edit.new);
        }
        changed.set(path, text);
    }
    return changed;
}
