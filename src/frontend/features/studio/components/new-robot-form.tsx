import { Button, Select, TextInput } from "@mantine/core";
import { useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, type ReactNode, useState } from "react";
import { MAX_STUDIO_NAME_LENGTH } from "@backend/features/studio/contract";
import { type MyTeam, teamLabel } from "@backend/features/teams/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { openUploadKey } from "../open-upload-key";
import { useCreateStudioMutation } from "../queries";

/** Stands for no team in the picker. */
const EXAMPLE = "example";

interface NewRobotFormProps {
    /** At least one, unless it can be an example. */
    teams: MyTeam[];
    canMakeExample: boolean;
}

export function NewRobotForm(props: NewRobotFormProps): ReactNode {
    const { teams, canMakeExample } = props;
    const modal = useAppModal();
    const navigate = useNavigate();
    const create = useCreateStudioMutation();
    const [name, setName] = useState("");
    const [teamId, setTeamId] = useState(teams[0]?.id ?? EXAMPLE);

    const choices = teams.map(({ id, first }) => ({
        value: id,
        label: teamLabel(first)
    }));
    if (canMakeExample) {
        choices.push({ value: EXAMPLE, label: m.studioExample() });
    }

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        create.mutate(
            {
                teamId: teamId === EXAMPLE ? undefined : teamId,
                name: name.trim()
            },
            {
                onSuccess: ({ id, uploadKey }) => {
                    modal.close();
                    openUploadKey(uploadKey);
                    void navigate({
                        to: "/studio/$studioId",
                        params: { studioId: id }
                    });
                }
            }
        );
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <TextInput
                    label={m.studioName()}
                    value={name}
                    maxLength={MAX_STUDIO_NAME_LENGTH}
                    onChange={(event) => setName(event.currentTarget.value)}
                    data-autofocus
                />
                {choices.length > 1 && (
                    <Select
                        label={m.studioTeam()}
                        value={teamId}
                        onChange={(value) => value && setTeamId(value)}
                        data={choices}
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
                    {m.studioCreate()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
