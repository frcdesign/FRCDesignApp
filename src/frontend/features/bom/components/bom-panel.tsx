import {
    Button,
    Group,
    Menu,
    NumberInput,
    SegmentedControl,
    Select,
    Stack
} from "@mantine/core";
import { CopyIcon, FileCsvIcon, TableIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import {
    type BomItem,
    type BomReportOut
} from "@backend/features/bom/contract";
import { FeedbackTopic } from "@backend/features/feedback/contract";
import { type ElementPath } from "@backend/lib/onshape/path";
import { AppIcon } from "../../../components/app-icon";
import { MenuButton } from "../../../components/app-menu";
import {
    PageError,
    PageLoading,
    SectionError,
    SectionLoading,
    SectionNotice
} from "../../../components/app-notice";
import { Callout } from "../../../components/callout";
import { RefreshButton } from "../../../components/refresh-button";
import { showErrorToast, showSuccessToast } from "../../../lib/notifications";
import { HoldScope, useRateLimitHold } from "../../../lib/rate-limit-holds";
import { Status } from "../../../lib/status";
import { IconSize, PrimaryColor } from "../../../lib/style-constants";
import {
    BomGroupBy,
    BomView,
    updateUiState,
    useUiState
} from "../../../lib/ui-state";
import { useUnitInfo } from "../../../lib/unit-info";
import { m } from "../../../paraglide/messages";
import {
    childrenOf,
    groupItems,
    listAssemblies,
    mergeParts,
    placeItems
} from "../bom-data";
import { isEmptyCutList, toCutList } from "../cut-list";
import {
    downloadCsv,
    type ExportTable,
    toCutsTable,
    toPartsTable,
    toTsv
} from "../export";
import { itemStockName, toLengthDisplay } from "../format";
import { useBomCutsQuery, useBomReportQuery } from "../queries";
import { CutsView } from "./cuts-view";
import { LengthInput } from "./length-input";
import { PartsView } from "./parts-view";

/** The value the assembly picker has for the whole of it. */
const WHOLE = "whole";

const MAX_QUANTITY = 100;

/** Pixels, for the input beside a picker. */
const SIDE_INPUT_WIDTH = 96;

const EMPTY_ICON = (
    <AppIcon
        icon={TableIcon}
        size={IconSize.PAGE}
        color={PrimaryColor.FILLED}
    />
);

interface BomPanelProps {
    assembly: ElementPath;
}

/** The open assembly's parts, or what to cut for them. */
export function BomPanel({ assembly }: BomPanelProps): ReactNode {
    const view = useUiState((state) => state.bomView);
    const groupBy = useUiState((state) => state.bomGroupBy);
    const isByAssembly = useUiState((state) => state.bomCutsByAssembly);
    const unitInfo = useUnitInfo();
    const hold = useRateLimitHold(HoldScope.BOM);
    const report = useBomReportQuery(assembly);
    const cuts = useBomCutsQuery(assembly, report.data, report.dataUpdatedAt);
    const [assemblyId, setAssemblyId] = useState<string>();
    const [quantity, setQuantity] = useState(1);

    if (report.isPending) {
        return <PageLoading title={m.bomLoading()} />;
    }
    if (report.isError) {
        return (
            <PageError
                title={m.bomLoadFailed()}
                error={report.error}
                topic={FeedbackTopic.BOM}
            />
        );
    }

    const display = toLengthDisplay(unitInfo);
    const placed = placeItems(
        childrenOf(report.data.children, assemblyId),
        quantity
    );
    const isCuts = view === BomView.CUTS;
    const stockOf = (item: BomItem): string | undefined =>
        itemStockName(item, cuts.data, display);
    const partGroups = groupItems(placed, groupBy, stockOf).map((group) => ({
        ...group,
        items: mergeParts(group.items)
    }));
    const cutGroups =
        cuts.data &&
        groupItems(placed, isByAssembly ? BomGroupBy.ASSEMBLY : BomGroupBy.NONE)
            .map((group) => ({
                ...group,
                items: toCutList(group.items, cuts.data)
            }))
            .filter((group) => !isEmptyCutList(group.items));

    const toTable = (): ExportTable =>
        isCuts
            ? toCutsTable(cutGroups ?? [], display)
            : toPartsTable(
                  partGroups,
                  groupBy === BomGroupBy.ASSEMBLY,
                  stockOf
              );

    const renderCuts = (): ReactNode => {
        if (cuts.isError) {
            return hold ? (
                <Callout status={Status.WARNING} text={hold} />
            ) : (
                <SectionError
                    title={m.bomMeasureFailed()}
                    error={cuts.error}
                    topic={FeedbackTopic.BOM}
                    action={
                        <Button onClick={() => void cuts.refetch()}>
                            {m.bomMeasureRetry()}
                        </Button>
                    }
                />
            );
        }
        if (!cutGroups) {
            return <SectionLoading title={m.bomMeasuring()} />;
        }
        return cutGroups.length === 0 ? (
            <SectionNotice icon={EMPTY_ICON} title={m.bomNoCuts()} />
        ) : (
            <CutsView groups={cutGroups} display={display} />
        );
    };

    const renderParts = (): ReactNode =>
        partGroups.length === 0 ? (
            <SectionNotice icon={EMPTY_ICON} title={m.bomNoParts()} />
        ) : (
            <>
                {/* The parts are all here without their stock */}
                {cuts.isError && (
                    <Callout
                        status={Status.WARNING}
                        text={hold ?? m.bomMeasureFailed()}
                    />
                )}
                <PartsView
                    groups={partGroups}
                    groupBy={groupBy}
                    stockOf={stockOf}
                />
            </>
        );

    return (
        <Stack gap="md" p="md">
            <Group gap="xs" wrap="nowrap">
                <SegmentedControl
                    flex={1}
                    value={view}
                    onChange={(value) => updateUiState({ bomView: value })}
                    data={[
                        { value: BomView.PARTS, label: m.bomPartsView() },
                        { value: BomView.CUTS, label: m.bomCutsView() }
                    ]}
                />
                <ExportMenu
                    toTable={toTable}
                    name={isCuts ? m.bomCutsView() : m.bomPartsView()}
                    isDisabled={isCuts && !cutGroups}
                />
                <RefreshButton
                    loading={report.isFetching}
                    onClick={() => void report.refetch()}
                />
            </Group>
            <Group gap="sm" wrap="nowrap" align="start">
                <AssemblySelect
                    report={report.data}
                    assemblyId={assemblyId}
                    onChange={setAssemblyId}
                />
                <NumberInput
                    label={m.bomQuantityInput()}
                    w={SIDE_INPUT_WIDTH}
                    min={1}
                    max={MAX_QUANTITY}
                    allowDecimal={false}
                    clampBehavior="strict"
                    value={quantity}
                    onChange={(value) => setQuantity(Number(value) || 1)}
                />
            </Group>
            <Group gap="sm" wrap="nowrap" align="start">
                {isCuts ? (
                    <CutOptions />
                ) : (
                    <Select
                        flex={1}
                        label={m.bomGroupBy()}
                        allowDeselect={false}
                        value={groupBy}
                        onChange={(value) =>
                            value && updateUiState({ bomGroupBy: value })
                        }
                        data={[
                            {
                                value: BomGroupBy.VENDOR,
                                label: m.bomGroupByVendor()
                            },
                            {
                                value: BomGroupBy.ASSEMBLY,
                                label: m.bomGroupByAssembly()
                            },
                            {
                                value: BomGroupBy.MATERIAL,
                                label: m.bomGroupByMaterial()
                            },
                            {
                                value: BomGroupBy.NONE,
                                label: m.bomGroupByNone()
                            }
                        ]}
                    />
                )}
            </Group>
            {isCuts ? renderCuts() : renderParts()}
        </Stack>
    );
}

interface AssemblySelectProps {
    report: BomReportOut;
    assemblyId: string | undefined;
    /** Undefined for the whole assembly. */
    onChange: (assemblyId: string | undefined) => void;
}

/** Each subassembly, set in as deep as it is. */
function AssemblySelect(props: AssemblySelectProps): ReactNode {
    const { report, assemblyId, onChange } = props;
    const choices = listAssemblies(report.children);
    const isKnown = choices.some((each) => each.assembly.id === assemblyId);

    return (
        <Select
            flex={1}
            label={m.bomAssembly()}
            allowDeselect={false}
            value={(isKnown && assemblyId) || WHOLE}
            onChange={(value) =>
                onChange(value === WHOLE || !value ? undefined : value)
            }
            data={[
                { value: WHOLE, label: m.bomWholeAssembly() },
                ...choices.map(({ assembly, depth }) => ({
                    value: assembly.id,
                    label: "\u2003".repeat(depth) + assembly.name
                }))
            ]}
        />
    );
}

enum CutGroupBy {
    STOCK = "stock",
    ASSEMBLY = "assembly"
}

function CutOptions(): ReactNode {
    const isByAssembly = useUiState((state) => state.bomCutsByAssembly);
    const kerf = useUiState((state) => state.bomSawKerf);
    const display = toLengthDisplay(useUnitInfo());

    return (
        <>
            <Select
                flex={1}
                label={m.bomGroupBy()}
                allowDeselect={false}
                value={isByAssembly ? CutGroupBy.ASSEMBLY : CutGroupBy.STOCK}
                onChange={(value) =>
                    updateUiState({
                        bomCutsByAssembly: value === CutGroupBy.ASSEMBLY
                    })
                }
                data={[
                    { value: CutGroupBy.STOCK, label: m.bomGroupByStock() },
                    {
                        value: CutGroupBy.ASSEMBLY,
                        label: m.bomGroupByAssembly()
                    }
                ]}
            />
            {!isByAssembly && (
                <LengthInput
                    label={m.bomSawKerf()}
                    w={SIDE_INPUT_WIDTH}
                    value={kerf}
                    display={display}
                    onChange={(value) =>
                        updateUiState({ bomSawKerf: value ?? 0 })
                    }
                />
            )}
        </>
    );
}

interface ExportMenuProps {
    toTable: () => ExportTable;
    /** The file's, less its extension. */
    name: string;
    isDisabled: boolean;
}

function ExportMenu(props: ExportMenuProps): ReactNode {
    const { toTable, name, isDisabled } = props;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(toTsv(toTable()));
            showSuccessToast(m.bomCopied());
        } catch (error) {
            console.error(error);
            showErrorToast(m.bomCopyFailed());
        }
    };

    return (
        <MenuButton>
            <Menu.Item
                disabled={isDisabled}
                leftSection={<CopyIcon />}
                onClick={() => void copy()}
            >
                {m.bomCopy()}
            </Menu.Item>
            <Menu.Item
                disabled={isDisabled}
                leftSection={<FileCsvIcon />}
                onClick={() => downloadCsv(toTable(), name)}
            >
                {m.bomDownloadCsv()}
            </Menu.Item>
        </MenuButton>
    );
}
