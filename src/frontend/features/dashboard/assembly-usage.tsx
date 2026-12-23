import { Anchor, Card, Group, SimpleGrid, Stack, Text } from "@mantine/core";
import { type ReactNode } from "react";
import type {
    AssemblySettingUsage,
    AutoAssemblyUsageOut
} from "@backend/features/analytics/contract";
import {
    DEFAULT_MAX_LENGTH,
    DEFAULT_MAX_THREAD_DEPTH,
    FastenerType,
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
import { FontWeight, IconSize } from "../../lib/style-constants";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { StatTile } from "./stat-tiles";
import { ShareCard } from "./use-mix";
import { partDashboardUrl } from "./dashboard-nav";
import {
    PART_ROLES,
    type PartRole,
    roleCounts,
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
                    title={m.dashboardAssemblyFastenerTitle()}
                    shares={Object.values(FastenerType).map((fastener) => ({
                        label: fastenerLabel(fastener),
                        count: usage.fasteners[fastener]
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
    const roles = roleCounts(usage.stacks, usage.holes[HoleResult.RIVETED]);
    return (
        <Section title={m.dashboardAssemblyInsertedSection()}>
            <SimpleGrid cols={CARD_COLUMNS}>
                <ShareCard
                    title={m.dashboardAssemblyPartSourceTitle()}
                    shares={[
                        {
                            label: m.dashboardAssemblyPartSourcePicked(),
                            count: usage.pickedInserts
                        },
                        {
                            label: m.dashboardAssemblyPartSourceDeclared(),
                            count: usage.declaredInserts
                        }
                    ]}
                />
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
                    shares={[
                        RunPartRole.SCREW,
                        ...PART_ROLES,
                        RunPartRole.RIVET
                    ].map((role) => ({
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
        </Section>
    );
}

interface ConfigurationsCardProps {
    studios: AutoAssemblyUsageOut["studios"];
}

/** Each fastener studio's own dashboard, with its vendors, sizes and types; nothing before the fasteners load. */
function ConfigurationsCard({ studios }: ConfigurationsCardProps): ReactNode {
    if (studios.length === 0) {
        return null;
    }
    return (
        <Card>
            <Stack gap="xs">
                <Text fw={FontWeight.SEMI_BOLD}>
                    {m.dashboardAssemblyConfigurationsTitle()}
                </Text>
                <Text size="sm" c="dimmed">
                    {m.dashboardAssemblyConfigurationsDescription()}
                </Text>
                {studios.map((studio) => (
                    <Anchor
                        key={studio.kind}
                        href={partDashboardUrl(
                            studio.libraryId,
                            studio.elementId
                        )}
                    >
                        <Group gap={4}>
                            {studioLabel(studio.kind)}
                            <ArrowRightIcon size={IconSize.SMALL} />
                        </Group>
                    </Anchor>
                ))}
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

function fastenerLabel(fastener: FastenerType): string {
    switch (fastener) {
        case FastenerType.SCREW:
            return m.dashboardAssemblyFastenerScrew();
        case FastenerType.RIVET:
            return m.dashboardAssemblyFastenerRivet();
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
        case HoleResult.RIVETED:
            return m.dashboardAssemblyHoleRiveted();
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
        case RunPartRole.RIVET:
            return m.dashboardAssemblyRoleRivet();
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
        case FastenerKind.RIVET:
            return m.dashboardAssemblyStudioRivet();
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
