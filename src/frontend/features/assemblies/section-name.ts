import type { ViewId } from "../../../../skill/src/assembly/view-ids.ts";
import { m } from "../../paraglide/messages";

/** What the sidebar lists. Named in urls, so one is never renamed. */
export const SECTIONS = [
    "instances",
    "views",
    "plates",
    "problems",
    "guidance",
    "comments",
    "history"
] as const;

export type Section = (typeof SECTIONS)[number];

/** Where in the viewer someone is. */
export interface Place {
    view?: ViewId;
    /** The list over the drawing, on a phone. Plate review's is its view. */
    list?: Section;
}

/** Where a view is listed. */
export function sectionOf(view: ViewId | undefined): Section {
    switch (view) {
        case undefined:
            return "instances";
        case "plates":
            return "plates";
        case "running":
        case "mechanisms":
        case "rigging":
        case "sequences":
        case "connections":
        case "sizes":
            return "views";
    }
}

/** Under its icon along the bottom of a phone, where they all have to fit. */
export function shortSectionName(section: Section): string {
    return section === "plates"
        ? m.assemblyViewerPlates()
        : sectionName(section);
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
        case "history":
            return m.assemblyViewerHistory();
    }
}
