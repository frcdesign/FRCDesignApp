import { MantineProvider } from "@mantine/core";
import { modals, ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { QueryClientProvider } from "@tanstack/react-query";
import {
    createMemoryHistory,
    createRootRoute,
    createRouter,
    RouterContextProvider
} from "@tanstack/react-router";
import { type ReactNode, useEffect, useMemo } from "react";
import { UseSource } from "@backend/features/analytics/usage";
import type { Selection } from "@backend/features/configurations/contract";
import { PartFileKind } from "@backend/features/generated-parts/render-contract";
import { LibraryId } from "@backend/features/library/library-id";
import type { FromPreview } from "../../../fs/src/cli/app-preview-data.ts";
import { partFacts, partName } from "../../../fs/src/cli/part-facts.ts";
import { MenuTitle } from "../components/app-title";
import { openAppModal } from "../components/open-app-modal";
import { renderMissing } from "../features/generated-parts/renderer";
import { InsertMenuContent } from "../features/insert/components/insert-menu";
import { insertMenuSize } from "../features/insert/insert-menu-size";
import { LibraryIdOverride } from "../lib/library";
import { queryClient } from "../lib/query-client";
import { createAppTheme, getLibraryColor } from "../theme";
import type { PreviewPart } from "./preview-api";

type Report = (message: FromPreview) => void;

/** The menu reads where it is from the router, which here is nowhere. */
const router = createRouter({
    routeTree: createRootRoute(),
    history: createMemoryHistory()
});

interface PartPreviewProps {
    part: PreviewPart;
    isDark: boolean;
    report: Report;
}

/** The app's insert menu for one part, always open. */
export function PartPreview(props: PartPreviewProps): ReactNode {
    const { part, isDark, report } = props;
    const libraryId = part.studio.isFtc
        ? LibraryId.CONFIG_LIB
        : LibraryId.FRC_DESIGN_LIB;
    const theme = useMemo(
        () => createAppTheme(getLibraryColor(libraryId)),
        [libraryId]
    );

    return (
        <RouterContextProvider router={router as never}>
            <QueryClientProvider client={queryClient}>
                <MantineProvider
                    theme={theme}
                    forceColorScheme={isDark ? "dark" : "light"}
                >
                    <LibraryIdOverride value={libraryId}>
                        <ModalsProvider>
                            <Notifications
                                position="bottom-center"
                                containerWidth="max-content"
                            />
                            <OpenMenu
                                key={part.insertable.id}
                                part={part}
                                report={report}
                            />
                        </ModalsProvider>
                    </LibraryIdOverride>
                </MantineProvider>
            </QueryClientProvider>
        </RouterContextProvider>
    );
}

interface OpenMenuProps {
    part: PreviewPart;
    report: Report;
}

function OpenMenu(props: OpenMenuProps): ReactNode {
    const { part, report } = props;
    useEffect(() => keepMenuOpen(part, report), [part, report]);
    return null;
}

/** What each part's menu was last at, for when it's shown again. */
const lastSelections = new Map<string, Selection>();

/** Opens the menu, and again whenever it closes, until the function returned is called. */
function keepMenuOpen(part: PreviewPart, report: Report): () => void {
    const { insertable, studio } = part;
    const { target } = studio;
    let isShown = true;
    // The menu settles on a selection of its own before anyone chooses one
    let settled: string | undefined;

    const onSelectionChange = (selection: Selection) => {
        lastSelections.set(target, selection);
        const spelled = JSON.stringify(selection);
        settled ??= spelled;
        if (spelled !== settled) {
            settled = "";
            report({ type: "chosen", target, values: selection });
        }
        void reportPart(part, selection, report);
    };

    const open = () => {
        openAppModal({
            title: <MenuTitle name={insertable.name} />,
            size: insertMenuSize(insertable),
            onClose: () => {
                if (isShown) setTimeout(open);
            },
            children: (
                <InsertMenuContent
                    insertable={insertable}
                    initialSelection={
                        lastSelections.get(target) ?? studio.selection
                    }
                    onSelectionChange={onSelectionChange}
                    onDone={() => undefined}
                    source={UseSource.BROWSE}
                />
            )
        });
    };
    open();
    return () => {
        isShown = false;
        modals.closeAll();
    };
}

const facts = new Map<string, FromPreview>();

/** Tells the page what the selection builds, sharing the menu's own render of it. */
async function reportPart(
    part: PreviewPart,
    selection: Selection,
    report: Report
): Promise<void> {
    const { target } = part.studio;
    const key = JSON.stringify([target, selection]);
    let built = facts.get(key);
    if (built === undefined) {
        report({ type: "part", target });
        const files = await renderMissing(part.insertable.id, selection).catch(
            () => undefined
        );
        const json = files?.[PartFileKind.JSON];
        if (json === undefined) return;
        const info = JSON.parse(new TextDecoder().decode(json)) as Record<
            string,
            unknown
        >;
        built = {
            type: "part",
            target,
            part: {
                name: partName(info) ?? part.insertable.name,
                facts: partFacts(info)
            }
        };
        facts.set(key, built);
    }
    if (lastSelections.get(target) === selection) report(built);
}
