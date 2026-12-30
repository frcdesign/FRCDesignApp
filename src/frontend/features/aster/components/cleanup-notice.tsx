import { CopyButton } from "@mantine/core";
import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import { Callout, CalloutButton } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import { ASTER_URL } from "../navigation";

interface CleanupNoticeProps {
    design: DesignOut;
}

/** Says that a robot is as its CAD had it, with what to ask an AI agent. */
export function CleanupNotice(props: CleanupNoticeProps): ReactNode {
    const { id, name } = props.design;
    const url = `${window.location.origin}${ASTER_URL}/${id}`;
    return (
        <Callout
            status={Status.WARNING}
            text={m.asterCleanupNotice()}
            action={
                <CopyButton value={m.asterCleanupPrompt({ name, url })}>
                    {({ copied, copy }) => (
                        <CalloutButton
                            status={Status.WARNING}
                            icon={copied ? <CheckIcon /> : <CopyIcon />}
                            onClick={copy}
                        >
                            {copied ? m.asterCopied() : m.asterCleanupCopy()}
                        </CalloutButton>
                    )}
                </CopyButton>
            }
        />
    );
}
