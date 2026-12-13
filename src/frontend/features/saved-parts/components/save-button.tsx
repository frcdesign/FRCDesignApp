import { ActionIcon, Indicator, Menu } from "@mantine/core";
import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import {
    type ConfigurationKey,
    type PartialSelection
} from "@backend/features/configurations/contract";
import type { InsertableOut } from "@backend/features/library/contract";
import { UseSource } from "@backend/features/analytics/usage";
import { IconSize, PrimaryColor } from "../../../lib/style-constants";
import { AppIcon } from "../../../components/app-icon";
import { m } from "../../../paraglide/messages";
import { openInsertMenu } from "../../insert/open-insert-menu";
import { InsertMenuMode } from "../../insert/insert-menu-mode";
import { useIsAssemblyInPartStudio } from "../../insert/insert-hooks";
import { openCannotDeriveAssemblyAlert } from "../../../components/alerts";
import { useSavedPartsFor } from "../queries";

interface SavedIconProps {
    /** @default true */
    filled?: boolean;
    /** @default IconSize.SMALL */
    size?: IconSize;
}

/** The bookmark: filled for something saved. */
export function SavedIcon(props: SavedIconProps): ReactNode {
    const { filled = true, size = IconSize.SMALL } = props;
    return filled ? (
        <AppIcon
            icon={BookmarkSimpleIcon}
            size={size}
            color={PrimaryColor.FILLED}
            weight="fill"
        />
    ) : (
        <BookmarkSimpleIcon size={size} />
    );
}

interface SaveCountIconProps {
    /** How many times the part is saved. */
    count: number;
    size?: IconSize;
}

/** Filled once the part is saved, and counted once it is saved twice. */
export function SaveCountIcon(props: SaveCountIconProps): ReactNode {
    const { count, size } = props;
    return (
        <Indicator
            label={count}
            size={14}
            disabled={count < 2}
            offset={2}
            color="gray"
        >
            <SavedIcon filled={count > 0} size={size} />
        </Indicator>
    );
}

interface OpenSaveMenuArgs {
    insertable: InsertableOut;
    /** What the row shows; the element's defaults without one. */
    selection?: PartialSelection;
    configurationKey?: ConfigurationKey;
    source: UseSource;
}

function useOpenSaveMenu(args: OpenSaveMenuArgs): () => void {
    const isAssemblyInPartStudio = useIsAssemblyInPartStudio(
        args.insertable.elementType
    );
    return () => {
        if (isAssemblyInPartStudio) {
            openCannotDeriveAssemblyAlert();
            return;
        }
        openInsertMenu({
            insertable: args.insertable,
            initialSelection: args.selection,
            configurationKey: args.configurationKey,
            source: args.source,
            mode: InsertMenuMode.SAVE
        });
    };
}

type SavePartButtonProps = OpenSaveMenuArgs;

/** A part row's bookmark, which always saves another: deleting is the Saved list's. */
export function SavePartButton(props: SavePartButtonProps): ReactNode {
    const count = useSavedPartsFor(props.insertable.id).length;
    const openSaveMenu = useOpenSaveMenu(props);
    return (
        <ActionIcon
            title={count > 0 ? m.savedPartsSaveAnother() : m.savedPartsSave()}
            onClick={(event) => {
                event.stopPropagation();
                openSaveMenu();
            }}
        >
            <SaveCountIcon count={count} />
        </ActionIcon>
    );
}

type SavePartItemProps = OpenSaveMenuArgs;

/** The bookmark's click, in a part row's menu. */
export function SavePartItem(props: SavePartItemProps): ReactNode {
    const count = useSavedPartsFor(props.insertable.id).length;
    const openSaveMenu = useOpenSaveMenu(props);
    return (
        <Menu.Item
            leftSection={<SavedIcon filled={false} />}
            onClick={openSaveMenu}
        >
            {count > 0 ? m.savedPartsSaveAnother() : m.savedPartsSave()}
        </Menu.Item>
    );
}
