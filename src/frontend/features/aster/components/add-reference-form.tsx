import {
    Button,
    FileInput,
    SegmentedControl,
    Textarea,
    TextInput
} from "@mantine/core";
import { FileArrowUpIcon } from "@phosphor-icons/react";
import { type ReactNode, type SubmitEvent, useState } from "react";
import {
    MAX_REFERENCE_NOTE_LENGTH,
    MAX_REFERENCE_TITLE_LENGTH
} from "@backend/features/aster/team-setup-contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { useAddReferenceMutation } from "../team-setup-queries";

type Kind = "file" | "link" | "notes";

interface AddReferenceFormProps {
    /** Absent for someone on their own. */
    teamId: string | undefined;
}

export function AddReferenceForm(props: AddReferenceFormProps): ReactNode {
    const { teamId } = props;
    const modal = useAppModal();
    const add = useAddReferenceMutation();
    const [kind, setKind] = useState<Kind>("file");
    const [title, setTitle] = useState("");
    const [note, setNote] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [link, setLink] = useState("");
    const [notes, setNotes] = useState("");

    const url = link.trim();
    const isLink = /^https?:\/\/\S+$/.test(url) && URL.canParse(url);
    const isFilled = {
        file: file !== null,
        link: isLink,
        notes: notes.trim() !== ""
    }[kind];

    const chooseFile = (chosen: File | null) => {
        setFile(chosen);
        if (chosen && !title) {
            const name = chosen.name.replace(/\.[^.]+$/, "");
            setTitle(name.slice(0, MAX_REFERENCE_TITLE_LENGTH));
        }
    };

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        add.mutate(
            {
                teamId,
                title: title.trim(),
                note: note.trim() || undefined,
                file: kind === "file" ? (file ?? undefined) : undefined,
                url: kind === "link" ? url : undefined,
                notes: kind === "notes" ? notes : undefined
            },
            { onSuccess: () => modal.close() }
        );
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <SegmentedControl<Kind>
                    fullWidth
                    value={kind}
                    onChange={setKind}
                    data={[
                        { value: "file", label: m.asterReferenceFile() },
                        { value: "link", label: m.asterReferenceLink() },
                        { value: "notes", label: m.asterReferenceNotes() }
                    ]}
                />
                {kind === "file" && (
                    <FileInput
                        label={m.asterReferenceFile()}
                        description={m.asterReferenceFileDescription()}
                        accept="application/pdf,image/*,.txt,.md,.csv"
                        leftSection={<FileArrowUpIcon />}
                        value={file}
                        onChange={chooseFile}
                        clearable
                    />
                )}
                {kind === "link" && (
                    <TextInput
                        label={m.asterReferenceLink()}
                        value={link}
                        onChange={(event) => setLink(event.currentTarget.value)}
                        error={url && !isLink && m.asterReferenceLinkInvalid()}
                    />
                )}
                {kind === "notes" && (
                    <Textarea
                        label={m.asterReferenceNotes()}
                        value={notes}
                        onChange={(event) =>
                            setNotes(event.currentTarget.value)
                        }
                        autosize
                        minRows={4}
                        maxRows={12}
                    />
                )}
                <TextInput
                    label={m.asterReferenceTitle()}
                    value={title}
                    maxLength={MAX_REFERENCE_TITLE_LENGTH}
                    onChange={(event) => setTitle(event.currentTarget.value)}
                />
                <TextInput
                    label={m.asterReferenceWhy()}
                    placeholder={m.asterReferenceWhyExample()}
                    value={note}
                    maxLength={MAX_REFERENCE_NOTE_LENGTH}
                    onChange={(event) => setNote(event.currentTarget.value)}
                />
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={add.isPending}
                    disabled={!isFilled || !title.trim()}
                >
                    {m.asterReferenceAdd()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
