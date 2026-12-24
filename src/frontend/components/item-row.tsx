import { Group, Stack, Table, Text } from "@mantine/core";
import { type MouseEvent, PropsWithChildren, ReactNode } from "react";
import { meaningfulPartNumber } from "@backend/features/configurations/part-number";
import { StatusColor } from "../lib/style-constants";
import { AppContextMenu, MenuButton } from "./app-menu";
import { PartNumber } from "./part-number";
import { equalsIgnoreCase } from "@backend/lib/text";
import { mergePositions, type Position } from "../lib/highlight";
import styles from "../lib/styles.module.css";

/** Not `SearchHit`: a saved part's row fills this without a query. */
export interface RowMatch {
    /** Where the query matched inside the row's title; empty when none ran. */
    positions: Position[];
    partNumber?: string;
    partName?: string;
    /** The vendor's page for the part number, when one can be derived. */
    url?: string;
    partNumberPositions?: Position[];
}

interface CardTitleProps {
    title: string;
    /** The row's `CardThumbnail`, which only the caller knows how to address. */
    thumbnail?: ReactNode;
    /** The configuration this row shows, and what a query underlined in it. */
    match?: RowMatch;
    /** Dims the text, for a row that cannot be acted on. */
    disabled?: boolean;
    /** Colors the title, for a row whose name is itself a problem. */
    titleColor?: string;
    /** A badge after the title: a build status, a count of pending changes. */
    badge?: ReactNode;
    /**
     * The caller's own second line, in place of the part name and number — for
     * a row whose subject is not a part, like a linked workspace. It styles
     * itself, the line under a part being the only one this component knows.
     */
    subtitle?: ReactNode;
}

export function CardTitle(props: CardTitleProps): ReactNode {
    const {
        match,
        title,
        thumbnail,
        badge,
        subtitle,
        titleColor,
        disabled = false
    } = props;

    return (
        <Group gap="sm" flex={1} miw={0} className={styles.onlyTextShrinks}>
            {thumbnail}
            {/* Shrinks to truncate, but never grows: the badge belongs beside
                the name, not at the row's edge. */}
            <Stack gap={0} miw={0} className={styles.shrinkingText}>
                <Text
                    truncate
                    title={title}
                    c={titleColor ?? (disabled ? "dimmed" : undefined)}
                >
                    <HighlightedText
                        text={title}
                        positions={match?.positions}
                    />
                </Text>
                {/* The line under the title, so it sits beside it in the stack
                    rather than inside the paragraph the title renders as. */}
                {subtitle ??
                    (match && (
                        <PartNameAndNumber title={title} match={match} />
                    ))}
            </Stack>
            {badge}
        </Group>
    );
}

interface PartNameAndNumberProps {
    /** The row's own title, which neither line repeats. */
    title: string;
    match: RowMatch;
}

/** The matched selection's name and part number, beneath the title. */
function PartNameAndNumber(props: PartNameAndNumberProps): ReactNode {
    const { title, match } = props;
    const partName = equalsIgnoreCase(match.partName, title)
        ? undefined
        : match.partName;
    const partNumber = meaningfulPartNumber(match.partNumber, title);

    if (!partName && !partNumber) {
        return null;
    }
    return (
        <Group gap={4} miw={0} fz="xs" lh="xs" c={StatusColor.DIMMED}>
            {partName && (
                <Text truncate title={partName} inherit miw={0}>
                    {partName}
                </Text>
            )}
            {partName && partNumber && <Text inherit>·</Text>}
            {partNumber && (
                <PartNumber partNumber={partNumber} url={match.url}>
                    <HighlightedText
                        text={partNumber}
                        positions={match.partNumberPositions}
                    />
                </PartNumber>
            )}
        </Group>
    );
}

/** Render loading, empty and error states outside it. */
export function ItemTable(props: PropsWithChildren): ReactNode {
    return (
        <Table
            verticalSpacing="xs"
            layout="fixed"
            style={{ cursor: "pointer" }}
        >
            <Table.Tbody>{props.children}</Table.Tbody>
        </Table>
    );
}

interface ItemRowProps {
    /** Left content, e.g. a `CardTitle`. */
    left: ReactNode;
    /** Menu items shown on right-click and (when shown) via the "more" button. */
    menuItems: ReactNode;
    onClick?: (event: MouseEvent) => void;
    /** The row's own controls, before its menu button: a quick action, a heart. */
    actions?: ReactNode;
    /** After the menu button, at the row's edge, e.g. an arrow. */
    rightSection?: ReactNode;
    /** Shows the explicit "..." button that opens the same menu. */
    moreButton?: boolean;
    /** Dots the "..." button while the menu holds a new feature. */
    isNew?: boolean;
    /** When the menu closes, however it was opened. */
    onMenuClose?: () => void;
}

/** Render inside an `ItemTable`. */
export function ItemRow(props: ItemRowProps): ReactNode {
    const {
        left,
        menuItems,
        onClick,
        actions,
        rightSection,
        moreButton = true,
        isNew,
        onMenuClose
    } = props;

    return (
        <AppContextMenu menuItems={menuItems} onClose={onMenuClose}>
            <Table.Tr onClick={onClick}>
                <Table.Td>
                    <Group>
                        {left}
                        <Group
                            gap="4px"
                            justify="flex-end"
                            className={styles.noShrink}
                        >
                            {actions}
                            {moreButton && (
                                <MenuButton isNew={isNew} onClose={onMenuClose}>
                                    {menuItems}
                                </MenuButton>
                            )}
                            {rightSection}
                        </Group>
                    </Group>
                </Table.Td>
            </Table.Tr>
        </AppContextMenu>
    );
}

interface HighlightedTextProps {
    text: string;
    /** Where the query matched; nothing highlights when absent. */
    positions?: Position[];
}

/** Underlines wherever the query matched inside `text`. */
function HighlightedText(props: HighlightedTextProps): ReactNode {
    const { text, positions = [] } = props;
    const result: ReactNode[] = [];
    let currentIndex = 0;

    // `mergePositions` returns ascending, disjoint runs.
    for (const { start, length } of mergePositions(positions)) {
        const end = start + length;
        if (currentIndex < start) {
            result.push(text.slice(currentIndex, start));
        }
        result.push(<u key={currentIndex}>{text.slice(start, end)}</u>);
        currentIndex = end;
    }

    if (currentIndex < text.length) {
        result.push(text.slice(currentIndex));
    }
    return <>{result}</>;
}
