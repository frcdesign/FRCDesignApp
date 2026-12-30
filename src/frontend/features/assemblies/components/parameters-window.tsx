import {
    ActionIcon,
    Button,
    Group,
    Loader,
    ScrollArea,
    Text,
    Tooltip
} from "@mantine/core";
import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { type ReactNode, useMemo, useState } from "react";
import type {
    Dialog,
    DialogSettings
} from "../../../../../fs/src/cli/dialog.ts";
import type {
    AssemblyScene,
    SceneMount
} from "../../../../../skill/src/assembly/scene.ts";
import { Callout } from "../../../components/callout";
import { Status } from "../../../lib/status";
import {
    FontWeight,
    IconSize,
    StatusColor
} from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { changedSettings, type PartEditor } from "../part-editor";
import { ParameterRows } from "./parameter-rows";
import { ViewerWindow } from "./viewer-window";

interface ParametersWindowProps {
    /** Of what was made. */
    name: string;
    dialog: Dialog;
    /** Those it was made with. */
    made: DialogSettings;
    units: AssemblyScene["units"];
    /** What the part is on. */
    mounts?: readonly SceneMount[];
    /** Absent for whoever can only look. */
    editing?: Pick<PartEditor, "isBuilding" | "isSaving" | "error"> & {
        /** Shows what's set, or what's saved where nothing is. */
        onChange: (set: DialogSettings | undefined) => void;
        onSave: (set: DialogSettings) => Promise<boolean>;
    };
    onClose: () => void;
    onSaved: () => void;
}

/** What a part was made with, which whoever can change the robot sets here. */
export function ParametersWindow(props: ParametersWindowProps): ReactNode {
    const { name, dialog, made, units, mounts, editing } = props;
    const { onClose, onSaved } = props;
    /** Only what was changed, as someone else can save the rest meanwhile. */
    const [changes, setChanges] = useState<DialogSettings>({});
    const locked = useMemo(() => readOnly(dialog), [dialog]);
    const isChanged = Object.keys(changes).length > 0;
    const change = (settings: DialogSettings) => {
        const next = changedSettings(dialog, made, settings, units);
        setChanges(next);
        editing?.onChange(Object.keys(next).length > 0 ? next : undefined);
    };
    const save = async () => {
        if (await editing?.onSave(changes)) onSaved();
    };
    return (
        <ViewerWindow
            name="parameters"
            width="22rem"
            // Beside the list, as Onshape's dialogs are
            initialPlace={{ top: 112, left: 400 }}
            title={
                <div>
                    <Text fw={FontWeight.SEMI_BOLD}>{dialog.title}</Text>
                    {name !== dialog.title && (
                        <Text fz="sm" c={StatusColor.DIMMED} lineClamp={2}>
                            {name}
                        </Text>
                    )}
                </div>
            }
            actions={
                <>
                    {editing?.isBuilding && <Loader size="xs" />}
                    {isChanged && (
                        <Tooltip label={m.assemblyViewerResetParameters()}>
                            <ActionIcon
                                variant="subtle"
                                color={StatusColor.NEUTRAL}
                                onClick={() => change(made)}
                            >
                                <ArrowCounterClockwiseIcon
                                    size={IconSize.SMALL}
                                />
                            </ActionIcon>
                        </Tooltip>
                    )}
                </>
            }
            onClose={onClose}
        >
            <ScrollArea.Autosize mah="55dvh" type="auto" px="sm" pb="sm">
                <ParameterRows
                    dialog={editing ? dialog : locked}
                    settings={{ ...made, ...changes }}
                    units={units}
                    mounts={mounts}
                    onChange={change}
                />
            </ScrollArea.Autosize>
            {editing && (
                <Group p="sm" pt={0} gap="xs" justify="flex-end">
                    {editing.error && (
                        <Callout status={Status.ERROR} text={editing.error} />
                    )}
                    <Button
                        size="xs"
                        disabled={!isChanged}
                        loading={editing.isSaving}
                        onClick={() => void save()}
                    >
                        {m.assemblyViewerSaveParameters()}
                    </Button>
                </Group>
            )}
        </ViewerWindow>
    );
}

function readOnly({ parameters, ...dialog }: Dialog): Dialog {
    return {
        ...dialog,
        parameters: Object.fromEntries(
            Object.entries(parameters).map(([key, parameter]) => [
                key,
                {
                    ...parameter,
                    hints: [...(parameter.hints ?? []), "READ_ONLY"]
                }
            ])
        )
    };
}
