import { Menu } from "@mantine/core";
import {
    ArrowCounterClockwiseIcon,
    ChatCircleIcon,
    CheckCircleIcon,
    CornersOutIcon,
    CursorClickIcon,
    EyeIcon,
    EyeSlashIcon,
    ListMagnifyingGlassIcon,
    MagnifyingGlassPlusIcon,
    SelectionForegroundIcon,
    SelectionSlashIcon
} from "@phosphor-icons/react";
import { type ReactNode, useRef, useState } from "react";
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    SceneAssembly,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { partsInside } from "../assemblies-around";
import { useHover } from "../hovering";
import { SubAssemblyIcon } from "./sub-assembly-icon";

interface PartMenuItemsProps {
    parts: readonly ScenePart[];
    /** At least one. */
    picked: ReadonlySet<string>;
    hidden: ReadonlySet<string>;
    /** Those to offer as a whole, the closest first. */
    assemblies: readonly SceneAssembly[];
    onSelect: (ids: string[]) => void;
    onHide: (ids: string[], isHidden: boolean) => void;
    onIsolate: (ids: string[]) => void;
    onZoom: () => void;
    /** Opens what they're in, in the instance list. None from the list itself. */
    onReveal?: (ids: string[]) => void;
    /** None where comments can't be kept. */
    onComment?: () => void;
}

/** What can be done with the parts that are picked, and with each assembly around them. */
export function PartMenuItems(props: PartMenuItemsProps): ReactNode {
    const { parts, picked, hidden, assemblies, onSelect } = props;
    const { onHide, onIsolate, onZoom, onReveal, onComment } = props;
    const [openId, setOpenId] = useState<string>();
    const ids = [...picked];
    const around = assemblies
        .map((assembly) => ({
            id: assembly.id,
            inside: partsInside(parts, assembly)
        }))
        // One that's all that's picked is what the rest is already for
        .filter(
            ({ inside }) =>
                inside.length !== ids.length ||
                inside.some((id) => !picked.has(id))
        );
    return (
        <>
            <HideItem ids={ids} hidden={hidden} onHide={onHide} />
            <IsolateItem ids={ids} onIsolate={onIsolate} />
            <Menu.Item
                leftSection={<MagnifyingGlassPlusIcon size={IconSize.SMALL} />}
                onClick={onZoom}
            >
                {m.assemblyViewerZoomToSelection()}
            </Menu.Item>
            {onReveal && <RevealItem ids={ids} onReveal={onReveal} />}
            {onComment && <CommentItem onComment={onComment} />}
            {around.length > 0 && <Menu.Divider />}
            {around.map(({ id, inside }) => (
                <AssemblyMenu
                    key={id}
                    id={id}
                    label={labelOf(id)}
                    ids={inside}
                    isOpen={id === openId}
                    onOpen={(isOpen) => setOpenId(isOpen ? id : undefined)}
                    hidden={hidden}
                    onSelect={onSelect}
                    onHide={onHide}
                    onIsolate={onIsolate}
                    onReveal={onReveal}
                />
            ))}
        </>
    );
}

interface AssemblyMenuProps extends Pick<
    PartMenuItemsProps,
    "hidden" | "onSelect" | "onHide" | "onIsolate" | "onReveal"
> {
    id: string;
    label: string;
    ids: string[];
    isOpen: boolean;
    onOpen: (isOpen: boolean) => void;
}

/** What can be done with a whole assembly. */
function AssemblyMenu(props: AssemblyMenuProps): ReactNode {
    const { id, label, ids, isOpen, onOpen } = props;
    const { hidden, onSelect, onHide, onIsolate, onReveal } = props;
    const hover = useHover();
    const hoverProps = hover([id]);
    const isMouseRef = useRef(true);
    // Mantine closes it when a mouse leaves, which it takes a lifted finger for
    const change = (isOpen: boolean) => {
        if (isOpen || isMouseRef.current) onOpen(isOpen);
    };
    return (
        <Menu.Sub opened={isOpen} onChange={change}>
            <Menu.Sub.Target>
                <Menu.Sub.Item
                    leftSection={<SubAssemblyIcon size={IconSize.SMALL} />}
                    {...hoverProps}
                    onPointerEnter={(event) => {
                        isMouseRef.current = event.pointerType === "mouse";
                        hoverProps.onPointerEnter(event);
                    }}
                    onClick={() => onOpen(true)}
                >
                    {label}
                </Menu.Sub.Item>
            </Menu.Sub.Target>
            <Menu.Sub.Dropdown {...hoverProps}>
                <IsolateItem ids={ids} onIsolate={onIsolate} />
                <HideItem ids={ids} hidden={hidden} onHide={onHide} />
                <Menu.Item
                    leftSection={<CursorClickIcon size={IconSize.SMALL} />}
                    onClick={() => onSelect(ids)}
                >
                    {m.assemblyViewerSelect()}
                </Menu.Item>
                {onReveal && <RevealItem ids={ids} onReveal={onReveal} />}
            </Menu.Sub.Dropdown>
        </Menu.Sub>
    );
}

