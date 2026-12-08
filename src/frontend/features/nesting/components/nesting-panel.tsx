import { Alert, Button, Group, Select, Stack, Text } from "@mantine/core";
import { LayoutIcon } from "@phosphor-icons/react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { checkLayout } from "nest-pack";
import {
    type FeatureStatus,
    type NestingOut,
    type SheetLayoutOut
} from "@backend/features/nesting/contract";
import { FeedbackTopic } from "@backend/features/feedback/contract";
import { type ElementPath } from "@backend/lib/onshape/path";
import {
    PageError,
    PageLoading,
    PageNotice,
    SectionNotice
} from "../../../components/app-notice";
import { AppIcon } from "../../../components/app-icon";
import { RefreshButton } from "../../../components/refresh-button";
import { SectionCard } from "../../../components/section";
import { sendOpenFeatureMessage } from "../../../lib/messages";
import { showSuccessToast } from "../../../lib/notifications";
import { IconSize, PrimaryColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import {
    useInsertSheetLayoutMutation,
    useNestingQuery,
    useWriteLayoutMutation
} from "../queries";
import {
    type Best,
    type ExportData,
    nestSheetLayout,
    type NestingRun,
    readSheetLayoutExport,
    toLayoutText
} from "../sheet-layout";
import { SheetPreview } from "./sheet-preview";

const PAGE_ICON = (
    <AppIcon
        icon={LayoutIcon}
        size={IconSize.PAGE}
        color={PrimaryColor.FILLED}
    />
);

interface NestingPanelProps {
    partStudio: ElementPath;
}

/** The Part Studio's Sheet layouts: one to lay out, or an offer to add one. */
export function NestingPanel({ partStudio }: NestingPanelProps): ReactNode {
    const nesting = useNestingQuery(partStudio);
    const [chosenId, setChosenId] = useState<string>();

    if (nesting.isPending) {
        return <PageLoading title={m.nestingLoading()} />;
    }
    if (nesting.isError) {
        return (
            <PageError
                title={m.nestingLoadFailed()}
                error={nesting.error}
                topic={FeedbackTopic.NESTING}
            />
        );
    }

    const refresh = (
        <RefreshButton
            loading={nesting.isFetching}
            onClick={() => void nesting.refetch()}
        />
    );
    const { sheetLayouts } = nesting.data;
    if (sheetLayouts.length === 0) {
        return (
            <AddSheetLayout
                partStudio={partStudio}
                nesting={nesting.data}
                refresh={refresh}
            />
        );
    }
    const chosen =
        sheetLayouts.find((feature) => feature.featureId === chosenId) ??
        sheetLayouts.find((feature) => !feature.suppressed) ??
        sheetLayouts[0];

    return (
        <Stack gap="md" p="md">
            {sheetLayouts.length > 1 && (
                <Select
                    label={m.nestingSheetLayoutLabel()}
                    data={sheetLayouts.map((feature) => ({
                        value: feature.featureId,
                        label: feature.name
                    }))}
                    value={chosen.featureId}
                    onChange={(value) => setChosenId(value ?? undefined)}
                    allowDeselect={false}
                />
            )}
            <SheetLayoutSection
                key={chosen.featureId}
                partStudio={partStudio}
                sheetLayout={chosen}
                refresh={refresh}
            />
        </Stack>
    );
}

interface AddSheetLayoutProps {
    partStudio: ElementPath;
    nesting: NestingOut;
    refresh: ReactNode;
}

/** No Sheet layout yet: offer to add one, which Nest's own layouts can't stand in for. */
function AddSheetLayout({
    partStudio,
    nesting,
    refresh
}: AddSheetLayoutProps): ReactNode {
    const insert = useInsertSheetLayoutMutation(partStudio);
    return (
        <PageNotice
            icon={PAGE_ICON}
            title={m.nestingAddTitle()}
            description={
                nesting.hasNest
                    ? m.nestingAddDescriptionNest()
                    : m.nestingAddDescription()
            }
            action={
                <Group gap="xs">
                    <Button
                        onClick={() => insert.mutate()}
                        loading={insert.isPending}
                        disabled={!nesting.canInsert}
                    >
                        {m.nestingAdd()}
                    </Button>
                    {refresh}
                </Group>
            }
        />
    );
}

interface SheetLayoutSectionProps {
    partStudio: ElementPath;
    sheetLayout: SheetLayoutOut;
    refresh: ReactNode;
}

/** One Sheet layout: what stops it being laid out, or the layout run. */
function SheetLayoutSection({
    partStudio,
    sheetLayout,
    refresh
}: SheetLayoutSectionProps): ReactNode {
    const read = useMemo(
        () =>
            sheetLayout.exportText === undefined
                ? undefined
                : readSheetLayoutExport(sheetLayout.exportText),
        [sheetLayout.exportText]
    );

    const openFeature = (
        <Button
            variant="default"
            onClick={() =>
                sendOpenFeatureMessage(partStudio, sheetLayout.featureId)
            }
        >
            {m.nestingOpenFeature()}
        </Button>
    );

    if (sheetLayout.suppressed) {
        return (
            <SectionNotice
                title={m.nestingSuppressedTitle()}
                description={m.nestingSuppressedDescription()}
                action={refresh}
            />
        );
    }
    if (!read) {
        return (
            <SectionNotice
                title={m.nestingNoPartsTitle()}
                description={m.nestingNoPartsDescription()}
                action={
                    <Group gap="xs">
                        {openFeature}
                        {refresh}
                    </Group>
                }
            />
        );
    }
    if ("error" in read) {
        return (
            <SectionNotice
                title={m.nestingExportUnreadableTitle()}
                description={read.error}
                action={refresh}
            />
        );
    }
    return (
        <LayoutRun
            partStudio={partStudio}
            featureId={sheetLayout.featureId}
            data={read.data}
            refresh={refresh}
        />
    );
}

interface LayoutRunProps {
    partStudio: ElementPath;
    featureId: string;
    data: ExportData;
    refresh: ReactNode;
}

/** Packs the export in the browser, shows the best layout, and writes it back. */
function LayoutRun({
    partStudio,
    featureId,
    data,
    refresh
}: LayoutRunProps): ReactNode {
    const write = useWriteLayoutMutation(partStudio);
    const run = useRef<NestingRun>(undefined);
    const [isRunning, setIsRunning] = useState(false);
    const [tries, setTries] = useState(0);
    const [best, setBest] = useState<Best>();
    const [tooBig, setTooBig] = useState<string[]>([]);
    const [status, setStatus] = useState<FeatureStatus>();

    useEffect(() => () => run.current?.stop(), []);

    const total = data.parts.reduce((sum, part) => sum + part.copies, 0);
    const checked = useMemo(
        () => (best ? checkLayout(data, best.layout) : undefined),
        [best, data]
    );
    const placedCount = checked?.placed.length ?? 0;

    const start = () => {
        run.current?.stop();
        setBest(undefined);
        setTries(0);
        setTooBig([]);
        setStatus(undefined);
        setIsRunning(true);
        const current = nestSheetLayout(data, {
            onBest: (found) => {
                setBest(found);
                setTooBig(found.tooBig);
            },
            onProgress: (progress) => setTries(progress.tries)
        });
        run.current = current;
        void current.done.then(
            (result) => {
                if (run.current !== current) return;
                setTooBig(result.tooBig);
                setIsRunning(false);
            },
            () => {
                if (run.current !== current) return;
                setIsRunning(false);
            }
        );
    };

    const stop = () => {
        run.current?.stop();
        setIsRunning(false);
    };

    const layoutText = best ? toLayoutText(best.layout) : undefined;
    const apply = () => {
        if (!layoutText) return;
        stop();
        write.mutate(
            { featureId, layout: layoutText },
            {
                onSuccess: (result) => {
                    setStatus(result.featureStatus);
                    if (
                        result.featureStatus === "OK" ||
                        result.featureStatus === "INFO"
                    ) {
                        showSuccessToast(m.nestingApplied());
                    }
                }
            }
        );
    };

    return (
        <SectionCard
            title={m.nestingLayoutTitle()}
            caption={m.nestingSheetSize({
                width: data.settings.sheet.width,
                height: data.settings.sheet.height,
                distance: data.settings.distance
            })}
            aside={refresh}
        >
            <Stack gap="sm" p="sm">
                <Group gap="xs">
                    {isRunning ? (
                        <Button variant="default" onClick={stop}>
                            {m.nestingStop()}
                        </Button>
                    ) : (
                        <Button
                            variant={best ? "default" : "filled"}
                            onClick={start}
                            disabled={write.isPending}
                        >
                            {best ? m.nestingStartAgain() : m.nestingStart()}
                        </Button>
                    )}
                    <Button
                        onClick={apply}
                        disabled={!layoutText}
                        loading={write.isPending}
                    >
                        {m.nestingApply()}
                    </Button>
                </Group>
                <Text size="sm" c="dimmed">
                    {best
                        ? m.nestingProgressPlaced({
                              placed: placedCount,
                              total,
                              sheets: best.sheets
                          })
                        : m.nestingProgressToPlace({ count: total })}{" "}
                    {(isRunning || tries > 0) &&
                        m.nestingTries({ count: tries })}
                </Text>
                {write.isPending && (
                    <Alert color="blue">{m.nestingApplying()}</Alert>
                )}
                {best && !layoutText && (
                    <Alert color="red">{m.nestingTooLong()}</Alert>
                )}
                {tooBig.length > 0 && (
                    <Alert color="yellow">
                        {m.nestingTooBig({ parts: tooBig.join(", ") })}
                    </Alert>
                )}
                {status && <FeatureStatusAlert status={status} />}
                {checked && best && (
                    <SheetPreview
                        data={data}
                        placed={checked.placed}
                        sheets={best.sheets}
                    />
                )}
            </Stack>
        </SectionCard>
    );
}

interface FeatureStatusAlertProps {
    status: FeatureStatus;
}

/** How Sheet layout rebuilt with the layout; a stale layout is a warning there. */
function FeatureStatusAlert({ status }: FeatureStatusAlertProps): ReactNode {
    switch (status) {
        case "OK":
        case "INFO":
            return <Alert color="green">{m.nestingStatusOk()}</Alert>;
        case "WARNING":
            return <Alert color="yellow">{m.nestingStatusWarning()}</Alert>;
        case "ERROR":
            return <Alert color="red">{m.nestingStatusError()}</Alert>;
        case "UNKNOWN":
            return <Alert color="gray">{m.nestingStatusUnknown()}</Alert>;
    }
}
