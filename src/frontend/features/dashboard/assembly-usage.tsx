import {
    Anchor,
    Card,
    Group,
    SimpleGrid,
    Stack,
    Table,
    Text
} from "@mantine/core";
import { type ReactNode } from "react";
import type {
    AssemblySettingUsage,
    AssemblyStackUsage,
    AutoAssemblyUsageOut
} from "@backend/features/analytics/contract";
import {
    DEFAULT_MAX_LENGTH,
    DEFAULT_MAX_THREAD_DEPTH,
    ProblemKind,
    RunPartRole
} from "@backend/features/auto-assembly/contract";
import {
    AssemblySizing,
    FastenerStack,
    FlipKind,
    HoleResult,
    INSERTED_HOLE_RESULTS,
    PickMethod
} from "@backend/features/auto-assembly/run-summary";
import { FastenerKind } from "@backend/features/auto-assembly/studios";
import { Section } from "../../components/section";
import { FontWeight } from "../../lib/style-constants";
import { StatTile } from "./stat-tiles";
import { ShareCard } from "./use-mix";
import { formatFraction } from "./format";
import { DashboardEmpty } from "./dashboard-state";
import { partDashboardUrl } from "./dashboard-nav";
import {
    PART_ROLES,
    type PartRole,
    roleCounts,
    screwVendorRows,
    screwVendors,
    stackCounts,
    VendorMatch,
    vendorMatches
} from "./assembly-stacks";
import { m } from "../../paraglide/messages";

const INCH = 0.0254;

/** The breakdowns' grid: three across where there's room. */
const CARD_COLUMNS = { base: 1, sm: 2, lg: 3 };

interface AssemblyUsageProps {
    usage: AutoAssemblyUsageOut;
}

/** Auto Assembly over the range: its runs, what went in, whose parts, and the errors picking ran into. */
export function AssemblyUsage({ usage }: AssemblyUsageProps): ReactNode {
    return (
        <Stack gap="xl">
            <RunsSection usage={usage} />
            <InsertedSection usage={usage} />
            <VendorsSection usage={usage} />
            <ErrorsSection usage={usage} />
        </Stack>
    );
}

