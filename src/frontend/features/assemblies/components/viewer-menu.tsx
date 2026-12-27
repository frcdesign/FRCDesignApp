import { Menu } from "@mantine/core";
import { useLongPress } from "@mantine/hooks";
import { type ReactNode, type TouchEvent, useRef, useState } from "react";

const HOLD_MS = 500;
/** The longest a timer waits. */
const NEVER_MS = 2 ** 31 - 1;

interface ViewerMenuProps {
    items: ReactNode;
    children: ReactNode;
    className?: string;
    onContextMenuCapture?: () => void;
}

/** Opens a menu where its children are right-clicked, or held with a finger. */
export function ViewerMenu(props: ViewerMenuProps): ReactNode {
    const { items, children, className, onContextMenuCapture } = props;
    const [isOpen, setIsOpen] = useState(false);
    const wasOpenRef = useRef(false);
    // Safari on an iPhone sends no `contextmenu`, which is what says what the menu is for
    const hold = useLongPress(
        (event) => {
            const { target, touches } = event as TouchEvent;
            const { clientX, clientY } = touches[0];
            target.dispatchEvent(
                new MouseEvent("contextmenu", {
                    bubbles: true,
                    cancelable: true,
                    clientX,
                    clientY
                })
            );
        },
        {
            threshold: HOLD_MS,
            events: ["touch"],
            cancelOnMove: true,
            // Or lifting it is a click, which closes the menu
            onFinish: (event) =>
                event.type === "touchend" && event.preventDefault()
        }
    );
    const startHold = (event: TouchEvent) => {
        const isPinch = event.touches.length > 1;
        (isPinch ? hold.onTouchCancel : hold.onTouchStart)?.(event);
    };
    return (
        <Menu
            opened={isOpen}
            onChange={setIsOpen}
            width={220}
            position="bottom-start"
            shadow="md"
        >
            {/* Its own hold opens the menu without that event */}
            <Menu.ContextMenu longPressDelay={NEVER_MS}>
                <div
                    className={className}
                    {...hold}
                    onTouchStart={startHold}
                    onContextMenuCapture={onContextMenuCapture}
                    onPointerDownCapture={() => (wasOpenRef.current = isOpen)}
                    // The click that closes the menu isn't for what's under it
                    onClickCapture={(event) => {
                        if (wasOpenRef.current) event.stopPropagation();
                        wasOpenRef.current = false;
                    }}
                >
                    {children}
                </div>
            </Menu.ContextMenu>
            <Menu.Dropdown>{items}</Menu.Dropdown>
        </Menu>
    );
}
