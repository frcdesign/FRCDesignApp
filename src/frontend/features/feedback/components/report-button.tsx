import { Button } from "@mantine/core";
import { FlagIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { type FeedbackTopic } from "@backend/features/feedback/contract";
import { type ReportedError } from "../diagnostics";
import { openErrorReport } from "../open-feedback";
import { m } from "../../../paraglide/messages";

interface ReportButtonProps {
    /** The problem on screen, which the report carries; see `toReportedError`. */
    report: ReportedError;
    /** @default Aster on its pages, else the app */
    topic?: FeedbackTopic;
}

export function ReportButton(props: ReportButtonProps): ReactNode {
    const { report, topic } = props;
    return (
        <Button
            variant="default"
            leftSection={<FlagIcon />}
            onClick={() => openErrorReport(report, { topic })}
        >
            {m.feedbackSendAReport()}
        </Button>
    );
}
