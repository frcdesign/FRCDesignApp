import { ActionIcon, Menu } from "@mantine/core";
import { DotsThreeIcon } from "@phosphor-icons/react";
import { Fragment, type ReactNode } from "react";
import { IconSize } from "../lib/style-constants";
import { m } from "../paraglide/messages";
import { CONTROL_WIDTH } from "./navbar-room";
import { type NavbarAction } from "./settings-actions";

interface NavbarMenuProps {
    /** Each group is set off from the next by a line. */
    groups: NavbarAction[][];
}

/** The navbar's buttons that there's no room for. */
export function NavbarMenu(props: NavbarMenuProps): ReactNode {
    const groups = props.groups.filter((group) => group.length > 0);
    return (
        <Menu position="bottom-end" width={200}>
            <Menu.Target>
                <ActionIcon
                    title={m.navbarMenu()}
                    my="auto"
                    size={CONTROL_WIDTH}
                >
                    <DotsThreeIcon size={IconSize.CONTROL} />
                </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
                {groups.map((group, index) => (
                    <Fragment key={group[0].label}>
                        {index > 0 && <Menu.Divider />}
                        {group.map(({ label, icon: ItemIcon, onClick }) => (
                            <Menu.Item
                                key={label}
                                leftSection={<ItemIcon size={IconSize.SMALL} />}
                                onClick={onClick}
                            >
                                {label}
                            </Menu.Item>
                        ))}
                    </Fragment>
                ))}
            </Menu.Dropdown>
        </Menu>
    );
}
