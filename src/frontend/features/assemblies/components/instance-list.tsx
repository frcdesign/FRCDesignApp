import {
    ActionIcon,
    filterTreeData,
    getTreeExpandedState,
    Menu,
    type RenderTreeNodePayload,
    Select,
    Stack,
    Text,
    TextInput,
    Tooltip,
    Tree,
    type TreeStore
} from "@mantine/core";
import {
    ArrowsInLineVerticalIcon,
    ArrowsOutLineVerticalIcon,
    CaretDownIcon,
    CaretRightIcon,
    CaretUpIcon,
    CubeIcon,
    EyeIcon,
    EyeSlashIcon,
    FolderSimpleIcon,
    MagnifyingGlassIcon,
    StackIcon
} from "@phosphor-icons/react";
import { type MouseEvent, type ReactNode, useMemo, useState } from "react";
import type {
    PartCategory,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { categoryName, PART_CATEGORIES } from "../category-name";
import { useHover, useIsHovered } from "../hovering";
import type { Instance } from "../instance-tree";
import styles from "./instance-list.module.css";
import { SubAssemblyIcon } from "./sub-assembly-icon";
import { ViewerMenu } from "./viewer-menu";

interface InstanceListProps {
    /** Of only the parts in `category`, when there's one. */
    instances: Instance[];
    /** Every part, whatever its category. */
    parts: readonly ScenePart[];
    category?: PartCategory;
    onCategory: (category: PartCategory | undefined) => void;
    /** Its selection is each row that's wholly picked. */
    store: TreeStore;
    /** What's searched for. */
    query: string;
    onQuery: (query: string) => void;
    selected: ReadonlySet<string>;
    hidden: ReadonlySet<string>;
    /** Picks these too, or no longer. */
    onToggle: (parts: string[]) => void;
    onHide: (parts: string[], isHidden: boolean) => void;
    /** Before the menu opens for a row, or for none. */
    onMenu: (instance: Instance | undefined) => void;
    menuItems: ReactNode;
    onIsolate: (parts: string[]) => void;
}

/** The assembly's parts and assemblies, as a CAD program lists them. */
export function InstanceList(props: InstanceListProps): ReactNode {
    const { instances, parts, category, onCategory } = props;
    const { store, hidden, onToggle, onHide, onMenu, onIsolate } = props;
    const { menuItems, query, onQuery, selected } = props;
    const [menuRow, setMenuRow] = useState<Instance>();
    const shown = useMemo(() => filter(instances, query), [instances, query]);

    const categories = PART_CATEGORIES.flatMap((value) => {
        const { length } = parts.filter((part) => part.category === value);
        const label = m.assemblyViewerCategoryCount({
            category: categoryName(value),
            count: length
        });
        return length ? [{ value, label }] : [];
    });

    const search = (value: string) => {
        onQuery(value);
        store.setExpandedState(
            value.trim()
                ? getTreeExpandedState(filter(instances, value), "*")
                : {}
        );
    };

    const openMenu = (row: Instance | undefined) => {
        setMenuRow(row);
        onMenu(row);
    };

    return (
        <>
            <Stack gap="xs" m="sm">
                <TextInput
                    placeholder={m.assemblyViewerSearch()}
                    leftSection={<MagnifyingGlassIcon size={IconSize.SMALL} />}
                    value={query}
                    onChange={(event) => search(event.currentTarget.value)}
                />
                <Select
                    placeholder={m.assemblyViewerAllCategories()}
                    value={category ?? null}
                    onChange={(value) => onCategory(value ?? undefined)}
                    data={categories}
                    clearable
                />
            </Stack>
            {shown.length === 0 && (
                <Text c={StatusColor.DIMMED} mx="sm">
                    {m.assemblyViewerNoMatches()}
                </Text>
            )}
            <ViewerMenu
                items={
                    <>
                        {menuItems}
                        <ExpandMenuItems
                            instances={shown}
                            row={menuRow}
                            store={store}
                        />
                    </>
                }
                className={styles.rows}
                onContextMenuCapture={() => openMenu(undefined)}
            >
                <Tree
                    data={shown}
                    store={store}
                    expandOnClick={false}
                    expandOnSpace={false}
                    allowRangeSelection={false}
                    renderNode={(node) => (
                        <InstanceRow
                            {...node}
                            picked={selected}
                            hidden={hidden}
                            onToggle={onToggle}
                            onHide={onHide}
                            onMenu={openMenu}
                            onIsolate={onIsolate}
                        />
                    )}
                />
            </ViewerMenu>
        </>
    );
}

function filter(instances: Instance[], query: string): Instance[] {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return instances;
    return filterTreeData(instances, query, (_, node) => {
        const { label, detail } = node as Instance;
        const text = `${label} ${detail}`.toLowerCase();
        return words.every((word) => text.includes(word));
    }) as Instance[];
}

interface ExpandMenuItemsProps {
    instances: Instance[];
    /** The one the menu is for, if it's for one. */
    row: Instance | undefined;
    store: TreeStore;
}

function ExpandMenuItems(props: ExpandMenuItemsProps): ReactNode {
    const { instances, row, store } = props;
    const { expandedState } = store;
    const branches = branchesOf(instances);
    if (branches.length === 0) return null;
    const isRowOpen = row && expandedState[row.value];
    const RowIcon = isRowOpen ? CaretUpIcon : CaretDownIcon;
    const expandAll = () =>
        store.setExpandedState(
            Object.fromEntries(branches.map((value) => [value, true]))
        );
    return (
        <>
            <Menu.Divider />
            {row?.children && (
                <Menu.Item
                    leftSection={<RowIcon size={IconSize.SMALL} />}
                    onClick={() => store.toggleExpanded(row.value)}
                >
                    {isRowOpen
                        ? m.assemblyViewerCollapse()
                        : m.assemblyViewerExpand()}
                </Menu.Item>
            )}
            {!branches.every((value) => expandedState[value]) && (
                <Menu.Item
                    leftSection={
                        <ArrowsOutLineVerticalIcon size={IconSize.SMALL} />
                    }
                    onClick={expandAll}
                >
                    {m.assemblyViewerExpandAll()}
                </Menu.Item>
            )}
            {branches.some((value) => expandedState[value]) && (
                <Menu.Item
                    leftSection={
                        <ArrowsInLineVerticalIcon size={IconSize.SMALL} />
                    }
                    onClick={() => store.setExpandedState({})}
                >
                    {m.assemblyViewerCollapseAll()}
                </Menu.Item>
            )}
        </>
    );
}

/** Each row that has others inside it. */
function branchesOf(instances: Instance[]): string[] {
    return instances.flatMap(({ value, children }) =>
        children ? [value, ...branchesOf(children)] : []
    );
}

type InstanceRowProps = RenderTreeNodePayload &
    Pick<
        InstanceListProps,
        "hidden" | "onToggle" | "onHide" | "onMenu" | "onIsolate"
    > & { picked: ReadonlySet<string> };

function InstanceRow(props: InstanceRowProps): ReactNode {
    const { node, expanded, hasChildren, elementProps, store } = props;
    const { picked, hidden, onToggle, onHide, onMenu, onIsolate } = props;
    const hover = useHover();
    const instance = node as Instance;
    const { value, label, detail, parts, assembly, isFolder } = instance;
    const isClosed = hasChildren && !expanded;
    const isHovered = useIsHovered(parts, isClosed);
    const isPartlyPicked = isClosed && parts.some((id) => picked.has(id));
    const isHidden = parts.every((id) => hidden.has(id));
    const Icon = isFolder
        ? FolderSimpleIcon
        : assembly
          ? SubAssemblyIcon
          : hasChildren
            ? StackIcon
            : CubeIcon;

    // Each button is inside the row, whose own click picks it
    const alone = (act: () => void) => (event: MouseEvent) => {
        event.stopPropagation();
        act();
    };

    return (
        <div
            {...elementProps}
            className={`${elementProps.className} ${styles.row}`}
            data-hovered={isHovered || undefined}
            data-picked-inside={isPartlyPicked || undefined}
            {...hover(parts)}
            onClick={() => onToggle(parts)}
            onContextMenu={() => onMenu(instance)}
            onDoubleClick={() => assembly && onIsolate(parts)}
        >
            <ActionIcon
                size="xs"
                variant="transparent"
                color={StatusColor.NEUTRAL}
                className={styles.caret}
                data-expanded={expanded || undefined}
                style={{ visibility: hasChildren ? undefined : "hidden" }}
                onClick={alone(() => store.toggleExpanded(value))}
            >
                <CaretRightIcon size={IconSize.TINY} />
            </ActionIcon>
            <Icon size={IconSize.SMALL} className={styles.icon} />
            <Text
                truncate
                size="sm"
                c="inherit"
                opacity={isHidden ? 0.5 : 1}
                title={label}
            >
                {label}
            </Text>
            <Text
                truncate
                size="xs"
                c={StatusColor.DIMMED}
                className={styles.detail}
                title={detail}
            >
                {detail}
            </Text>
            {hasChildren && !assembly && !isFolder && (
                <Text size="xs" c={StatusColor.DIMMED}>
                    ×{parts.length}
                </Text>
            )}
            <Tooltip
                label={
                    isHidden ? m.assemblyViewerShow() : m.assemblyViewerHide()
                }
            >
                <ActionIcon
                    size="sm"
                    variant="subtle"
                    color={StatusColor.NEUTRAL}
                    className={styles.eye}
                    data-hidden={isHidden || undefined}
                    onClick={alone(() => onHide(parts, !isHidden))}
                    onDoubleClick={(event) => event.stopPropagation()}
                >
                    {isHidden ? (
                        <EyeSlashIcon size={IconSize.SMALL} />
                    ) : (
                        <EyeIcon size={IconSize.SMALL} />
                    )}
                </ActionIcon>
            </Tooltip>
        </div>
    );
}
