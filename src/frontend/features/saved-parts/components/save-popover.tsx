import { ActionIcon, Button, Popover, Stack, TextInput } from "@mantine/core";
import { FloppyDiskIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import type { InsertableOut } from "@backend/features/library/contract";
import {
    MAX_SAVED_PART_NAME_LENGTH,
    type SavedPart
} from "@backend/features/saved-parts/contract";
import { Hint } from "@backend/features/hints/contract";
import { IconSize } from "../../../lib/style-constants";
import { showSuccessToast } from "../../../lib/notifications";
import { DotIndicator } from "../../../components/dot-indicator";
import { m } from "../../../paraglide/messages";
import type { SelectionReport } from "../../insert/components/configurations";
import { useHasSeenHint, useMarkHintSeen } from "../../hints/queries";
import {
    useSavedPartsFor,
    useSavePart,
    useUpdateSavedPartMutation
} from "../queries";
import { isOpeningConfiguration } from "../saved-configuration";
import { SaveCountIndicator, SavedIcon } from "./save-button";

interface SavePopoverProps {
    insertable: InsertableOut;
    /** The saved part the menu was opened from, which Update writes to. */
    savedPart: SavedPart | undefined;
    /** The configuration on screen; undefined until it settles, or with nothing to configure. */
    report: SelectionReport | undefined;
    /** With the new saved part's id, which the menu is then open on. */
    onSaved: (savedPartId: string) => void;
}

/** The insert menu's bookmark: saves what is on screen, under a name. */
export function SavePopover(props: SavePopoverProps): ReactNode {
    const { insertable, savedPart, report, onSaved } = props;
    const count = useSavedPartsFor(insertable.id).length;
    const [opened, setOpened] = useState(false);
    const [name, setName] = useState(insertable.name);
    const savePart = useSavePart();
    const updateMutation = useUpdateSavedPartMutation();
    const hasOpened = useHasSeenHint(Hint.OPENED_SAVE_MENU);
    const markOpened = useMarkHintSeen(Hint.OPENED_SAVE_MENU);

    const save = () => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const id = savePart({
            insertable,
            name: trimmed,
            selection: report?.selection,
            configurationKey: report?.configurationKey
        });
        showSuccessToast(m.savedPartsSaved({ name: trimmed }));
        setOpened(false);
        onSaved(id);
    };

    // A replaced part's save moves to this part, even one with nothing to configure.
    const isMoving = savedPart && savedPart.insertableId !== insertable.id;
    let canUpdate = report && !isOpeningConfiguration(savedPart, report);
    if (isMoving) {
        canUpdate = report !== undefined || !insertable.isConfigurable;
    }

    const update = () => {
        if (!savedPart || !canUpdate) return;
        updateMutation.mutate({
            savedPartId: savedPart.id,
            insertableId: insertable.id,
            selection: report?.selection ?? {},
            configurationKey: report?.configurationKey
        });
        setOpened(false);
    };

    return (
        <Popover
            opened={opened}
            onChange={setOpened}
            onClose={markOpened}
            position="top-start"
            width={260}
            trapFocus
            withArrow
        >
            <Popover.Target>
                {/* Points at Update for whoever opens a saved part's menu before they've seen it. */}
                <DotIndicator shown={!!savedPart && !hasOpened}>
                    <SaveCountIndicator count={count}>
                        <ActionIcon
                            size="input-sm"
                            title={
                                count > 0
                                    ? m.savedPartsSaveAnother()
                                    : m.savedPartsSave()
                            }
                            onClick={() => {
                                setName(insertable.name);
                                setOpened((wasOpened) => !wasOpened);
                            }}
                        >
                            <SavedIcon
                                filled={count > 0}
                                size={IconSize.CONTROL}
                            />
                        </ActionIcon>
                    </SaveCountIndicator>
                </DotIndicator>
            </Popover.Target>
            <Popover.Dropdown>
                <Stack gap="xs">
                    <TextInput
                        label={m.savedPartsName()}
                        value={name}
                        maxLength={MAX_SAVED_PART_NAME_LENGTH}
                        data-autofocus
                        onFocus={(event) => event.currentTarget.select()}
                        onChange={(event) => setName(event.currentTarget.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") save();
                        }}
                    />
                    <Button
                        disabled={!name.trim()}
                        leftSection={<FloppyDiskIcon />}
                        onClick={save}
                    >
                        {m.savedPartsSave()}
                    </Button>
                    {savedPart && (
                        <Button
                            variant="light"
                            disabled={!canUpdate}
                            onClick={update}
                        >
                            {m.savedPartsUpdate({ name: savedPart.name })}
                        </Button>
                    )}
                </Stack>
            </Popover.Dropdown>
        </Popover>
    );
}
