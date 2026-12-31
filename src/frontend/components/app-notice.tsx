import { Center, EmptyState, Group, Loader } from "@mantine/core";
import { Status } from "../lib/status";
import { IconSize } from "../lib/style-constants";
import { ReactNode } from "react";
import { StatusIcon } from "./status-icon";
import { ReportButton } from "../features/feedback/components/report-button";
import type { FeedbackTopic } from "@backend/features/feedback/contract";
import { toReportedError } from "../features/feedback/diagnostics";
import { m } from "../paraglide/messages";

/** A failure's icon, which {@link SectionError} and {@link PageError} default to. */
export function ErrorIcon(): ReactNode {
    return (
        <StatusIcon status={Status.ERROR} size={IconSize.PAGE} raised={false} />
    );
}

interface NoticeProps {
    /** Ends with a period whenever there is a description. */
    title: string;
    description?: ReactNode;
    /** Takes the library's color unless it sets its own. */
    icon: ReactNode;
    action?: ReactNode;
    className?: string;
    /** Left puts the icon beside the text rather than above it. @default center */
    align?: "center" | "left";
    /** Room above and below; tighter inside a card than on a page. @default 24 */
    py?: number;
}

/** What content is replaced by when it is empty, loading or failed. */
export function SectionNotice(props: NoticeProps): ReactNode {
    const {
        title,
        description,
        icon,
        action,
        className,
        align,
        py = 24
    } = props;
    return (
        <EmptyState
            icon={icon}
            title={title}
            description={description}
            size="sm"
            align={align}
            className={className}
            pt={py}
            pb={py}
            // What a sticky section header checks for, to not stick over one.
            data-notice
        >
            <EmptyState.Actions>{action}</EmptyState.Actions>
        </EmptyState>
    );
}

interface SectionLoadingProps {
    /** Takes the form "Loading {thing}...". */
    title: string;
}

export function SectionLoading(props: SectionLoadingProps): ReactNode {
    return <SectionNotice title={props.title} icon={<Loader />} />;
}

interface ErrorProps extends Omit<NoticeProps, "description" | "icon"> {
    /** @default a red cross */
    icon?: ReactNode;
    /** What failed, which the report carries. */
    error?: unknown;
    /** What the report is about. @default Aster on its pages, else the app */
    topic?: FeedbackTopic;
}

/** The notice's own action, then a report of the failure. */
function withReport(props: ErrorProps): NoticeProps {
    const { error, topic, action, icon = <ErrorIcon />, ...notice } = props;
    return {
        ...notice,
        icon,
        description: m.feedbackIfPersists(),
        action: (
            <Group gap="xs" justify="center" wrap="wrap">
                {action}
                <ReportButton
                    report={toReportedError(notice.title, error)}
                    topic={topic}
                />
            </Group>
        )
    };
}

/** A failure with nothing more specific to say. */
export function SectionError(props: ErrorProps): ReactNode {
    return <SectionNotice {...withReport(props)} />;
}

interface PageNoticeProps extends NoticeProps {
    /** Keeps the notice nearer the top of the page. @default false */
    justifyUp?: boolean;
}

/** A notice standing in for a whole page. */
export function PageNotice(props: PageNoticeProps): ReactNode {
    const { justifyUp = false, ...notice } = props;
    if (justifyUp) {
        return <SectionNotice {...notice} />;
    }
    return (
        <Center mih="80vh">
            <SectionNotice {...notice} />
        </Center>
    );
}

/** {@link SectionLoading} for a whole page. */
export function PageLoading(props: SectionLoadingProps): ReactNode {
    return <PageNotice title={props.title} icon={<Loader />} />;
}

/** {@link SectionError} for a whole page. */
export function PageError(
    props: ErrorProps & Pick<PageNoticeProps, "justifyUp">
): ReactNode {
    const { justifyUp, ...error } = props;
    return <PageNotice {...withReport(error)} justifyUp={justifyUp} />;
}
