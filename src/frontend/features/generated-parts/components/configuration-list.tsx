import "@mantine/data-grid/styles.layer.css";
import {
    ActionIcon,
    Anchor,
    Badge,
    Box,
    Center,
    Flex,
    Group,
    Loader,
    MultiSelect,
    SimpleGrid,
    Stack,
    Text,
    TextInput
} from "@mantine/core";
import {
    DataGrid,
    type DataGridColumnDef,
    useDataGrid
} from "@mantine/data-grid";
import {
    FunnelXIcon,
    ImageIcon,
    MagnifyingGlassIcon
} from "@phosphor-icons/react";
import { type ReactNode, useMemo, useState } from "react";
import type { InsertableOut } from "@backend/features/library/contract";
import type {
    ConfigurationKey,
    Selection
} from "@backend/features/configurations/contract";
import { parseVendor } from "@backend/features/library/vendors";
import { useConfigurationQuery } from "../../insert/queries";
import { SectionError } from "../../../components/app-notice";
import {
    IconSize,
    PrimaryColor,
    StatusColor
} from "../../../lib/style-constants";
import { AppHoverCard } from "../../../components/app-hover-card";
import { AppIcon } from "../../../components/app-icon";
import { PreviewImageCard } from "../../thumbnails/components/thumbnail";
import { m } from "../../../paraglide/messages";
import {
    type Catalog,
    type CatalogChoices,
    type CatalogColumn,
    type CatalogRow,
    catalogRowId,
    chosenRows,
    isVendorColumn,
    optionCounts,
    searchCatalogRows,
    toCatalog,
    varyingColumns
} from "../catalog";
import classes from "./configuration-list.module.css";

const PART_NUMBER_COLUMN_ID = "partNumber";
const PREVIEW_COLUMN_ID = "preview";
const PREVIEW_COLUMN_WIDTH = 36;

/** The grid's height, which a virtualized grid needs. */
const GRID_HEIGHT = 420;

/** More rows than draw at once without lag: a studio's screws, not its nuts. */
const VIRTUALIZED_ROWS = 200;

// An xs grid's and a small badge's characters and padding, so a column fits its longest text without measuring rows it hasn't drawn.
const CHARACTER_WIDTH = 6.5;
const CELL_PADDING = 20;
const SORT_ICON_WIDTH = 20;
const BADGE_CHARACTER_WIDTH = 7.5;
const BADGE_PADDING = 16;

function textWidth(text: string | undefined): number {
    return Math.ceil((text?.length ?? 0) * CHARACTER_WIDTH);
}

function badgeWidth(text: string): number {
    return Math.ceil(text.length * BADGE_CHARACTER_WIDTH) + BADGE_PADDING;
}

function columnWidth(header: string, cellWidths: number[]): number {
    return (
        Math.max(textWidth(header) + SORT_ICON_WIDTH, ...cellWidths) +
        CELL_PADDING
    );
}

function columnLabel(column: CatalogColumn): string {
    return isVendorColumn(column) ? m.catalogVendor() : column.name;
}

interface ConfigurationListProps {
    insertable: InsertableOut;
    /** The configuration on screen, whose row is marked. */
    selectedKey: ConfigurationKey | undefined;
    onSelect: (selection: Selection) => void;
}

/** Every configuration of a generated studio as a row, with filters to narrow them, as McMaster-Carr lists a product's sizes. */
export function ConfigurationList(props: ConfigurationListProps): ReactNode {
    const { insertable, selectedKey, onSelect } = props;
    const query = useConfigurationQuery(
        insertable.id,
        insertable.microversionId
    );
    const catalog = useMemo(
        () =>
            query.data ? toCatalog(query.data, insertable.vendors) : undefined,
        [query.data, insertable.vendors]
    );

    if (query.isError) {
        return (
            <SectionError title={m.catalogLoadFailed()} error={query.error} />
        );
    }
    if (!catalog) {
        return (
            <Center my="md">
                <Loader />
            </Center>
        );
    }
    return (
        <CatalogList
            insertable={insertable}
            catalog={catalog}
            selectedKey={selectedKey}
            onSelect={onSelect}
        />
    );
}

interface CatalogListProps {
    insertable: InsertableOut;
    catalog: Catalog;
    selectedKey: ConfigurationKey | undefined;
    onSelect: (selection: Selection) => void;
}

