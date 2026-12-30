import { Button, Select, Switch, TextInput } from "@mantine/core";
import { useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, type ReactNode, useState } from "react";
import { MAX_DESIGN_NAME_LENGTH } from "@backend/features/aster/contract";
import { type MyTeam, teamLabel } from "@backend/features/teams/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { openUploadKey } from "../open-upload-key";
import { useCreateDesignMutation } from "../queries";
import { fromRecordValues, toRecordValues } from "../record-values";
import { RecordFields } from "./record-fields";

/** Picks no team. */
const SOLO = "solo";

interface NewRobotFormProps {
    teams: MyTeam[];
}

export function NewRobotForm(props: NewRobotFormProps): ReactNode {
    const { teams } = props;
    const modal = useAppModal();
    const navigate = useNavigate();
    const create = useCreateDesignMutation();
    const [name, setName] = useState("");
    const [teamId, setTeamId] = useState(teams[0]?.id ?? SOLO);

    const [isPast, setIsPast] = useState(false);
    const [values, setValues] = useState(toRecordValues);
    const record = isPast ? fromRecordValues(values) : undefined;

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        create.mutate(
            {
                teamId: teamId === SOLO ? undefined : teamId,
                name: name.trim(),
                record
            },
            {
                onSuccess: ({ id, uploadKey }) => {
                    modal.close();
                    // One entered by hand may never be published
                    if (!record) openUploadKey(uploadKey);
                    void navigate({
                        to: "/aster/$designId",
                        params: { designId: id }
                    });
                }
            }
        );
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <TextInput
                    label={m.asterName()}
                    value={name}
                    maxLength={MAX_DESIGN_NAME_LENGTH}
                    onChange={(event) => setName(event.currentTarget.value)}
                    data-autofocus
                />
                {teams.length > 0 && (
                    <Select
                        label={m.asterTeam()}
                        value={teamId}
                        onChange={(value) => value && setTeamId(value)}
                        data={[
                            ...teams.map(({ id, first }) => ({
                                value: id,
                                label: teamLabel(first)
                            })),
                            { value: SOLO, label: m.asterSolo() }
                        ]}
                        allowDeselect={false}
                    />
                )}
                <Switch
                    label={m.asterPastRobot()}
                    description={m.asterPastRobotDescription()}
                    checked={isPast}
                    onChange={(event) => setIsPast(event.currentTarget.checked)}
                />
                {isPast && (
                    <RecordFields values={values} onChange={setValues} />
                )}
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={create.isPending}
                    disabled={!name.trim() || (isPast && !record)}
                >
                    {m.asterCreate()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
