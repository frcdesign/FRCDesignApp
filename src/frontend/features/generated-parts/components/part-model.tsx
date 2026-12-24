import { Box, Center, Loader } from "@mantine/core";
import { lazy, type ReactNode, Suspense, useRef } from "react";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh.ts";
import { AppIcon } from "../../../components/app-icon";
import { Rotate3dIcon } from "../../../components/rotate-3d-icon";
import { IconSize } from "../../../lib/style-constants";
import type { PartView, PartViewerProps } from "./part-viewer";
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
    /** The thumbnail: shown where the viewer can't run. */
    children: ReactNode;
    /** Shown while the viewer loads; the thumbnail when omitted. */
    loading?: ReactNode;
    /** Another configuration is loading: a spinner takes the mark's place. */
    isUpdating?: boolean;
    /** Draws across the nearest positioned frame, not just the thumbnail's box. */
    fill?: boolean;
}

function drawsNothing({ primitives, highlights }: PageMesh): boolean {
    return (
        primitives.length === 0 &&
        !highlights?.primitives.length &&
        !highlights?.lines.length
    );
}

/** Where the mark sits in the frame around the model. */
const CORNER = 10;

/**
 * A generated part's model in place of its thumbnail, marked as one that
 * turns. The mark goes in the corner of the nearest positioned frame.
 */
export function PartModel(props: PartModelProps): ReactNode {
    const {
        mesh,
        width,
        height,
        children,
        loading = children,
        isUpdating = false,
        fill
    } = props;
    const viewRef = useRef<PartView>(undefined);
    if (drawsNothing(mesh)) {
        return children;
    }
    return (
        <Suspense fallback={loading}>
            <PartViewer
                mesh={mesh}
                width={width}
                height={height}
                fill={fill}
                viewRef={viewRef}
                fallback={children}
            />
            {isUpdating ? (
                <Loader
                    pos="absolute"
                    bottom={CORNER}
                    right={CORNER}
                    size={IconSize.MEDIUM}
                />
            ) : (
                <Box
                    pos="absolute"
                    bottom={CORNER}
                    right={CORNER}
                    display="flex"
                    style={{ pointerEvents: "none" }}
                >
                    <AppIcon
                        icon={Rotate3dIcon}
                        // A flat ring: its height is half its width.
                        size={IconSize.CONTROL}
                        weight="bold"
                        color="dimmed"
                    />
                </Box>
            )}
        </Suspense>
    );
}

interface PartModelPreviewProps {
    /** Without one, the thumbnail alone. */
    source?: ModelSource;
    width: number;
    height: number;
    /** The thumbnail, shown where the model fails to load. */
    children: ReactNode;
}

const SPINNER_SIZE = 48;

/** The part's model, after a spinner while it loads: a thumbnail between the two would only flash. */
export function PartModelPreview(props: PartModelPreviewProps): ReactNode {
    const { source, width, height, children } = props;
    const query = useMeshQuery(source);
    if (source === undefined || query.isError) {
        return children;
    }
    const spinner = (
        <Center w={width} h={height}>
            <Loader size={SPINNER_SIZE} />
        </Center>
    );
    if (query.data === undefined) {
        return spinner;
    }
    return (
        <PartModel
            mesh={query.data}
            width={width}
            height={height}
            loading={spinner}
        >
            {children}
        </PartModel>
    );
}