interface HideItemProps extends Pick<PartMenuItemsProps, "hidden" | "onHide"> {
    ids: string[];
}

/** Hides some parts, or shows them once they all are. */
function HideItem(props: HideItemProps): ReactNode {
    const { ids, hidden, onHide } = props;
    const isHidden = ids.every((id) => hidden.has(id));
    const Icon = isHidden ? EyeIcon : EyeSlashIcon;
    return (
        <Menu.Item
            leftSection={<Icon size={IconSize.SMALL} />}
            onClick={() => onHide(ids, !isHidden)}
        >
            {isHidden ? m.assemblyViewerShow() : m.assemblyViewerHide()}
        </Menu.Item>
    );
}

interface IsolateItemProps extends Pick<PartMenuItemsProps, "onIsolate"> {
    ids: string[];
}

function IsolateItem(props: IsolateItemProps): ReactNode {
    const { ids, onIsolate } = props;
    return (
        <Menu.Item
            leftSection={<SelectionForegroundIcon size={IconSize.SMALL} />}
            onClick={() => onIsolate(ids)}
        >
            {m.assemblyViewerIsolate()}
        </Menu.Item>
    );
}

interface RevealItemProps {
    ids: string[];
    onReveal: (ids: string[]) => void;
}

function RevealItem(props: RevealItemProps): ReactNode {
    const { ids, onReveal } = props;
    return (
        <Menu.Item
            leftSection={<ListMagnifyingGlassIcon size={IconSize.SMALL} />}
            onClick={() => onReveal(ids)}
        >
            {m.assemblyViewerReveal()}
        </Menu.Item>
    );
}

interface CommentItemProps {
    onComment: () => void;
}

function CommentItem(props: CommentItemProps): ReactNode {
    const { onComment } = props;
    return (
        <Menu.Item
            leftSection={<ChatCircleIcon size={IconSize.SMALL} />}
            onClick={onComment}
        >
            {m.assemblyViewerComment()}
        </Menu.Item>
    );
}

interface StatusMenuItemProps {
    comment: PlacedComment;
    onStatus: (status: PlacedComment["status"]) => void;
}

/** Resolves a comment, or opens it again. */
export function StatusMenuItem(props: StatusMenuItemProps): ReactNode {
    const { comment, onStatus } = props;
    const isOpen = comment.status === "open";
    const Icon = isOpen ? CheckCircleIcon : ArrowCounterClockwiseIcon;
    return (
        <Menu.Item
            leftSection={<Icon size={IconSize.SMALL} />}
            onClick={() => onStatus(isOpen ? "resolved" : "open")}
        >
            {isOpen ? m.assemblyViewerResolve() : m.assemblyViewerReopen()}
        </Menu.Item>
    );
}

interface SpaceMenuItemsProps {
    /** Each only while there's something for it to do. */
    onShowAll?: () => void;
    onClear?: () => void;
    onFit: () => void;
    onComment?: () => void;
}

/** What can be done where there's no part. */
export function SpaceMenuItems(props: SpaceMenuItemsProps): ReactNode {
    const { onShowAll, onClear, onFit, onComment } = props;
    return (
        <>
            {onShowAll && (
                <Menu.Item
                    leftSection={<EyeIcon size={IconSize.SMALL} />}
                    onClick={onShowAll}
                >
                    {m.assemblyViewerShowAll()}
                </Menu.Item>
            )}
            <Menu.Item
                leftSection={<CornersOutIcon size={IconSize.SMALL} />}
                onClick={onFit}
            >
                {m.assemblyViewerFit()}
            </Menu.Item>
            {onClear && (
                <Menu.Item
                    leftSection={<SelectionSlashIcon size={IconSize.SMALL} />}
                    onClick={onClear}
                >
                    {m.assemblyViewerClearSelection()}
                </Menu.Item>
            )}
            {onComment && <CommentItem onComment={onComment} />}
        </>
    );
}
