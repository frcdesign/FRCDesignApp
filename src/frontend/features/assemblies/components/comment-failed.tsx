import { Loader } from "@mantine/core";
import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Callout, CalloutButton } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import type { Unread } from "../comments";

/** Beside what was written, which stays to be sent again. */
export function CommentFailed(): ReactNode {
    return (
        <Callout status={Status.ERROR} text={m.assemblyViewerCommentFailed()} />
    );
}

interface UnreadNoticeProps extends Unread {
    /** What couldn't be read, as a sentence. */
    text: string;
}

/** In place of what's being read, or couldn't be. */
export function UnreadNotice(props: UnreadNoticeProps): ReactNode {
    const { isFailed, retry, text } = props;
    if (!isFailed) return <Loader mx="auto" />;
    return (
        <Callout
            status={Status.ERROR}
            text={text}
            action={
                <CalloutButton
                    status={Status.ERROR}
                    icon={<ArrowClockwiseIcon />}
                    onClick={retry}
                >
                    {m.asterRetry()}
                </CalloutButton>
            }
        />
    );
}
