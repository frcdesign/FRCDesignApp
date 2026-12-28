import { CloseButton, FloatingWindow, Group, Paper } from "@mantine/core";
import { useDrag, useMergedRef, useSessionStorage } from "@mantine/hooks";
import { type ReactNode, useRef, useState } from "react";
import { useIsPhone } from "../../../lib/layout";
import styles from "./viewer-window.module.css";

/** How fast a swipe closes a card however short it is, in pixels a millisecond. */
const FLICK = 0.4;

interface Place {
    top?: number;
    left?: number;
    right?: number;
    bottom?: number;
}

interface ViewerWindowProps {
    /** Where it was moved to is kept by this. */
    name: string;
    width: string;
    initialPlace: Place;
    title: ReactNode;
    /** Buttons beside its title. */
    actions?: ReactNode;
    onClose: () => void;
    /** Whether a phone's can be swiped down to close it. */
    canSwipe?: boolean;
    children: ReactNode;
}

/** A card over the drawing, which can be moved off what's under it, or on a phone is in its corner. */
export function ViewerWindow(props: ViewerWindowProps): ReactNode {
    const { name, width, initialPlace, title, actions } = props;
    const { onClose, canSwipe = false, children } = props;
    const [place, setPlace] = useSessionStorage<Place>({
        key: `assembly-viewer-window-${name}`,
        defaultValue: initialPlace,
        getInitialValueInEffect: false
    });
    const movedRef = useRef<Place>(undefined);
    const isPhone = useIsPhone();
    const cardRef = useRef<HTMLDivElement>(null);
    const [swiped, setSwiped] = useState(0);
    const { ref: dragRef, active: isSwiping } = useDrag<HTMLDivElement>(
        ({ movement: [, down], elapsedTime, last, canceled }) => {
            if (!last) {
                setSwiped(Math.max(0, down));
                return;
            }
            const half = (cardRef.current?.clientHeight ?? 0) / 2;
            const isFar = down > half || down / elapsedTime > FLICK;
            if (down > 0 && isFar && !canceled) onClose();
            else setSwiped(0);
        },
        { axis: "y", threshold: 8, enabled: isPhone && canSwipe }
    );
    const phoneRef = useMergedRef(cardRef, dragRef);
    const content = (
        <>
            <Group
                className={styles.header}
                justify="space-between"
                align="start"
                wrap="nowrap"
                p="sm"
                pb="xs"
            >
                {title}
                <Group gap={2} wrap="nowrap">
                    {actions}
                    <CloseButton onClick={onClose} />
                </Group>
            </Group>
            {children}
        </>
    );
    if (isPhone) {
        return (
            <Paper
                ref={phoneRef}
                withBorder
                shadow="lg"
                radius="md"
                className={styles.docked}
                data-swipes={canSwipe || undefined}
                data-swiping={isSwiping || undefined}
                style={{ translate: `0 ${swiped}px` }}
            >
                {content}
            </Paper>
        );
    }
    return (
        <FloatingWindow
            w={width}
            withBorder
            shadow="lg"
            radius="md"
            // Under the drawing editor
            zIndex={150}
            initialPosition={place}
            onPositionChange={({ x, y }) => {
                movedRef.current = { left: x, top: y };
            }}
            onDragEnd={() => movedRef.current && setPlace(movedRef.current)}
            dragHandleSelector={`.${styles.header}`}
            excludeDragHandleSelector="button"
        >
            {content}
        </FloatingWindow>
    );
}
