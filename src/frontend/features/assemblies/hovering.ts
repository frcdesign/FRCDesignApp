import {
    createContext,
    type PointerEvent,
    use,
    useEffect,
    useRef,
    useSyncExternalStore
} from "react";
import type { ScenePart } from "../../../../skill/src/assembly/scene.ts";
import { partsOf } from "./comments";

const NONE: ReadonlySet<string> = new Set();

/** The parts under the pointer, wherever it is. It's no React state, since the whole viewer would render at each. */
export class Hovering {
    private ids = NONE;
    private readonly listeners = new Set<() => void>();

    get = (): ReadonlySet<string> => this.ids;

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    enter(ids: ReadonlySet<string>): void {
        if (ids.size === 0 && this.ids.size === 0) return;
        this.ids = ids;
        this.listeners.forEach((listener) => listener());
    }

    /** Unless something else was entered since. */
    leave(ids: ReadonlySet<string>): void {
        if (ids === this.ids) this.enter(NONE);
    }
}

interface HoverContextValue {
    hovering: Hovering;
    /** Those it can be over. */
    parts: readonly ScenePart[];
}

export const HoverContext = createContext<HoverContextValue | undefined>(
    undefined
);

/** Worked out only once it's hovered, as a function. */
type Names = readonly string[] | (() => readonly string[]);

interface HoverProps {
    onPointerEnter: (event: PointerEvent<Element>) => void;
    onPointerLeave: () => void;
}

/** Props for whatever stands for some parts, by the names `partsOf` takes, to highlight them while the pointer is on it. */
export function useHover(): (names: Names) => HoverProps {
    const context = use(HoverContext);
    const overRef = useRef<{ element: Element; leave: () => void }>(undefined);
    const leave = () => {
        overRef.current?.leave();
        overRef.current = undefined;
    };
    // One that's taken away under the pointer is never left
    useEffect(() => {
        if (overRef.current?.element.isConnected === false) leave();
    });
    useEffect(() => leave, []);
    return (names) => ({
        onPointerEnter: ({ currentTarget, pointerType }) => {
            // A finger never leaves
            if (!context || pointerType === "touch") return;
            const { hovering, parts } = context;
            const named = typeof names === "function" ? names() : names;
            const ids = new Set(partsOf(parts, named).map(({ id }) => id));
            hovering.enter(ids);
            overRef.current = {
                element: currentTarget,
                leave: () => hovering.leave(ids)
            };
        },
        onPointerLeave: leave
    });
}

const NEVER = () => () => undefined;

/** Whether a row for some parts is what's hovered, or `isClosed` over some of it. */
export function useIsHovered(
    parts: readonly string[],
    isClosed: boolean
): boolean {
    const hovering = use(HoverContext)?.hovering;
    return useSyncExternalStore(hovering?.subscribe ?? NEVER, () => {
        const ids = hovering?.get() ?? NONE;
        if (ids.size === 0) return false;
        const isOver = (id: string) => ids.has(id);
        return isClosed ? parts.some(isOver) : parts.every(isOver);
    });
}
