import { Splitter } from "@mantine/core";
import { type SplitterPaneSize, useLocalStorage } from "@mantine/hooks";
import { CaretRightIcon } from "@phosphor-icons/react";
import {
    type ReactNode,
    type Ref,
    useImperativeHandle,
    useRef,
    useState
} from "react";
import { useIsNarrow } from "../../../lib/layout";
import styles from "./assembly-viewer.module.css";

const DEFAULT_WIDTH = "24rem";
const ALL_DRAWING = [100, 0];
const HALVES = [55, 45];

export interface LayoutHandle {
    /** Opens the list, if it's closed beside the drawing. */
    openList: () => void;
}

/** How a phone held upright shows the list: over the drawing, under it, or not at all. */
export type PhoneList = "over" | "under" | undefined;

interface ViewerLayoutProps {
    ref?: Ref<LayoutHandle>;
    list: ReactNode;
    drawing: ReactNode;
    phoneList: PhoneList;
    /** Above and below both, on a phone. */
    top?: ReactNode;
    bottom?: ReactNode;
}

/** The list on the drawing's left, sized by dragging what's between them. A click there opens it once it's closed. A phone shows one at a time. */
export function ViewerLayout(props: ViewerLayoutProps): ReactNode {
    const { list, drawing, phoneList, top, bottom, ref } = props;
    const isNarrow = useIsNarrow();
    const [width, setWidth] = useLocalStorage<SplitterPaneSize>({
        key: "assembly-viewer-list-width",
        defaultValue: DEFAULT_WIDTH,
        getInitialValueInEffect: false
    });
    /** While they're being changed. */
    const [changing, setChanging] = useState<SplitterPaneSize[]>();
    /** Whether this press moved it, which makes its end no click. */
    const wasMovedRef = useRef(false);
    /** How wide it was before it was closed. */
    const openRef = useRef(isZero(width) ? DEFAULT_WIDTH : width);
    const wideSizes = changing ?? [width, 100];
    const isClosed = !isNarrow && isZero(wideSizes[0]);
    const isUnder = phoneList === "under";

    const keep = ([size]: SplitterPaneSize[]) => {
        setWidth(size);
        if (!isZero(size)) openRef.current = size;
        setChanging(undefined);
    };
    const change = (sizes: SplitterPaneSize[]) => {
        wasMovedRef.current = true;
        setChanging(sizes);
    };
    const openList = () => {
        if (isClosed) setWidth(openRef.current);
    };
    const open = () => {
        if (!wasMovedRef.current) openList();
    };
    useImperativeHandle(ref, () => ({ openList }));

    // By their keys, turning a phone moves them, rather than starting the drawing again
    const listPane = isNarrow ? (
        <Splitter.Pane
            key="list"
            defaultSize={0}
            className={isUnder ? undefined : styles.over}
            data-open={phoneList !== undefined || undefined}
            // A pane of no size is, though this one is over the drawing
            inert={phoneList === undefined}
        >
            {list}
        </Splitter.Pane>
    ) : (
        <Splitter.Pane
            key="list"
            defaultSize={DEFAULT_WIDTH}
            min="14rem"
            max="50%"
            collapsible
        >
            {list}
        </Splitter.Pane>
    );
    const drawingPane = (
        <Splitter.Pane key="drawing" defaultSize={100}>
            {drawing}
        </Splitter.Pane>
    );
    return (
        <div className={styles.viewer}>
            {top}
            <Splitter
                key="panes"
                className={styles.panes}
                orientation={isNarrow ? "vertical" : "horizontal"}
                lineSize={isNarrow ? 0 : undefined}
                classNames={{ thumb: isClosed ? styles.closed : undefined }}
                handleIcon={isClosed ? <CaretRightIcon /> : undefined}
                getHandleProps={() => ({
                    style: isNarrow ? { display: "none" } : undefined,
                    onPointerDownCapture: () => (wasMovedRef.current = false),
                    onClick: open
                })}
                sizes={isNarrow ? (isUnder ? HALVES : ALL_DRAWING) : wideSizes}
                onSizeChange={change}
                onResizeEnd={(_, sizes) => keep(sizes)}
            >
                {isNarrow ? [drawingPane, listPane] : [listPane, drawingPane]}
            </Splitter>
            {bottom}
        </div>
    );
}

function isZero(size: SplitterPaneSize): boolean {
    return Number.parseFloat(String(size)) === 0;
}
