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
import { findingStatus } from "../finding-status";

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
            {groupCopies(findings).map(({ message, fix, group }) => (
                <NavLink
                    key={`${message} ${fix}`}
                    label={message}
                    description={fix}
                    leftSection={
                        <StatusIcon
                            status={findingStatus(group[0])}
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
            {groupCopies(accepted).map(({ message, fix, group }) => (
                <NavLink
                    key={`${message} ${fix}`}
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

interface FindingGroup<T> {
    message: string;
    fix?: string;
    group: T[];
}

/** Findings that differ only in the copy, such as `Screws <2>`, as one. */
function groupCopies<T extends Finding>(findings: T[]): FindingGroup<T>[] {
    const groups = new Map<string, FindingGroup<T>>();
    for (const finding of findings) {
        const message = withoutCopies(finding.message);
        const fix = finding.fix && withoutCopies(finding.fix);
        const key = `${message}\n${fix}`;
        const { group } = groups.get(key) ?? { group: [] };
        groups.set(key, { message, fix, group: [...group, finding] });
    }
    return [...groups.values()].map((each) => {
        const { message, fix } = each.group[0];
        return each.group.length > 1 ? each : { ...each, message, fix };
    });
}

function withoutCopies(text: string): string {
    return text.replace(/ <\d+>/g, "");
}
