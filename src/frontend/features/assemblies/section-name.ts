import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import { m } from "../../paraglide/messages";

/** What the sidebar lists. A view is also what's drawn. */
export type Section = "instances" | ViewId | Note;

/** What's said of the assembly, whichever view is drawn. */
type Note = "problems" | "guidance" | "comments";

export function isNote(value: string): value is Note {
    return value === "problems" || value === "guidance" || value === "comments";
}

export function sectionName(section: Section): string {
    switch (section) {
        case "instances":
            return m.assemblyViewerInstances();
        case "mechanisms":
            return m.assemblyViewerMechanisms();
        case "rigging":
            return m.assemblyViewerRigging();
        case "plates":
            return m.assemblyViewerPlates();
        case "problems":
            return m.assemblyViewerProblems();
        case "guidance":
            return m.assemblyViewerGuidance();
        case "comments":
            return m.assemblyViewerComments();
    }
}
