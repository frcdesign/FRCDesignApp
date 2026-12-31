import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import { m } from "../../paraglide/messages";

/** What the sidebar lists. */
export type Section =
    | "instances"
    | "views"
    | "plates"
    | "problems"
    | "guidance"
    | "comments";

/** Where a view is listed. */
export function sectionOf(view: ViewId | undefined): Section {
    switch (view) {
        case undefined:
            return "instances";
        case "plates":
            return "plates";
        case "mechanisms":
        case "rigging":
        case "connections":
            return "views";
    }
}

export function sectionName(section: Section): string {
    switch (section) {
        case "instances":
            return m.assemblyViewerInstances();
        case "views":
            return m.assemblyViewerViews();
        case "plates":
            return m.assemblyViewerPlateReview();
        case "problems":
            return m.assemblyViewerProblems();
        case "guidance":
            return m.assemblyViewerGuidance();
        case "comments":
            return m.assemblyViewerComments();
    }
}