function CatalogList(props: CatalogListProps): ReactNode {
    const { insertable, catalog, selectedKey, onSelect } = props;
    const [search, setSearch] = useState("");
    const [choices, setChoices] = useState<CatalogChoices>({});

    const searched = useMemo(
        () => searchCatalogRows(catalog, search),
        [catalog, search]
    );
    const shown = useMemo(
        () => chosenRows(searched, choices),
        [searched, choices]
    );
    // Vendor is always a filter; any other column is while the search leaves it more than one value.
    const filters = useMemo(() => {
        const varying = new Set(varyingColumns(catalog.columns, searched));
        return catalog.columns.filter(
            (column) => isVendorColumn(column) || varying.has(column)
        );
    }, [catalog.columns, searched]);

    const hasFilters =
        search !== "" ||
        Object.values(choices).some((options) => options && options.length > 0);

    return (
        <Flex direction={{ base: "column", xs: "row" }} gap="sm">
            <Stack gap="xs" w={{ base: "100%", xs: 180 }} flex="none">
                <Group gap="xs" wrap="nowrap">
                    <TextInput
                        size="xs"
                        flex={1}
                        placeholder={m.catalogSearch()}
                        leftSection={<MagnifyingGlassIcon />}
                        value={search}
                        onChange={(event) =>
                            setSearch(event.currentTarget.value)
                        }
                    />
                    <ActionIcon
                        size="input-xs"
                        variant="default"
                        title={m.catalogClearFilters()}
                        disabled={!hasFilters}
                        onClick={() => {
                            setSearch("");
                            setChoices({});
                        }}
                    >
                        <FunnelXIcon />
                    </ActionIcon>
                </Group>
                {/* Two to a row in a narrow panel, so the grid isn't pushed out of sight. */}
                <SimpleGrid cols={{ base: 2, xs: 1 }} spacing="xs">
                    {filters.map((column) => (
                        <ColumnFilter
                            key={column.id}
                            column={column}
                            rows={chosenRows(searched, choices, column.id)}
                            chosen={choices[column.id] ?? []}
                            onChange={(options) =>
                                setChoices((current) => ({
                                    ...current,
                                    [column.id]: options
                                }))
                            }
                        />
                    ))}
                </SimpleGrid>
            </Stack>
            <Box flex={1} miw={0}>
                <CatalogGrid
                    insertable={insertable}
                    catalog={catalog}
                    rows={shown}
                    selectedKey={selectedKey}
                    onSelect={onSelect}
                />
            </Box>
        </Flex>
    );
}

interface ColumnFilterProps {
    column: CatalogColumn;
    /** The rows the other filters keep, which its options count. */
    rows: CatalogRow[];
    chosen: string[];
    onChange: (options: string[]) => void;
}

function ColumnFilter(props: ColumnFilterProps): ReactNode {
    const { column, rows, chosen, onChange } = props;
    const counts = optionCounts(column, rows);
    const countOf = new Map(counts.map(({ option, count }) => [option, count]));
    // A chosen option the other filters leave no row of stays, so it can be taken out.
    const data = column.options.filter(
        (option) => countOf.has(option) || chosen.includes(option)
    );

    return (
        <MultiSelect
            size="xs"
            label={columnLabel(column)}
            data={data}
            value={chosen}
            onChange={onChange}
            searchable
            clearable
            renderOption={({ option }) => (
                <Group justify="space-between" wrap="nowrap" flex={1}>
                    <span>{option.label}</span>
                    <Text size="xs" c={StatusColor.DIMMED}>
                        {countOf.get(option.value) ?? 0}
                    </Text>
                </Group>
            )}
        />
    );
}

interface VendorBadgeProps {
    /** The Vendor option's name. */
    name: string;
}

/** A known vendor's code, as tags show it elsewhere; Generic's own name. */
function vendorBadgeText(name: string): string {
    return parseVendor(name) ?? name;
}

function VendorBadge(props: VendorBadgeProps): ReactNode {
    const { name } = props;
    return (
        <Badge
            size="sm"
            color={parseVendor(name) ? StatusColor.INFO : "gray"}
            variant="light"
            title={name}
        >
            {vendorBadgeText(name)}
        </Badge>
    );
}

interface RowPreviewProps {
    insertable: InsertableOut;
    row: CatalogRow;
}

