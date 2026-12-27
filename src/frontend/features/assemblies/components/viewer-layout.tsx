import { Splitter } from "@mantine/core";
import { type SplitterPaneSize, useLocalStorage } from "@mantine/hooks";
import { type ReactNode, useState } from "react";
import { useIsNarrow } from "../../../lib/layout";
import styles from "./assembly-viewer.module.css";

/** Wide enough for a finger. */
const HANDLE_HEIGHT = 20;

interface ViewerLayoutProps {
    list: ReactNode;
    drawing: ReactNode;
}

/** The list on the drawing's left, or under it on a phone, sized by dragging what's between them. */
export function ViewerLayout(props: ViewerLayoutProps): ReactNode {
    const { list, drawing } = props;
    const isNarrow = useIsNarrow();
    const [width, setWidth] = useLocalStorage<SplitterPaneSize>({
        key: "assembly-viewer-list-width",
        defaultValue: "24rem",
        getInitialValueInEffect: false
    });
    const [height, setHeight] = useLocalStorage<number>({
        key: "assembly-viewer-list-height",
        defaultValue: 45,
        getInitialValueInEffect: false
    });
    /** While they're being changed, and which way they were divided. */
    const [changing, setChanging] = useState<{
        isNarrow: boolean;
        sizes: SplitterPaneSize[];
    }>();
    const kept = isNarrow ? [100 - height, height] : [width, 100];
    const sizes = changing?.isNarrow === isNarrow ? changing.sizes : kept;

    const keep = (changed: SplitterPaneSize[]) => {
        if (isNarrow) setHeight(Number(changed[1]));
        else setWidth(changed[0]);
        setChanging(undefined);
    };

    // By their keys, turning a phone moves them, rather than starting the drawing again
    const listPane = (
        <Splitter.Pane
            key="list"
            defaultSize={isNarrow ? 45 : "24rem"}
            min={isNarrow ? 15 : "10rem"}
            max={isNarrow ? 80 : "50%"}
            collapsible
        >
            {list}
        </Splitter.Pane>
    );
    const drawingPane = (
        <Splitter.Pane key="drawing" defaultSize={isNarrow ? 55 : 100}>
            {drawing}
        </Splitter.Pane>
    );
    return (
        <Splitter
            className={styles.viewer}
            orientation={isNarrow ? "vertical" : "horizontal"}
            lineSize={isNarrow ? HANDLE_HEIGHT : undefined}
            sizes={sizes}
            onSizeChange={(sizes) => setChanging({ isNarrow, sizes })}
            onResizeEnd={(_, sizes) => keep(sizes)}
        >
            {isNarrow ? [drawingPane, listPane] : [listPane, drawingPane]}
        </Splitter>
    );
}
