import { Divider, NavLink, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import type { Finding } from "../../../../../skill/src/assembly/report.ts";
import { StatusIcon } from "../../../components/status-icon";
import { Status } from "../../../lib/status";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { findingStatus } from "../finding-status";
import { GuideText } from "./guide-text";

interface FindingsListProps {
    findings: Finding[];
    /** Those the file accepts, with why. */
    accepted: (Finding & { why: string })[];
    /** Said where there are none. */
    empty: string;
    /** Shows the parts of findings that are the same but for the copy, in the pose they're in. */
    onShow: (findings: Finding[]) => void;
}

/** What the checks found, in their own words, with more to go on where there is any. */
export function FindingsList(props: FindingsListProps): ReactNode {
    const { findings, accepted, empty, onShow } = props;
    return (
        <Stack gap={0}>
            {findings.length === 0 && (
                <NavLink
                    component="div"
                    disabled
                    label={empty}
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
                    label={<Message group={group}>{message}</Message>}
                    description={fix}
                    leftSection={
                        <StatusIcon
                            status={findingStatus(group[0])}
                            size={IconSize.SMALL}
                        />
                    }
                    onClick={() => onShow(group)}
                >
                    {group[0].guide && <GuideText guide={group[0].guide} />}
                </NavLink>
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
                    label={<Message group={group}>{message}</Message>}
                    description={group[0].why}
                    onClick={() => onShow(group)}
                />
            ))}
        </Stack>
    );
}

interface MessageProps {
    /** Every finding it's said of. */
    group: Finding[];
    children: string;
}

function Message(props: MessageProps): ReactNode {
    const { group, children } = props;
    return (
        <>
            {children}
            {group.length > 1 && (
                <Text span inherit c={StatusColor.DIMMED}>
                    {` ×${group.length}`}
                </Text>
            )}
        </>
    );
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
