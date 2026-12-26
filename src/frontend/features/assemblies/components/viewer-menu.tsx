import { Menu } from "@mantine/core";
import { type ReactNode, useRef, useState } from "react";

interface ViewerMenuProps {
    items: ReactNode;
    children: ReactNode;
    className?: string;
    onContextMenuCapture?: () => void;
}

/** Opens a menu where its children are right-clicked. */
export function ViewerMenu(props: ViewerMenuProps): ReactNode {
    const { items, children, className, onContextMenuCapture } = props;
    const [isOpen, setIsOpen] = useState(false);
    const wasOpenRef = useRef(false);
    return (
        <Menu
            opened={isOpen}
            onChange={setIsOpen}
            width={220}
            position="bottom-start"
            shadow="md"
        >
            <Menu.ContextMenu>
                <div
                    className={className}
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
