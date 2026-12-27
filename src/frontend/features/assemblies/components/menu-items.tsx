import { Menu } from "@mantine/core";
import type { ReactNode } from "react";
import { labelOf } from "../../../../../skill/src/assembly/report.ts";
import type {
    SceneAssembly,
    ScenePart
} from "../../../../../skill/src/assembly/scene.ts";
import { m } from "../../../paraglide/messages";

interface PartMenuItemsProps {
    parts: readonly ScenePart[];
    /** At least one. */
    picked: ReadonlySet<string>;
    hidden: ReadonlySet<string>;
    /** The assembly that was clicked, or that the part clicked is in. */
    assembly?: SceneAssembly;
    onSelect: (ids: string[]) => void;
    onHide: (ids: string[], isHidden: boolean) => void;
    onIsolate: () => void;
    onZoom: () => void;
    onOpen: (file: string) => void;
    /** None where comments can't be kept. */
    onComment?: () => void;
}

/** What can be done with the parts that are picked. */
export function PartMenuItems(props: PartMenuItemsProps): ReactNode {
    const { parts, picked, hidden, assembly, onSelect, onHide } = props;
    const { onIsolate, onZoom, onOpen, onComment } = props;
    const ids = [...picked];
    const models = new Set(
        parts.filter(({ id }) => picked.has(id)).map(({ model }) => model)
    );
    const instances = parts
        .filter(({ model }) => models.has(model))
        .map(({ id }) => id);
    const isHidden = ids.every((id) => hidden.has(id));
    const siblings = parts
        .filter(({ id }) => assembly && id.startsWith(`${assembly.id}/`))
        .map(({ id }) => id);
    return (
        <>
            <Menu.Item onClick={() => onHide(ids, !isHidden)}>
                {isHidden ? m.assemblyViewerShow() : m.assemblyViewerHide()}
            </Menu.Item>
            <Menu.Item onClick={onIsolate}>
                {m.assemblyViewerIsolate()}
            </Menu.Item>
            <Menu.Item onClick={onZoom}>
                {m.assemblyViewerZoomToSelection()}
            </Menu.Item>
            {instances.length > ids.length && (
                <>
                    <Menu.Divider />
                    <Menu.Item onClick={() => onHide(instances, true)}>
                        {m.assemblyViewerHideInstances()}
                    </Menu.Item>
                    <Menu.Item
                        disabled={!instances.some((id) => hidden.has(id))}
                        onClick={() => onHide(instances, false)}
                    >
                        {m.assemblyViewerShowInstances()}
                    </Menu.Item>
                    <Menu.Item onClick={() => onSelect(instances)}>
                        {m.assemblyViewerSelectInstances()}
                    </Menu.Item>
                </>
            )}
            {(assembly || onComment) && <Menu.Divider />}
            {assembly && (
                <>
                    {siblings.length > ids.length && (
                        <>
                            <Menu.Item onClick={() => onHide(siblings, true)}>
                                {m.assemblyViewerHideNamed({
                                    name: labelOf(assembly.id)
                                })}
                            </Menu.Item>
                            <Menu.Item onClick={() => onSelect(siblings)}>
                                {m.assemblyViewerSelectNamed({
                                    name: labelOf(assembly.id)
                                })}
                            </Menu.Item>
                        </>
                    )}
                    <Menu.Item onClick={() => onOpen(assembly.file)}>
                        {m.assemblyViewerOpen({ name: labelOf(assembly.id) })}
                    </Menu.Item>
                </>
            )}
            {onComment && (
                <Menu.Item onClick={onComment}>
                    {m.assemblyViewerComment()}
                </Menu.Item>
            )}
        </>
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
            <Menu.Item disabled={!onShowAll} onClick={onShowAll}>
                {m.assemblyViewerShowAll()}
            </Menu.Item>
            <Menu.Item onClick={onFit}>{m.assemblyViewerFit()}</Menu.Item>
            <Menu.Item disabled={!onClear} onClick={onClear}>
                {m.assemblyViewerClearSelection()}
            </Menu.Item>
            {onComment && (
                <>
                    <Menu.Divider />
                    <Menu.Item onClick={onComment}>
                        {m.assemblyViewerComment()}
                    </Menu.Item>
                </>
            )}
        </>
    );
}
