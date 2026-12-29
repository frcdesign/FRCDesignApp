import { Button, Select, TextInput } from "@mantine/core";
import { useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, type ReactNode, useState } from "react";
import { MAX_DESIGN_NAME_LENGTH } from "@backend/features/aster/contract";
import { type MyTeam, teamLabel } from "@backend/features/teams/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { openUploadKey } from "../open-upload-key";
import { useCreateDesignMutation } from "../queries";

interface NewRobotFormProps {
    /** At least one. */
    teams: MyTeam[];
}

export function NewRobotForm(props: NewRobotFormProps): ReactNode {
    const { teams } = props;
    const modal = useAppModal();
    const navigate = useNavigate();
    const create = useCreateDesignMutation();
    const [name, setName] = useState("");
    const [teamId, setTeamId] = useState(teams[0].id);

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        create.mutate(
            { teamId, name: name.trim() },
            {
                onSuccess: ({ id, uploadKey }) => {
                    modal.close();
                    openUploadKey(uploadKey);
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
                {teams.length > 1 && (
                    <Select
                        label={m.asterTeam()}
                        value={teamId}
                        onChange={(value) => value && setTeamId(value)}
                        data={teams.map(({ id, first }) => ({
                            value: id,
                            label: teamLabel(first)
                        }))}
                        allowDeselect={false}
                    />
                )}
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={create.isPending}
                    disabled={!name.trim()}
                >
                    {m.asterCreate()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
