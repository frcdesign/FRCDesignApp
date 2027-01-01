import { Button, Menu } from "@mantine/core";
import {
    CaretDownIcon,
    CheckIcon,
    GitBranchIcon,
    PlusIcon,
    RobotIcon
} from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import { useIsNarrow } from "../../../lib/layout";
import { WORKSPACE_COLOR } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { openNewWorkspace } from "../open-modals";
import { useProposalsQuery } from "../queries";

interface WorkspaceMenuProps {
    design: DesignOut;
}

/** Says whether main or a workspace is open, in another color for one, and switches between them. */
export function WorkspaceMenu(props: WorkspaceMenuProps): ReactNode {
    const { id, name, proposal } = props.design;
    const robotId = proposal?.robot.id ?? id;
    const { data } = useProposalsQuery(robotId);
    const navigate = useNavigate();
    const isNarrow = useIsNarrow();
    const open = (designId: string) =>
        void navigate({ to: "/aster/$designId", params: { designId } });
    const workspaces = (data?.proposals ?? []).filter(
        (each) => each.status === "open" || each.id === id
    );
    return (
        <Menu position="bottom-start">
            <Menu.Target>
                <Button
                    size="compact-sm"
                    maw={isNarrow ? 150 : 260}
                    miw={0}
                    variant={proposal ? "filled" : "default"}
                    color={WORKSPACE_COLOR}
                    leftSection={<GitBranchIcon />}
                    rightSection={<CaretDownIcon />}
                >
                    {proposal ? name : m.asterMain()}
                </Button>
            </Menu.Target>
            <Menu.Dropdown maw={320}>
                <Menu.Item
                    leftSection={<RobotIcon />}
                    rightSection={!proposal && <CheckIcon />}
                    onClick={() => open(robotId)}
                >
                    {m.asterMain()}
                </Menu.Item>
                {workspaces.length > 0 && (
                    <Menu.Label>{m.asterWorkspaces()}</Menu.Label>
                )}
                {workspaces.map((each) => (
                    <Menu.Item
                        key={each.id}
                        leftSection={<GitBranchIcon />}
                        rightSection={each.id === id && <CheckIcon />}
                        onClick={() => open(each.id)}
                    >
                        {each.name}
                    </Menu.Item>
                ))}
                <Menu.Divider />
                <Menu.Item
                    leftSection={<PlusIcon />}
                    onClick={() => openNewWorkspace(robotId)}
                >
                    {m.asterNewWorkspace()}
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    );
}
