import { Button, Textarea, TextInput } from "@mantine/core";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, type SubmitEvent, useState } from "react";
import {
    MAX_DESIGN_NAME_LENGTH,
    MAX_VERSION_NOTE_LENGTH
} from "@backend/features/aster/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { useCreateWorkspaceMutation } from "../queries";

interface NewWorkspaceFormProps {
    /** The robot it's made from. */
    robotId: string;
}

/** Makes a workspace from a robot as it is now, and opens it. */
export function NewWorkspaceForm(props: NewWorkspaceFormProps): ReactNode {
    const { robotId } = props;
    const modal = useAppModal();
    const navigate = useNavigate();
    const create = useCreateWorkspaceMutation(robotId);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        create.mutate(
            {
                name: name.trim(),
                description: description.trim() || undefined
            },
            {
                onSuccess: ({ id }) => {
                    modal.close();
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
                <Textarea
                    label={m.asterWorkspaceFor()}
                    value={description}
                    maxLength={MAX_VERSION_NOTE_LENGTH}
                    autosize
                    minRows={2}
                    onChange={(event) =>
                        setDescription(event.currentTarget.value)
                    }
                />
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