function RunsSection({ usage }: AssemblyUsageProps): ReactNode {
    const finished = usage.runs - usage.partialRuns - usage.failedRuns;
    return (
        <Section title={m.dashboardAssemblyRunsSection()}>
            <SimpleGrid cols={{ base: 1, sm: 3, lg: 5 }}>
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
            </SimpleGrid>
            <SimpleGrid cols={CARD_COLUMNS}>
                <ShareCard
                    title={m.dashboardAssemblyOutcomeTitle()}
                    shares={[
                        {
                            label: m.dashboardAssemblyOutcomeSuccess(),
                            count: Math.max(0, finished)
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
                    title={m.dashboardAssemblyFlipTitle()}
                    shares={Object.values(FlipKind).map((flip) => ({
                        label: flipLabel(flip),
                        count: usage.flips[flip]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyThreadDepthTitle()}
                    shares={settingShares(
                        usage.maxThreadDepths,
                        DEFAULT_MAX_THREAD_DEPTH
                    )}
                />
                <ShareCard
                    title={m.dashboardAssemblyMaxLengthTitle()}
                    shares={settingShares(usage.maxLengths, DEFAULT_MAX_LENGTH)}
                />
            </SimpleGrid>
        </Section>
    );
}

function InsertedSection({ usage }: AssemblyUsageProps): ReactNode {
    const stacks = stackCounts(usage.stacks);
    const roles = roleCounts(usage.stacks);
    return (
        <Section title={m.dashboardAssemblyInsertedSection()}>
            <SimpleGrid cols={CARD_COLUMNS}>
                <ShareCard
                    title={m.dashboardAssemblyInsertionTitle()}
                    shares={INSERTED_HOLE_RESULTS.map((result) => ({
                        label: holeLabel(result),
                        count: usage.holes[result]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyStackTitle()}
                    shares={Object.values(FastenerStack).map((stack) => ({
                        label: stackLabel(stack),
                        count: stacks[stack]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyPartsByKindTitle()}
                    shares={[RunPartRole.SCREW, ...PART_ROLES].map((role) => ({
                        label: roleLabel(role),
                        count: roles[role]
                    }))}
                />
            </SimpleGrid>
        </Section>
    );
}

function VendorsSection({ usage }: AssemblyUsageProps): ReactNode {
    const name = (vendor: string) => usage.vendorNames[vendor] ?? vendor;
    const matches = vendorMatches(usage.stacks);
    return (
        <Section title={m.dashboardAssemblyVendorsSection()}>
            <SimpleGrid cols={CARD_COLUMNS}>
                <ShareCard
                    title={m.dashboardAssemblyScrewVendorsTitle()}
                    shares={screwVendors(usage.stacks).map((each) => ({
                        label: name(each.vendor),
                        count: each.count
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyMatchTitle()}
                    shares={Object.values(VendorMatch).map((match) => ({
                        label: matchLabel(match),
                        count: matches[match]
                    }))}
                />
                <ConfigurationsCard studios={usage.studios} />
            </SimpleGrid>
            <StackVendorsCard stacks={usage.stacks} name={name} />
        </Section>
    );
}

interface StackVendorsCardProps {
    stacks: AssemblyStackUsage[];
    name: (vendor: string) => string;
}

/** For each screw vendor, whose washers and nuts went on its screws. */
function StackVendorsCard({ stacks, name }: StackVendorsCardProps): ReactNode {
    const rows = screwVendorRows(stacks);
    return (
        <Card>
            <Stack gap="sm">
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.dashboardAssemblyStackVendorsTitle()}
                </Text>
                {rows.length === 0 ? (
                    <DashboardEmpty title={m.dashboardAssemblyStacksEmpty()} />
                ) : (
                    <Table.ScrollContainer minWidth={640}>
                        <Table>
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>
                                        {m.dashboardAssemblyColumnScrewVendor()}
                                    </Table.Th>
                                    <Table.Th ta="right">
                                        {m.dashboardAssemblyColumnScrews()}
                                    </Table.Th>
                                    {PART_ROLES.map((role) => (
                                        <Table.Th key={role}>
                                            {roleLabel(role)}
                                        </Table.Th>
                                    ))}
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {rows.map((row) => (
                                    <Table.Tr key={row.vendor}>
                                        <Table.Td>{name(row.vendor)}</Table.Td>
                                        <Table.Td ta="right">
                                            {row.screws}
                                        </Table.Td>
                                        {PART_ROLES.map((role) => (
                                            <Table.Td key={role}>
                                                <PartVendors
                                                    vendors={row.parts[role]}
                                                    screwVendor={row.vendor}
                                                    name={name}
                                                />
                                            </Table.Td>
                                        ))}
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </Table.ScrollContainer>
                )}
            </Stack>
        </Card>
    );
}

interface PartVendorsProps {
    vendors: { vendor: string; count: number }[];
    screwVendor: string;
    name: (vendor: string) => string;
}

/** Each vendor's share of one part on a screw vendor's screws, a vendor other than the screw's in orange. */
function PartVendors({
    vendors,
    screwVendor,
    name
}: PartVendorsProps): ReactNode {
    if (vendors.length === 0) {
        return <Text c="dimmed">{m.dashboardAssemblyNoPart()}</Text>;
    }
    const total = vendors.reduce((sum, each) => sum + each.count, 0);
    return (
        <Stack gap={0}>
            {vendors.map((each) => (
                <Text
                    key={each.vendor}
                    c={each.vendor === screwVendor ? undefined : "orange"}
                >
                    {m.dashboardAssemblyVendorShare({
                        vendor: name(each.vendor),
                        share: formatFraction(each.count, total)
                    })}
                </Text>
            ))}
        </Stack>
    );
}

interface ConfigurationsCardProps {
    studios: AutoAssemblyUsageOut["studios"];
}

/** Each fastener studio's own dashboard, with its vendors, sizes and types. */
function ConfigurationsCard({ studios }: ConfigurationsCardProps): ReactNode {
    return (
        <Card>
            <Stack gap="xs">
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.dashboardAssemblyConfigurationsTitle()}
                </Text>
                {studios.length === 0 && (
                    <Text c="dimmed">{m.dashboardAssemblyStudiosEmpty()}</Text>
                )}
                <Group gap="md">
                    {studios.map((studio) => (
                        <Anchor
                            key={studio.kind}
                            href={partDashboardUrl(
                                studio.libraryId,
                                studio.elementId
                            )}
                        >
                            {studioLabel(studio.kind)}
                        </Anchor>
                    ))}
                </Group>
            </Stack>
        </Card>
    );
}

function ErrorsSection({ usage }: AssemblyUsageProps): ReactNode {
    return (
        <Section
            title={m.dashboardAssemblyErrorsSection()}
            caption={m.dashboardAssemblyErrorsCaption()}
        >
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
                <StatTile
                    label={m.dashboardAssemblyUnreadyRuns()}
                    value={usage.unreadyRuns}
                />
                <StatTile
                    label={m.dashboardAssemblyErrorPicks()}
                    value={usage.errorPicks}
                />
                <StatTile
                    label={m.dashboardAssemblyErrorUsers()}
                    value={usage.errorUsers}
                />
            </SimpleGrid>
            <SimpleGrid cols={{ base: 1, sm: 2 }}>
                <ShareCard
                    title={m.dashboardAssemblyProblemsTitle()}
                    shares={Object.values(ProblemKind).map((kind) => ({
                        label: problemLabel(kind),
                        count: usage.checkProblems[kind]
                    }))}
                />
                <ShareCard
                    title={m.dashboardAssemblyLeftOutTitle()}
                    shares={[
                        HoleResult.NO_FIT,
                        HoleResult.ALREADY_FASTENED,
                        HoleResult.SKIPPED
                    ].map((result) => ({
                        label: holeLabel(result),
                        count: usage.holes[result]
                    }))}
                />
            </SimpleGrid>
        </Section>
    );
}

/** Each value set, in inches, the default marked. */
function settingShares(settings: AssemblySettingUsage[], fallback: number) {
    const fallbackInches = Math.round((fallback / INCH) * 1000) / 1000;
    return settings.map((setting) => ({
        label:
            setting.value === fallbackInches
                ? m.dashboardAssemblyInchesDefault({ value: setting.value })
                : m.dashboardAssemblyInches({ value: setting.value }),
        count: setting.runs
    }));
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

function flipLabel(flip: FlipKind): string {
    switch (flip) {
        case FlipKind.NONE:
            return m.dashboardAssemblyFlipNone();
        case FlipKind.HOLES:
            return m.dashboardAssemblyFlipHoles();
        case FlipKind.SCREWS:
            return m.dashboardAssemblyFlipScrews();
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

function roleLabel(role: RunPartRole | PartRole): string {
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

function matchLabel(match: VendorMatch): string {
    switch (match) {
        case VendorMatch.SAME:
            return m.dashboardAssemblyMatchSame();
        case VendorMatch.MIXED:
            return m.dashboardAssemblyMatchMixed();
        case VendorMatch.SCREW_ALONE:
            return m.dashboardAssemblyMatchScrewAlone();
    }
}

function studioLabel(kind: FastenerKind): string {
    switch (kind) {
        case FastenerKind.SCREW:
            return m.dashboardAssemblyStudioScrew();
        case FastenerKind.WASHER:
            return m.dashboardAssemblyStudioWasher();
        case FastenerKind.NUT:
            return m.dashboardAssemblyStudioNut();
    }
}

function problemLabel(kind: ProblemKind): string {
    switch (kind) {
        case ProblemKind.NOT_A_HOLE:
            return m.dashboardAssemblyProblemNotAHole();
        case ProblemKind.NO_HOLE_OF_SIZE:
            return m.dashboardAssemblyProblemNoHoleOfSize();
        case ProblemKind.NO_FIT:
            return m.dashboardAssemblyProblemNoFit();
        case ProblemKind.HOLE_WARNING:
            return m.dashboardAssemblyProblemHoleWarning();
        case ProblemKind.ALREADY_FASTENED:
            return m.dashboardAssemblyProblemAlreadyFastened();
        case ProblemKind.NOT_IN_FACES:
            return m.dashboardAssemblyProblemNotInFaces();
        case ProblemKind.STOP_FACE:
            return m.dashboardAssemblyProblemStopFace();
        case ProblemKind.NOT_A_SCREW:
            return m.dashboardAssemblyProblemNotAScrew();
        case ProblemKind.SCREW_NO_FIT:
            return m.dashboardAssemblyProblemScrewNoFit();
    }
}
