import { Divider, NavLink, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import type {
    Finding,
    Report
} from "../../../../../skill/src/assembly/report.ts";
import { StatusIcon } from "../../../components/status-icon";
import { Status } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";

interface FindingsListProps {
    report: Report;
    /** Shows the parts of findings that are the same but for the copy, in the pose they're in. */
    onShow: (findings: Finding[]) => void;
}

/** What the checks found, in their own words, the worst first. */
export function FindingsList(props: FindingsListProps): ReactNode {
    const { report, onShow } = props;
    const { findings, accepted } = report;
    return (
        <Stack gap={0}>
            {findings.length === 0 && (
                <NavLink
                    component="div"
                    disabled
                    label={m.assemblyViewerNoProblems()}
                    leftSection={
                        <StatusIcon
                            status={Status.SUCCESS}
                            size={IconSize.SMALL}
                        />
                    }
                />
            )}
            {groupCopies(findings).map(([message, group]) => (
                <NavLink
                    key={message}
                    label={message}
                    leftSection={
                        <StatusIcon
                            status={
                                group[0].severity === "error"
                                    ? Status.ERROR
                                    : Status.WARNING
                            }
                            size={IconSize.SMALL}
                        />
                    }
                    rightSection={<Count of={group} />}
                    disableRightSectionRotation
                    onClick={() => onShow(group)}
                />
            ))}
            {accepted.length > 0 && (
                <Divider
                    label={m.assemblyViewerAccepted()}
                    labelPosition="left"
                    mx="sm"
                    my="xs"
                />
            )}
            {groupCopies(accepted).map(([message, group]) => (
                <NavLink
                    key={message}
                    label={message}
                    description={group[0].why}
                    rightSection={<Count of={group} />}
                    disableRightSectionRotation
                    onClick={() => onShow(group)}
                />
            ))}
        </Stack>
    );
}

interface CountProps {
    of: Finding[];
}

function Count(props: CountProps): ReactNode {
    const { length } = props.of;
    return length > 1 && <Text c={StatusColor.DIMMED}>×{length}</Text>;
}

/** Findings by message, those that differ only in the copy, such as `screws#2`, as one. */
function groupCopies<T extends Finding>(findings: T[]): [string, T[]][] {
    const groups = new Map<string, T[]>();
    for (const finding of findings) {
        const message = finding.message.replace(/#\d+/g, "");
        groups.set(message, [...(groups.get(message) ?? []), finding]);
    }
    return [...groups].map(([message, group]) => [
        group.length > 1 ? message : group[0].message,
        group
    ]);
}
