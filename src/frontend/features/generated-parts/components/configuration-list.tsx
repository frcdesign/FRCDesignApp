import "@mantine/data-grid/styles.layer.css";
import {
    ActionIcon,
    Anchor,
    Badge,
    Box,
    Card,
    Center,
    Chip,
    Group,
    Input,
    Loader,
    ScrollArea,
    Select,
    SimpleGrid,
    Splitter,
    Stack,
    Text,
    TextInput,
    useMantineTheme
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
    DataGrid,
    type DataGridColumnDef,
    useDataGrid
} from "@mantine/data-grid";
import {
    FunnelIcon,
    FunnelXIcon,
    ImageIcon,
    MagnifyingGlassIcon
} from "@phosphor-icons/react";
import { type ReactNode, useMemo, useState } from "react";
import type { InsertableOut } from "@backend/features/library/contract";
import {
    type ConfigurationKey,
    DEFAULT_CONFIGURATION_KEY,
    type Selection
} from "@backend/features/configurations/contract";
import { parseVendor } from "@backend/features/library/vendors";
import { useConfigurationQuery } from "../../insert/queries";
import { SectionError } from "../../../components/app-notice";
import {
    IconSize,
    PrimaryColor,
    StatusColor
} from "../../../lib/style-constants";
import { AppIcon } from "../../../components/app-icon";
import { CardThumbnail } from "../../thumbnails/components/thumbnail";
import { updateUiState, useUiState } from "../../../lib/ui-state";
import { m } from "../../../paraglide/messages";
import {
    type Catalog,
    catalogCategories,
    type CatalogCategory,
    type CatalogChoices,
    type CatalogColumn,
    type CatalogRow,
    catalogRowId,
    categoryExample,
    chooseCategory,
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

/** Few enough options to show as pills, as a head type's are. */
const MAX_PILL_OPTIONS = 5;

/** The results pane's, less the grid's border: the grid's own wrappers pass no percentage down. */
const PANE_HEIGHT = "calc(100cqh - 2px)";

/** The filters over the rows in a narrow panel: what the menu's title, search box and buttons leave of it. */
const STACKED_HEIGHT = "clamp(320px, calc(100dvh - 325px), 640px)";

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
    const theme = useMantineTheme();
    const isWide = useMediaQuery(`(min-width: ${theme.breakpoints.xs})`);
    const showFilters = useUiState((state) => state.catalogFilters);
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
    const categories = useMemo(
        () => catalogCategories(catalog.columns, shown),
        [catalog.columns, shown]
    );
    // Vendor is always a filter; any other column is while the search leaves it more than one value.
    const filters = useMemo(() => {
        const varying = new Set(varyingColumns(catalog.columns, searched));
        return catalog.columns.filter(
            (column) => isVendorColumn(column) || varying.has(column)
        );
    }, [catalog.columns, searched]);

    const filterOf = (column: CatalogColumn) => (
        <ColumnFilter
            key={column.id}
            column={column}
            rows={chosenRows(searched, choices, column.id)}
            chosen={choices[column.id]}
            onChange={(option) =>
                setChoices((current) => ({ ...current, [column.id]: option }))
            }
        />
    );

    const hasFilters =
        search !== "" ||
        Object.values(choices).some((option) => option !== undefined);

    const header = (
        <Group gap="xs" wrap="nowrap">
            <TextInput
                size="xs"
                flex={1}
                placeholder={m.catalogSearch()}
                leftSection={<MagnifyingGlassIcon />}
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
            />
            <ActionIcon
                size="input-xs"
                variant={showFilters ? "filled" : "default"}
                title={m.catalogFilters()}
                onClick={() => updateUiState({ catalogFilters: !showFilters })}
            >
                <FunnelIcon />
            </ActionIcon>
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
    );

    const filterPanel = (
        <Stack gap="xs">
            {filters.map(
                (column) =>
                    isPillFilter(column, searched, choices) && filterOf(column)
            )}
            {/* Two to a row in a narrow panel, so fewer scroll out of sight. */}
            <SimpleGrid cols={isWide ? 1 : 2} spacing="xs">
                {filters.map(
                    (column) =>
                        !isPillFilter(column, searched, choices) &&
                        filterOf(column)
                )}
            </SimpleGrid>
        </Stack>
    );

    const resultsHeight = showFilters ? PANE_HEIGHT : GRID_HEIGHT;
    const results = categories ? (
        <CategoryCards
            insertable={insertable}
            catalog={catalog}
            categories={categories}
            selectedKey={selectedKey}
            height={resultsHeight}
            onChoose={(category) =>
                setChoices((current) => chooseCategory(current, category))
            }
        />
    ) : (
        <CatalogGrid
            insertable={insertable}
            catalog={catalog}
            rows={shown}
            selectedKey={selectedKey}
            height={resultsHeight}
            onSelect={onSelect}
        />
    );

    let body = results;
    if (showFilters && isWide) {
        body = (
            <Splitter key="wide" h={GRID_HEIGHT}>
                <Splitter.Pane defaultSize="220px" min="160px" max="50%">
                    <ScrollArea h="100%" pr="sm">
                        {filterPanel}
                    </ScrollArea>
                </Splitter.Pane>
                <Splitter.Pane
                    defaultSize={100}
                    pl="sm"
                    className={classes.results}
                >
                    {results}
                </Splitter.Pane>
            </Splitter>
        );
    } else if (showFilters) {
        body = (
            <Splitter key="stacked" orientation="vertical" h={STACKED_HEIGHT}>
                <Splitter.Pane defaultSize="180px" min="60px" max="70%">
                    <ScrollArea h="100%" pb="sm">
                        {filterPanel}
                    </ScrollArea>
                </Splitter.Pane>
                <Splitter.Pane
                    defaultSize={100}
                    pt="sm"
                    className={classes.results}
                >
                    {results}
                </Splitter.Pane>
            </Splitter>
        );
    }
    return (
        <Stack gap="xs">
            <Box className={classes.header}>{header}</Box>
            {body}
        </Stack>
    );
}

