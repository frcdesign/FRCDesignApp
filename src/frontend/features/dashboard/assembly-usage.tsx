import {
    Card,
    Group,
    Progress,
    ScrollArea,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Table,
    Text
} from "@mantine/core";
import { useState, type ReactNode } from "react";
import type {
    AssemblyPartUsage,
    AutoAssemblyUsageOut
} from "@backend/features/analytics/contract";
import { RunPartRole } from "@backend/features/auto-assembly/contract";
import {
    AssemblySizing,
    FastenerStack,
    HoleResult,
    PickMethod
} from "@backend/features/auto-assembly/run-summary";
import { FontWeight } from "../../lib/style-constants";
import { StatTile } from "./stat-tiles";
import { ShareCard } from "./use-mix";
import { formatCount, formatFraction } from "./format";
import { DashboardEmpty } from "./dashboard-state";
import { m } from "../../paraglide/messages";

/** About ten rows, so the table stays short beside the cards. */
const TABLE_MAX_HEIGHT = 440;

/** Wide enough for the share's bar to read. */
const SHARE_WIDTH = 160;

interface AssemblyUsageProps {
    usage: AutoAssemblyUsageOut;
}

/** Auto Assembly's runs: how they were set up, what each hole got, and what went in. */
export function AssemblyUsage({ usage }: AssemblyUsageProps): ReactNode {
    const successfulRuns = usage.runs - usage.partialRuns - usage.failedRuns;
    return (
        <Stack gap="xl">
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
                <StatTile
                    label={m.dashboardAssemblyRuns()}
                    value={usage.runs}
                />
                <StatTile
                    label={m.dashboardAssemblyUsers()}
                    value={usage.users}
                />
                <StatTile
                    label={m.dashboardAssemblyPartsInserted()}
                    value={usage.insertedParts}
                />
                <StatTile
                    label={m.dashboardAssemblyScrewsUpdated()}
                    value={usage.replacedScrews}
                />
                <StatTile
                    label={m.dashboardAssemblyWarnedHoles()}
                    value={usage.warnedHoles}
                />
                <StatTile
                    label={m.dashboardAssemblyFlippedRuns()}
                    value={usage.flippedRuns}
                />
            </SimpleGrid>

            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
                <ShareCard
                    title={m.dashboardAssemblyOutcomeTitle()}
                    shares={[
                        {
                            label: m.dashboardAssemblyOutcomeSuccess(),
                            count: Math.max(0, successfulRuns)
                        },
                        {
                            label: m.dashboardAssemblyOutcomePartial(),
                            count: usage.partialRuns
                        },
                        {
                            label: m.dashboardAssemblyOutcomeFailed(),
                            count: usage.failedRuns
                        }
                    ]}
                />
                <ShareCard
                    title={m.dashboardAssemblyPickTitle()}
                    shares={Object.values(PickMethod).map((method) => ({
                        label: pickLabel(method),
                        count: usage.pickMethods[method]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblySizingTitle()}
                    shares={Object.values(AssemblySizing).map((sizing) => ({
                        label: sizingLabel(sizing),
                        count: usage.sizings[sizing]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyHoleTitle()}
                    shares={Object.values(HoleResult).map((result) => ({
                        label: holeLabel(result),
                        count: usage.holes[result]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyStackTitle()}
                    shares={Object.values(FastenerStack).map((stack) => ({
                        label: stackLabel(stack),
                        count: usage.stacks[stack]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyRoleTitle()}
                    shares={ROLE_ORDER.map((role) => ({
                        label: roleLabel(role),
                        count: countOf(usage.parts, role)
                    }))}
                />
            </SimpleGrid>

            <PartsCard parts={usage.parts} />
        </Stack>
    );
}

interface PartsCardProps {
    parts: AssemblyPartUsage[];
}

/** Each vendor, size and type of one kind of part, most inserted first. */
function PartsCard({ parts }: PartsCardProps): ReactNode {
    const [role, setRole] = useState<RunPartRole>(RunPartRole.SCREW);
    const shown = parts.filter((part) => part.role === role);
    const total = countOf(parts, role);

    return (
        <Card>
            <Stack gap="sm">
                <Group justify="space-between">
                    <Text fw={FontWeight.SEMI_BOLD}>
                        {m.dashboardAssemblyPartsTitle()}
                    </Text>
                    <SegmentedControl
                        size="xs"
                        value={role}
                        onChange={setRole}
                        data={ROLE_ORDER.map((each) => ({
                            value: each,
                            label: roleLabel(each)
                        }))}
                    />
                </Group>
                {shown.length === 0 ? (
                    <DashboardEmpty title={m.dashboardAssemblyPartsEmpty()} />
                ) : (
                    <ScrollArea.Autosize
                        mah={TABLE_MAX_HEIGHT}
                        type="auto"
                        offsetScrollbars
                    >
                        <Table stickyHeader>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>
                                        {m.dashboardAssemblyPartsColumnVendor()}
                                    </Table.Th>
                                    <Table.Th>
                                        {m.dashboardAssemblyPartsColumnSize()}
                                    </Table.Th>
                                    <Table.Th>
                                        {role === RunPartRole.SCREW
                                            ? m.dashboardAssemblyPartsColumnHead()
                                            : m.dashboardAssemblyPartsColumnType()}
                                    </Table.Th>
                                    <Table.Th ta="right">
                                        {m.dashboardAssemblyPartsColumnCount()}
                                    </Table.Th>
                                    <Table.Th w={SHARE_WIDTH}>
                                        {m.dashboardAssemblyPartsColumnShare()}
                                    </Table.Th>
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {shown.map((part) => (
                                    <Table.Tr
                                        key={[
                                            part.vendor,
                                            part.size,
                                            part.variant
                                        ].join("|")}
                                    >
                                        <Table.Td>{part.vendorName}</Table.Td>
                                        <Table.Td>{part.sizeName}</Table.Td>
                                        <Table.Td>{part.variantName}</Table.Td>
                                        <Table.Td ta="right">
                                            {formatCount(part.count)}
                                        </Table.Td>
                                        <Table.Td>
                                            <Group gap="xs" wrap="nowrap">
                                                <Progress
                                                    value={
                                                        (part.count / total) *
                                                        100
                                                    }
                                                    size="sm"
                                                    flex={1}
                                                />
                                                <Text size="xs" c="dimmed">
                                                    {formatFraction(
                                                        part.count,
                                                        total
                                                    )}
                                                </Text>
                                            </Group>
                                        </Table.Td>
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </ScrollArea.Autosize>
                )}
            </Stack>
        </Card>
    );
}

/** In the order a stack goes on, screw first, as the form lists them. */
const ROLE_ORDER = [
    RunPartRole.SCREW,
    RunPartRole.SCREW_WASHER,
    RunPartRole.NUT,
    RunPartRole.NUT_WASHER
];

function countOf(parts: AssemblyPartUsage[], role: RunPartRole): number {
    return parts
        .filter((part) => part.role === role)
        .reduce((sum, part) => sum + part.count, 0);
}

function pickLabel(method: PickMethod): string {
    switch (method) {
        case PickMethod.FACES:
            return m.dashboardAssemblyPickFaces();
        case PickMethod.FACES_EXCLUDING:
            return m.dashboardAssemblyPickFacesExcluding();
        case PickMethod.CIRCULAR_EDGES:
            return m.dashboardAssemblyPickCircularEdges();
        case PickMethod.EXISTING_SCREWS:
            return m.dashboardAssemblyPickExistingScrews();
    }
}

function sizingLabel(sizing: AssemblySizing): string {
    switch (sizing) {
        case AssemblySizing.ALL_HOLES:
            return m.dashboardAssemblySizingAllHoles();
        case AssemblySizing.MAX_LENGTH:
            return m.dashboardAssemblySizingMaxLength();
        case AssemblySizing.FACE:
            return m.dashboardAssemblySizingFace();
        case AssemblySizing.MANUAL:
            return m.dashboardAssemblySizingManual();
    }
}

function holeLabel(result: HoleResult): string {
    switch (result) {
        case HoleResult.THROUGH:
            return m.dashboardAssemblyHoleThrough();
        case HoleResult.TAPPED:
            return m.dashboardAssemblyHoleTapped();
        case HoleResult.BLIND:
            return m.dashboardAssemblyHoleBlind();
        case HoleResult.NOT_INSERTED:
            return m.dashboardAssemblyHoleNotInserted();
        case HoleResult.NO_FIT:
            return m.dashboardAssemblyHoleNoFit();
        case HoleResult.ALREADY_FASTENED:
            return m.dashboardAssemblyHoleAlreadyFastened();
        case HoleResult.SKIPPED:
            return m.dashboardAssemblyHoleSkipped();
    }
}

function stackLabel(stack: FastenerStack): string {
    switch (stack) {
        case FastenerStack.SCREW:
            return m.dashboardAssemblyStackScrew();
        case FastenerStack.SCREW_WASHER:
            return m.dashboardAssemblyStackScrewWasher();
        case FastenerStack.NUT:
            return m.dashboardAssemblyStackNut();
        case FastenerStack.SCREW_WASHER_NUT:
            return m.dashboardAssemblyStackScrewWasherNut();
        case FastenerStack.NUT_WASHER:
            return m.dashboardAssemblyStackNutWasher();
        case FastenerStack.BOTH_WASHERS:
            return m.dashboardAssemblyStackBothWashers();
    }
}

function roleLabel(role: RunPartRole): string {
    switch (role) {
        case RunPartRole.SCREW:
            return m.dashboardAssemblyRoleScrew();
        case RunPartRole.SCREW_WASHER:
            return m.dashboardAssemblyRoleScrewWasher();
        case RunPartRole.NUT:
            return m.dashboardAssemblyRoleNut();
        case RunPartRole.NUT_WASHER:
            return m.dashboardAssemblyRoleNutWasher();
    }
}
