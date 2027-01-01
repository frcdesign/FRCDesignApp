import { ActionIcon, CopyButton } from "@mantine/core";
import { CheckIcon, LinkIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface CopyLinkButtonProps {
    /** Of one of the app's own pages, or a part of one. */
    path: string;
}

/** Beside the heading of what it links to. */
export function CopyLinkButton(props: CopyLinkButtonProps): ReactNode {
    return (
        <CopyButton value={window.location.origin + props.path}>
            {({ copied, copy }) => (
                <ActionIcon
                    title={copied ? m.asterCopied() : m.asterArticleCopyLink()}
                    variant="subtle"
                    color={copied ? StatusColor.SUCCESS : StatusColor.NEUTRAL}
                    onClick={copy}
                >
                    {copied ? <CheckIcon /> : <LinkIcon />}
                </ActionIcon>
            )}
        </CopyButton>
    );
}
