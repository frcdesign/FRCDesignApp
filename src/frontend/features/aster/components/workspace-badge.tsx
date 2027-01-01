import { Badge } from "@mantine/core";
import { GitBranchIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { WORKSPACE_COLOR } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

/** Sets a workspace apart from its robot, in the one color nothing else in Aster has. */
export function WorkspaceBadge(): ReactNode {
    return (
        <Badge
            variant="filled"
            color={WORKSPACE_COLOR}
            leftSection={<GitBranchIcon />}
        >
            {m.asterWorkspace()}
        </Badge>
    );
}

/** On a robot that has workspaces beside it. */
export function MainBadge(): ReactNode {
    return <Badge variant="default">{m.asterMain()}</Badge>;
}
