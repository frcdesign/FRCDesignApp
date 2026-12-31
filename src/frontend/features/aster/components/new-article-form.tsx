import { Anchor, Button, FileInput, Select } from "@mantine/core";
import { FileArrowUpIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, type SubmitEvent, useState } from "react";
import { type MyTeam, teamLabel } from "@backend/features/teams/contract";
import { ARTICLES } from "../../../../../skill/src/assembly/articles.ts";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { saveArticleFile } from "../article-file";
import { useAddArticleMutation } from "../queries";

/** Picks no team. */
const SOLO = "solo";

interface NewArticleFormProps {
    teams: MyTeam[];
}

export function NewArticleForm(props: NewArticleFormProps): ReactNode {
    const { teams } = props;
    const modal = useAppModal();
    const navigate = useNavigate();
    const add = useAddArticleMutation();
    const [teamId, setTeamId] = useState(teams[0]?.id ?? SOLO);
    const [file, setFile] = useState<File | null>(null);
    const example = ARTICLES.elevator;

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        if (!file) return;
        add.mutate(
            { teamId: teamId === SOLO ? undefined : teamId, file },
            {
                onSuccess: ({ id }) => {
                    modal.close();
                    void navigate({
                        to: "/aster/articles/$topic",
                        params: { topic: id }
                    });
                }
            }
        );
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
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
                <FileInput
                    label={m.asterArticleFile()}
                    description={m.asterArticleFileDescription()}
                    accept="application/json"
                    leftSection={<FileArrowUpIcon />}
                    value={file}
                    onChange={setFile}
                    clearable
                />
                {example && (
                    <Anchor
                        component="button"
                        type="button"
                        ta="start"
                        onClick={() => saveArticleFile(example)}
                    >
                        {m.asterArticleExampleFile()}
                    </Anchor>
                )}
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={add.isPending}
                    disabled={!file}
                >
                    {m.asterArticleAdd()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
