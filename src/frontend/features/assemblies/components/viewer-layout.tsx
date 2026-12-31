import { Splitter } from "@mantine/core";
import { type SplitterPaneSize, useLocalStorage } from "@mantine/hooks";
import { CaretRightIcon, CaretUpIcon } from "@phosphor-icons/react";
import {
    type ReactNode,
    type Ref,
    useImperativeHandle,
    useRef,
    useState
} from "react";
import { useIsNarrow } from "../../../lib/layout";
import styles from "./assembly-viewer.module.css";

/** Wide enough for a finger. */
const HANDLE_HEIGHT = 20;
/** Roomier once it's a button that opens the list. */
const CLOSED_HANDLE_HEIGHT = 40;
const DEFAULT_WIDTH = "24rem";
const DEFAULT_HEIGHT = 45;

export interface LayoutHandle {
    /** Opens the list, if it's closed. */
    openList: () => void;
}

interface ViewerLayoutProps {
    ref?: Ref<LayoutHandle>;
    list: ReactNode;
    drawing: ReactNode;
}

/** The list on the drawing's left, or under it on a phone, sized by dragging what's between them. A click there opens it once it's closed. */
export function ViewerLayout(props: ViewerLayoutProps): ReactNode {
    const { list, drawing, ref } = props;
    const isNarrow = useIsNarrow();
    const [width, setWidth] = useLocalStorage<SplitterPaneSize>({
        key: "assembly-viewer-list-width",
        defaultValue: DEFAULT_WIDTH,
        getInitialValueInEffect: false
    });
    const [height, setHeight] = useLocalStorage<number>({
        key: "assembly-viewer-list-height",
        defaultValue: DEFAULT_HEIGHT,
        getInitialValueInEffect: false
    });
    /** While they're being changed, and which way they were divided. */
    const [changing, setChanging] = useState<{
        isNarrow: boolean;
        sizes: SplitterPaneSize[];
    }>();
    /** Whether this press moved it, which makes its end no click. */
    const wasMovedRef = useRef(false);
    /** How large it was before it was closed. */
    const openRef = useRef({
        width: isZero(width) ? DEFAULT_WIDTH : width,
        height: height || DEFAULT_HEIGHT
    });
    const kept = isNarrow ? [100 - height, height] : [width, 100];
    const sizes = changing?.isNarrow === isNarrow ? changing.sizes : kept;

    const isClosed = isZero(sizes[isNarrow ? 1 : 0]);
    const OpenIcon = isNarrow ? CaretUpIcon : CaretRightIcon;

    const keep = (changed: SplitterPaneSize[]) => {
        const size = changed[isNarrow ? 1 : 0];
        if (isNarrow) setHeight(Number(size));
        else setWidth(size);
        if (!isZero(size)) {
            openRef.current = isNarrow
                ? { ...openRef.current, height: Number(size) }
                : { ...openRef.current, width: size };
        }
        setChanging(undefined);
    };
    const change = (sizes: SplitterPaneSize[]) => {
        wasMovedRef.current = true;
        setChanging({ isNarrow, sizes });
    };
    const openList = () => {
        if (!isClosed) return;
        if (isNarrow) setHeight(openRef.current.height);
        else setWidth(openRef.current.width);
    };
    const open = () => {
        if (!wasMovedRef.current) openList();
    };
    useImperativeHandle(ref, () => ({ openList }));

    // By their keys, turning a phone moves them, rather than starting the drawing again
    const listPane = (
        <Splitter.Pane
            key="list"
            defaultSize={isNarrow ? DEFAULT_HEIGHT : DEFAULT_WIDTH}
            min={isNarrow ? 15 : "10rem"}
            max={isNarrow ? 80 : "50%"}
            collapsible
        >
            {list}
        </Splitter.Pane>
    );
    const drawingPane = (
        <Splitter.Pane
            key="drawing"
            defaultSize={isNarrow ? 100 - DEFAULT_HEIGHT : 100}
        >
            {drawing}
        </Splitter.Pane>
    );
    return (
        <Splitter
            className={styles.viewer}
            orientation={isNarrow ? "vertical" : "horizontal"}
            lineSize={
                isNarrow
                    ? isClosed
                        ? CLOSED_HANDLE_HEIGHT
                        : HANDLE_HEIGHT
                    : undefined
            }
            classNames={{ thumb: isClosed ? styles.closed : undefined }}
            handleIcon={isClosed ? <OpenIcon /> : undefined}
            getHandleProps={() => ({
                onPointerDownCapture: () => (wasMovedRef.current = false),
                onClick: open
            })}
            sizes={sizes}
            onSizeChange={change}
            onResizeEnd={(_, sizes) => keep(sizes)}
        >
            {isNarrow ? [drawingPane, listPane] : [listPane, drawingPane]}
        </Splitter>
    );
}

function isZero(size: SplitterPaneSize): boolean {
    return Number.parseFloat(String(size)) === 0;
}
