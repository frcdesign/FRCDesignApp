import {
    ActionIcon,
    filterTreeData,
    getTreeExpandedState,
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
    ArrowSquareInIcon,
    CaretRightIcon,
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
import type { Instance } from "../instance-tree";
import styles from "./instance-list.module.css";

interface InstanceListProps {
    /** Of only the parts in `category`, when there's one. */
    instances: Instance[];
    /** Every part, whatever its category. */
    parts: readonly ScenePart[];
    category?: PartCategory;
    onCategory: (category: PartCategory | undefined) => void;
    /** Its selection is each row that's wholly picked. */
    store: TreeStore;
    hidden: ReadonlySet<string>;
    onSelect: (parts: string[], isAdding: boolean) => void;
    onHide: (parts: string[], isHidden: boolean) => void;
    /** Shows an assembly by itself. */
    onOpen: (file: string) => void;
}

/** The assembly's parts and assemblies, as a CAD program lists them. */
export function InstanceList(props: InstanceListProps): ReactNode {
    const { instances, parts, category, onCategory } = props;
    const { store, hidden, onSelect, onHide, onOpen } = props;
    const [query, setQuery] = useState("");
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
        setQuery(value);
        store.setExpandedState(
            value.trim()
                ? getTreeExpandedState(filter(instances, value), "*")
                : {}
        );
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
            <Tree
                data={shown}
                store={store}
                expandOnClick={false}
                allowRangeSelection={false}
                renderNode={(node) => (
                    <InstanceRow
                        {...node}
                        hidden={hidden}
                        onSelect={onSelect}
                        onHide={onHide}
                        onOpen={onOpen}
                    />
                )}
            />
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

type InstanceRowProps = RenderTreeNodePayload &
    Pick<InstanceListProps, "hidden" | "onSelect" | "onHide" | "onOpen">;

function InstanceRow(props: InstanceRowProps): ReactNode {
    const { node, expanded, hasChildren, elementProps, store } = props;
    const { hidden, onSelect, onHide, onOpen } = props;
    const { value, label, detail, parts, assembly } = node as Instance;
    const isHidden = parts.every((id) => hidden.has(id));
    const Icon = assembly
        ? FolderSimpleIcon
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
            onClick={(event) =>
                onSelect(
                    parts,
                    event.ctrlKey || event.metaKey || event.shiftKey
                )
            }
            onDoubleClick={() => assembly && onOpen(assembly.file)}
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
            {assembly && (
                <Tooltip label={m.assemblyViewerOpen()}>
                    <ActionIcon
                        size="sm"
                        variant="subtle"
                        color={StatusColor.NEUTRAL}
                        className={styles.action}
                        onClick={alone(() => onOpen(assembly.file))}
                    >
                        <ArrowSquareInIcon size={IconSize.SMALL} />
                    </ActionIcon>
                </Tooltip>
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
                    className={styles.action}
                    data-shown={isHidden || undefined}
                    onClick={alone(() => onHide(parts, !isHidden))}
                >
                    {isHidden ? (
                        <EyeSlashIcon size={IconSize.SMALL} />
                    ) : (
                        <EyeIcon size={IconSize.SMALL} />
                    )}
                </ActionIcon>
            </Tooltip>
            {hasChildren && !assembly && (
                <Text size="xs" c={StatusColor.DIMMED}>
                    ×{parts.length}
                </Text>
            )}
        </div>
    );
}
