import { Group } from "@mantine/core";
import { ChatCircleIcon, FloppyDiskIcon, XIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Callout, CalloutButton } from "../../../components/callout";
import { Status } from "../../../lib/status";
import { m } from "../../../paraglide/messages";
import type { SizeEdits } from "../use-size-edits";

interface SizePreviewNoticeProps {
    edits: SizeEdits;
}

/** Says that what's drawn isn't saved, what's newly wrong with it, and what can be done with it. */
export function SizePreviewNotice(props: SizePreviewNoticeProps): ReactNode {
    const { isBuilding, isSending, tried, discard, save, ask } = props.edits;
    if (isBuilding) return <Callout loading text={m.asterSizesBuilding()} />;
    if (!tried) return undefined;
    const { built, problems } = tried;
    const { length: count } = problems;
    const status = !built ? Status.ERROR : count ? Status.WARNING : Status.INFO;
    return (
        <Callout
            status={status}
            loading={isSending}
            text={
                !built
                    ? m.asterSizesUnbuilt({ reason: problems[0] })
                    : count
                      ? m.asterSizesPreviewProblems({ count })
                      : m.asterSizesPreview()
            }
            action={
                !isSending && (
                    <Group gap="xs" wrap="wrap">
                        {save && (
                            <CalloutButton
                                status={status}
                                icon={<FloppyDiskIcon />}
                                onClick={save}
                            >
                                {m.asterSizesSave()}
                            </CalloutButton>
                        )}
                        <CalloutButton
                            status={status}
                            icon={<ChatCircleIcon />}
                            onClick={ask}
                        >
                            {m.asterSizesAsk()}
                        </CalloutButton>
                        <CalloutButton
                            status={status}
                            icon={<XIcon />}
                            onClick={discard}
                        >
                            {m.asterSizesDiscard()}
                        </CalloutButton>
                    </Group>
                )
            }
        />
    );
}
