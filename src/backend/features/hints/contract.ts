/** Features the app points out until somebody has opened them. A leaf, so the frontend can import it. */
export enum Hint {
    /** Spelled as records already hold them, so nobody who used one sees its dot again. */
    OPENED_AUTO_ASSEMBLY = "opened-auto-assembly",
    OPENED_INSERT_LOCATION = "added-insert-location",
    /** The insert menu's save popover, which a saved part's menu dots until opened. */
    OPENED_SAVE_MENU = "opened-set-default-configuration",
    OPENED_REPORT_ISSUE = "opened-report-issue",
    OPENED_FRCSHAPER = "opened-frcshaper",
    /** Seen once an insert has fastened to picked circular edges, rather than on opening. */
    FASTENED_TO_CIRCULAR_EDGES = "fastened-to-circular-edges",
    /** Seen once the splash screen is answered or closed. Counts only the one that shows the tools. */
    SAW_SPLASH_SCREEN = "saw-tools-splash-screen",
    /** Seen once the page picker is opened, or its pointer answered. */
    OPENED_PAGE_PICKER = "opened-page-picker",
    /** Aster's page in the app, or Aster itself. */
    OPENED_ASTER = "opened-aster",
    /** Seen once the popup about Aster is answered or closed. */
    SAW_ASTER_POPUP = "saw-aster-popup"
}
