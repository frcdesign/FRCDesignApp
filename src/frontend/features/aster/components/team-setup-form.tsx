import { Button, MultiSelect, Stack, TextInput, Title } from "@mantine/core";
import { type ReactNode, type SubmitEvent, useState } from "react";
import {
    MAX_SETUP_FIELD_LENGTH,
    SetupField,
    type TeamSetup,
    TeamTool
} from "@backend/features/aster/team-setup-contract";
import { m } from "../../../paraglide/messages";
import { useSaveSetupMutation } from "../team-setup-queries";

interface TeamSetupFormProps {
    /** Absent for someone on their own. */
    teamId: string | undefined;
    setup: TeamSetup;
}

/** How a team builds. Anything left empty is for its agent to ask. */
export function TeamSetupForm(props: TeamSetupFormProps): ReactNode {
    const { teamId, setup } = props;
    const save = useSaveSetupMutation();
    // Only what was changed, so that a teammate's own change stays
    const [changes, setChanges] = useState<TeamSetup>({});
    const isChanged = Object.keys(changes).length > 0;

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        save.mutate(
            {
                teamId,
                setup: {
                    ...changes,
                    ...(changes.tools?.length === 0 && { tools: null })
                }
            },
            { onSuccess: () => setChanges({}) }
        );
    };

    return (
        <form onSubmit={submit}>
            <Stack>
                <Title order={3}>{m.asterSetupBuild()}</Title>
                <MultiSelect
                    label={m.asterSetupTools()}
                    description={m.asterSetupToolsDescription()}
                    data={Object.values(TeamTool).map((tool) => ({
                        value: tool,
                        label: toolLabel(tool)
                    }))}
                    value={changes.tools ?? setup.tools ?? []}
                    onChange={(tools) => setChanges({ ...changes, tools })}
                />
                {Object.values(SetupField).map((field) => {
                    const { label, example } = fieldWords(field);
                    return (
                        <TextInput
                            key={field}
                            label={label}
                            placeholder={example}
                            maxLength={MAX_SETUP_FIELD_LENGTH}
                            value={changes[field] ?? setup[field] ?? ""}
                            onChange={(event) =>
                                setChanges({
                                    ...changes,
                                    [field]: event.currentTarget.value
                                })
                            }
                        />
                    );
                })}
                <Button
                    type="submit"
                    ml="auto"
                    loading={save.isPending}
                    disabled={!isChanged}
                >
                    {m.asterSetupSave()}
                </Button>
            </Stack>
        </form>
    );
}

function fieldWords(field: SetupField): { label: string; example: string } {
    switch (field) {
        case SetupField.MATERIALS:
            return {
                label: m.asterSetupMaterials(),
                example: m.asterSetupMaterialsExample()
            };
        case SetupField.DRIVETRAIN:
            return {
                label: m.asterSetupDrivetrain(),
                example: m.asterSetupDrivetrainExample()
            };
        case SetupField.MOTORS:
            return {
                label: m.asterSetupMotors(),
                example: m.asterSetupMotorsExample()
            };
        case SetupField.ELECTRONICS:
            return {
                label: m.asterSetupElectronics(),
                example: m.asterSetupElectronicsExample()
            };
        case SetupField.HARDWARE:
            return {
                label: m.asterSetupHardware(),
                example: m.asterSetupHardwareExample()
            };
        case SetupField.ALWAYS:
            return {
                label: m.asterSetupAlways(),
                example: m.asterSetupAlwaysExample()
            };
    }
}

function toolLabel(tool: TeamTool): string {
    switch (tool) {
        case TeamTool.HAND_TOOLS:
            return m.asterToolHand();
        case TeamTool.SAW:
            return m.asterToolSaw();
        case TeamTool.DRILL_PRESS:
            return m.asterToolDrillPress();
        case TeamTool.PRINTER:
            return m.asterToolPrinter();
        case TeamTool.ROUTER:
            return m.asterToolRouter();
        case TeamTool.LASER:
            return m.asterToolLaser();
        case TeamTool.MILL:
            return m.asterToolMill();
        case TeamTool.CNC_MILL:
            return m.asterToolCncMill();
        case TeamTool.LATHE:
            return m.asterToolLathe();
        case TeamTool.WELDER:
            return m.asterToolWelder();
    }
}