/** An icon whose card shows the row's part, rendered only once hovered: a render per row would be too many. */
function RowPreview(props: RowPreviewProps): ReactNode {
    const { insertable, row } = props;
    return (
        <AppHoverCard
            position="right"
            middlewares={{ flip: false, shift: { crossAxis: true } }}
            openDelay={150}
            closeDelay={50}
            arrowSize={20}
            padding="xs"
            // Held open while the model is turned.
            interactive
            target={
                <AppIcon
                    icon={ImageIcon}
                    size={IconSize.SMALL}
                    color={PrimaryColor.FILLED}
                />
            }
        >
            <PreviewImageCard
                path={insertable.path}
                insertableId={insertable.id}
                microversionId={insertable.microversionId}
                configurationKey={row.configurationKey}
                selection={row.selection}
                isGenerated={insertable.isGenerated}
            />
        </AppHoverCard>
    );
}

interface CatalogGridProps {
    insertable: InsertableOut;
    catalog: Catalog;
    /** What the filters keep. */
    rows: CatalogRow[];
    selectedKey: ConfigurationKey | undefined;
    onSelect: (selection: Selection) => void;
}

function CatalogGrid(props: CatalogGridProps): ReactNode {
    const { insertable, catalog, rows, selectedKey, onSelect } = props;

    const columns = useMemo(
        (): DataGridColumnDef<CatalogRow>[] => [
            {
                id: PREVIEW_COLUMN_ID,
                header: "",
                size: PREVIEW_COLUMN_WIDTH,
                cell: ({ row }) => (
                    <RowPreview insertable={insertable} row={row.original} />
                )
            },
            ...catalog.columns.map((column): DataGridColumnDef<CatalogRow> => {
                const header = columnLabel(column);
                const definition: DataGridColumnDef<CatalogRow> = {
                    id: column.id,
                    header,
                    size: columnWidth(
                        header,
                        isVendorColumn(column)
                            ? column.options.map((option) =>
                                  badgeWidth(vendorBadgeText(option))
                              )
                            : column.options.map(textWidth)
                    ),
                    accessorFn: (row) => row.cells[column.id],
                    enableSorting: true,
                    sortFn: (a, b, id) =>
                        (a.original.ranks[id] ?? 0) -
                        (b.original.ranks[id] ?? 0),
                    sortUndefined: "last"
                };
                if (isVendorColumn(column)) {
                    definition.cell = ({ row }) => {
                        const name = row.original.cells[column.id];
                        return name && <VendorBadge name={name} />;
                    };
                }
                return definition;
            }),
            {
                id: PART_NUMBER_COLUMN_ID,
                header: m.catalogPartNumber(),
                size: columnWidth(
                    m.catalogPartNumber(),
                    catalog.rows.map((row) => textWidth(row.partNumber))
                ),
                accessorFn: (row) => row.partNumber ?? "",
                enableSorting: true,
                cell: ({ row }) =>
                    row.original.url ? (
                        <Anchor
                            href={row.original.url}
                            target="_blank"
                            size="sm"
                            onClick={(event) => event.stopPropagation()}
                        >
                            {row.original.partNumber}
                        </Anchor>
                    ) : (
                        row.original.partNumber
                    )
            }
        ],
        [insertable, catalog]
    );

    // Vendor always shows; any other column while the rows differ in it, as the rest say nothing a row doesn't share.
    const columnVisibility: Record<string, boolean> = {
        // The selection's checkbox column: a row is chosen by clicking it.
        __select__: false,
        [PART_NUMBER_COLUMN_ID]: rows.some((row) => row.partNumber)
    };
    for (const column of catalog.columns) {
        columnVisibility[column.id] =
            isVendorColumn(column) || varyingColumns([column], rows).length > 0;
    }

    const store = useDataGrid({
        data: rows,
        columns,
        getRowId: (row) => row.id,
        withSorting: true,
        size: "xs",
        columnVisibility,
        withRowSelection: true,
        enableMultiRowSelection: false,
        rowSelection:
            selectedKey === undefined
                ? {}
                : { [catalogRowId(selectedKey)]: true }
    });

    return (
        <DataGrid
            store={store}
            classNames={{ tr: classes.row, virtualRow: classes.row }}
            virtualize={rows.length > VIRTUALIZED_ROWS ? "rows" : undefined}
            tableLayout="auto"
            height={GRID_HEIGHT}
            stickyHeader
            highlightOnHover
            withTableBorder
            onRowClick={(row) => onSelect(row.original.selection)}
            emptyState={m.catalogNoParts()}
        />
    );
}
