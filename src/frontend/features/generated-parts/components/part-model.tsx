import { Box } from "@mantine/core";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { lazy, type ReactNode, Suspense } from "react";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh.ts";
import { AppIcon } from "../../../components/app-icon";
import { IconSize } from "../../../lib/style-constants";
import type { PartViewerProps } from "./part-viewer";
import { type ModelSource, useMeshQuery } from "../queries";

// three.js loads with the first model shown; a chunk that fails to load leaves the thumbnail.
const PartViewer = lazy(() =>
    import("./part-viewer").catch(() => ({
        default: (props: PartViewerProps) => props.fallback
    }))
);

interface PartModelProps {
    mesh: PageMesh;
    width: number;
    height: number;
    /** The thumbnail: shown while the viewer loads, and where it can't run. */
    children: ReactNode;
}

/** A generated part's model in place of its thumbnail, marked as one that turns. */
export function PartModel(props: PartModelProps): ReactNode {
    const { mesh, width, height, children } = props;
    return (
        <Suspense fallback={children}>
            <Box pos="relative" w={width} h={height}>
                <PartViewer
                    mesh={mesh}
                    width={width}
                    height={height}
                    fallback={children}
                />
                <Box
                    pos="absolute"
                    top={0}
                    right={0}
                    display="flex"
                    style={{ pointerEvents: "none" }}
                >
                    <AppIcon
                        icon={ArrowClockwiseIcon}
                        size={IconSize.MEDIUM}
                        weight="bold"
                        color="dimmed"
                    />
                </Box>
            </Box>
        </Suspense>
    );
}

interface PartModelPreviewProps {
    /** Without one, the thumbnail alone. */
    source?: ModelSource;
    width: number;
    height: number;
    /** The thumbnail, shown until the model loads and where it fails. */
    children: ReactNode;
}

/** Loads the part's model, and shows it once it has. */
export function PartModelPreview(props: PartModelPreviewProps): ReactNode {
    const { source, width, height, children } = props;
    const query = useMeshQuery(source);
    if (query.data === undefined) {
        return children;
    }
    return (
        <PartModel mesh={query.data} width={width} height={height}>
            {children}
        </PartModel>
    );
}
