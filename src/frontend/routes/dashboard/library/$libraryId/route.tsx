import { createFileRoute, Outlet } from "@tanstack/react-router";
import { type ReactNode } from "react";
import { parseLibraryId } from "../../../../lib/library";
import { ensureLibraryVersion } from "../../../../features/library/queries";

export const Route = createFileRoute("/dashboard/library/$libraryId")({
    component: LibraryLayout,
    params: {
        parse: ({ libraryId }) => ({ libraryId: parseLibraryId(libraryId) }),
        stringify: ({ libraryId }) => ({ libraryId })
    },
    // Awaited, so version-keyed queries don't fetch at zero first.
    loader: ({ params }) => ensureLibraryVersion(params.libraryId)
});

function LibraryLayout(): ReactNode {
    return <Outlet />;
}