/** Whether a filter's options, under the other filters, are few enough to show as pills. */
function isPillFilter(
    column: CatalogColumn,
    rows: CatalogRow[],
    choices: CatalogChoices
): boolean {
    return (
        filterOptions(
            column,
            chosenRows(rows, choices, column.id),
            choices[column.id]
        ).length <= MAX_PILL_OPTIONS
    );
}

/** The options some row holds, and the chosen one, so a choice the other filters empty can be taken back. */
function filterOptions(
    column: CatalogColumn,
    rows: CatalogRow[],
    chosen: string | undefined
): string[] {
    const held = new Set(
        optionCounts(column, rows).map(({ option }) => option)
    );
    return column.options.filter(
        (option) => held.has(option) || option === chosen
    );
}

interface ColumnFilterProps {
    column: CatalogColumn;
    /** The rows the other filters keep, which its options count. */
    rows: CatalogRow[];
    chosen: string | undefined;
    onChange: (option: string | undefined) => void;
}

function ColumnFilter(props: ColumnFilterProps): ReactNode {
    const { column, rows, chosen, onChange } = props;
    const countOf = new Map(
        optionCounts(column, rows).map(({ option, count }) => [option, count])
    );
    const data = filterOptions(column, rows, chosen);

    if (data.length <= MAX_PILL_OPTIONS) {
        return (
            <Input.Wrapper size="xs" label={columnLabel(column)}>
                <Chip.Group
                    value={chosen ?? null}
                    onChange={(option) => onChange(option)}
                >
                    <Group gap={6} wrap="wrap">
                        {data.map((option) => (
                            <Chip
                                key={option}
                                value={option}
                                size="sm"
                                // A radio doesn't uncheck itself, so a second click takes the choice back.
                                onClick={() => {
                                    if (option === chosen) onChange(undefined);
                                }}
                            >
                                {option}
                                {/* Faded, not dimmed, so it reads on a checked pill's fill too */}
                                <Text span size="xs" ml={6} opacity={0.6}>
                                    {countOf.get(option) ?? 0}
                                </Text>
                            </Chip>
                        ))}
                    </Group>
                </Chip.Group>
            </Input.Wrapper>
        );
    }

    return (
        <Select
            size="xs"
            label={columnLabel(column)}
            data={data}
            value={chosen ?? null}
            onChange={(option) => onChange(option ?? undefined)}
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

interface CategoryCardsProps {
    insertable: InsertableOut;
    catalog: Catalog;
    categories: CatalogCategory[];
    /** The configuration on screen, whose category is marked. */
    selectedKey: ConfigurationKey | undefined;
    /** The most it takes before it scrolls. */
    height: number | string;
    onChoose: (category: CatalogCategory) => void;
}

/** Too many rows to list: a card per kind of part, which narrows the filters to it. */
function CategoryCards(props: CategoryCardsProps): ReactNode {
    const { insertable, catalog, categories, selectedKey, height, onChoose } =
        props;
    const vendorColumn = catalog.columns.find(isVendorColumn);
    const selectedId =
        selectedKey === undefined ? undefined : catalogRowId(selectedKey);

    return (
        <ScrollArea.Autosize mah={height}>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                {categories.map((category) => (
                    <CategoryCard
                        key={category.id}
                        insertable={insertable}
                        category={category}
                        example={categoryExample(
                            catalog.columns,
                            category.rows
                        )}
                        vendorColumn={vendorColumn}
                        isSelected={category.rows.some(
                            (row) => row.id === selectedId
                        )}
                        onChoose={() => onChoose(category)}
                    />
                ))}
            </SimpleGrid>
        </ScrollArea.Autosize>
    );
}

interface CategoryCardProps {
    insertable: InsertableOut;
    category: CatalogCategory;
    /** The part its thumbnail shows. */
    example: CatalogRow;
    vendorColumn: CatalogColumn | undefined;
    isSelected: boolean;
    onChoose: () => void;
}

function CategoryCard(props: CategoryCardProps): ReactNode {
    const {
        insertable,
        category,
        example,
        vendorColumn,
        isSelected,
        onChoose
    } = props;
    const [title, ...details] = category.cells;
    const vendors = vendorColumn
        ? [
              ...new Set(
                  category.rows.flatMap(
                      (row) => row.cells[vendorColumn.id] ?? []
                  )
              )
          ]
        : [];

    return (
        <Card
            p="xs"
            className={classes.category}
            data-category-id={category.id}
            data-selected={isSelected || undefined}
            onClick={onChoose}
        >
            <Group gap="sm" wrap="nowrap">
                <CardThumbnail
                    smallThumbnailUrl={insertable.smallThumbnailUrl}
                    largeThumbnailUrl={insertable.largeThumbnailUrl}
                    target={{
                        elementId: insertable.elementId,
                        microversionId: insertable.microversionId,
                        configurationKey:
                            example.configurationKey ||
                            DEFAULT_CONFIGURATION_KEY,
                        isGenerated: insertable.isGenerated,
                        renderSource: {
                            insertableId: insertable.id,
                            selection: example.selection,
                            isGenerated: insertable.isGenerated
                        }
                    }}
                />
                <Stack gap={2} miw={0}>
                    <Group gap={6} align="baseline">
                        <Text fw={500}>{title?.option ?? insertable.name}</Text>
                        {details.map(({ column, option }) => (
                            <Text key={column.id} c={StatusColor.DIMMED}>
                                {option}
                            </Text>
                        ))}
                    </Group>
                    {vendors.length > 0 && (
                        <Group gap={4} wrap="wrap" mt={2}>
                            {vendors.map((vendor) => (
                                <VendorBadge key={vendor} name={vendor} />
                            ))}
                        </Group>
                    )}
                    <Text size="xs" c={StatusColor.DIMMED}>
                        {m.catalogCategoryParts({
                            count: category.rows.length
                        })}
                    </Text>
                </Stack>
            </Group>
        </Card>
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
            color={StatusColor.INFO}
            variant="light"
            title={name}
            // Its label ellipsizes, which otherwise lets a narrow grid squeeze its column.
            miw="max-content"
        >
            {vendorBadgeText(name)}
        </Badge>
    );
}

interface RowPreviewProps {
    insertable: InsertableOut;
    row: CatalogRow;
}

/** An icon whose hover shows the row's part, as a card's thumbnail does, rendered only once hovered: a render per row would be too many. */
function RowPreview(props: RowPreviewProps): ReactNode {
    const { insertable, row } = props;
    return (
        <CardThumbnail
            largeThumbnailUrl={insertable.largeThumbnailUrl}
            target={{
                elementId: insertable.elementId,
                microversionId: insertable.microversionId,
                configurationKey: row.configurationKey,
                isGenerated: insertable.isGenerated,
                renderSource: {
                    insertableId: insertable.id,
                    selection: row.selection,
                    isGenerated: insertable.isGenerated
                }
            }}
            trigger={
                <AppIcon
                    icon={ImageIcon}
                    size={IconSize.SMALL}
                    color={PrimaryColor.FILLED}
                />
            }
        />
    );
}

interface CatalogGridProps {
    insertable: InsertableOut;
    catalog: Catalog;
    /** What the filters keep. */
    rows: CatalogRow[];
    selectedKey: ConfigurationKey | undefined;
    height: number | string;
    onSelect: (selection: Selection) => void;
}

function CatalogGrid(props: CatalogGridProps): ReactNode {
    const { insertable, catalog, rows, selectedKey, height, onSelect } = props;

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
            height={height}
            stickyHeader
            highlightOnHover
            withTableBorder
            onRowClick={(row) => onSelect(row.original.selection)}
            emptyState={m.catalogNoParts()}
        />
    );
}
