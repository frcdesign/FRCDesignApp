import { CloseButton, FloatingWindow, Group, Paper } from "@mantine/core";
import { useSessionStorage } from "@mantine/hooks";
import { type ReactNode, useRef } from "react";
import { useIsPhone } from "../../../lib/layout";
import styles from "./viewer-window.module.css";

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
    children: ReactNode;
}

/** A card over the drawing, which can be moved off what's under it, or on a phone is in its corner. */
export function ViewerWindow(props: ViewerWindowProps): ReactNode {
    const { name, width, initialPlace, title, actions } = props;
    const { onClose, children } = props;
    const [place, setPlace] = useSessionStorage<Place>({
        key: `assembly-viewer-window-${name}`,
        defaultValue: initialPlace,
        getInitialValueInEffect: false
    });
    const movedRef = useRef<Place>(undefined);
    const isPhone = useIsPhone();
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
            <Paper withBorder shadow="lg" radius="md" className={styles.docked}>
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
