import { Button, FileInput, Select, Textarea, TextInput } from "@mantine/core";
import { ImageIcon } from "@phosphor-icons/react";
import { type ReactNode, type SubmitEvent, useState } from "react";
import type { DesignDocument } from "@backend/features/aster/contract";
import {
    KEEP_PICTURE,
    MAX_METHOD_TEXT_LENGTH,
    MAX_METHOD_TITLE_LENGTH,
    MAX_URL_LENGTH,
    type DesignRecord,
    type ProvenMethod
} from "@backend/features/aster/methods-contract";
import {
    TOPIC_IDS,
    type TopicId,
    TOPICS
} from "../../../../../skill/src/assembly/topics.ts";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { showReportableErrorToast } from "../../../lib/errors";
import { m } from "../../../paraglide/messages";
import { toJpeg } from "../jpeg";
import { useSaveMethodMutation } from "../queries";
import { changeLabel, urlProblem, worksLabel } from "../record-values";

const TOPIC_OPTIONS = TOPIC_IDS.map((value) => ({
    value,
    label: TOPICS[value]
}));

interface MethodFormProps {
    designId: string;
    record: DesignRecord;
    /** The robot's assemblies, one of which can show it. */
    documents: DesignDocument[];
    /** The one to change; a new one without. */
    method?: ProvenMethod;
}

/** What worked on a past robot, why, and what its team would change. */
export function MethodForm(props: MethodFormProps): ReactNode {
    const { designId, record, documents, method } = props;
    const modal = useAppModal();
    const save = useSaveMethodMutation(designId);
    const [topic, setTopic] = useState<TopicId | null>(method?.topic ?? null);
    const [title, setTitle] = useState(method?.title ?? "");
    const [works, setWorks] = useState(method?.works ?? "");
    const [change, setChange] = useState(method?.change ?? "");
    const [url, setUrl] = useState(method?.url ?? "");
    const [file, setFile] = useState<string | null>(
        documents.some((each) => each.file === method?.file)
            ? method!.file!
            : null
    );
    const [picture, setPicture] = useState<string | undefined>(
        method?.picture && KEEP_PICTURE
    );
    const [chosen, setChosen] = useState<File | null>(null);
    const [isReading, setIsReading] = useState(false);
    const isReady =
        topic !== null &&
        [title, works, change].every((text) => text.trim()) &&
        !urlProblem(url) &&
        !isReading;

    const choosePicture = async (next: File | null) => {
        setChosen(next);
        setPicture(undefined);
        if (!next) return;
        setIsReading(true);
        try {
            setPicture(await toJpeg(next));
        } catch (error) {
            setChosen(null);
            showReportableErrorToast(m.asterMethodPictureFailed(), error);
        } finally {
            setIsReading(false);
        }
    };
    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        if (!isReady) return;
        save.mutate(
            {
                id: method?.id,
                body: {
                    topic,
                    title: title.trim(),
                    works: works.trim(),
                    change: change.trim(),
                    url: url.trim() || undefined,
                    file: file ?? undefined,
                    picture
                }
            },
            { onSuccess: () => modal.close() }
        );
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <Select
                    label={m.asterMethodTopic()}
                    data={TOPIC_OPTIONS}
                    value={topic}
                    onChange={setTopic}
                    searchable
                    allowDeselect={false}
                />
                <TextInput
                    label={m.asterMethodTitle()}
                    value={title}
                    maxLength={MAX_METHOD_TITLE_LENGTH}
                    onChange={(event) => setTitle(event.currentTarget.value)}
                />
                <Textarea
                    label={worksLabel(record)}
                    value={works}
                    maxLength={MAX_METHOD_TEXT_LENGTH}
                    autosize
                    minRows={3}
                    onChange={(event) => setWorks(event.currentTarget.value)}
                />
                <Textarea
                    label={changeLabel(record)}
                    value={change}
                    maxLength={MAX_METHOD_TEXT_LENGTH}
                    autosize
                    minRows={2}
                    onChange={(event) => setChange(event.currentTarget.value)}
                />
                <FileInput
                    label={m.asterMethodPicture()}
                    accept="image/*"
                    leftSection={<ImageIcon />}
                    placeholder={picture && method?.title}
                    value={chosen}
                    clearable
                    onChange={(next) => void choosePicture(next)}
                />
                <TextInput
                    label={m.asterMethodUrl()}
                    description={m.asterMethodUrlDescription()}
                    value={url}
                    maxLength={MAX_URL_LENGTH}
                    error={urlProblem(url)}
                    onChange={(event) => setUrl(event.currentTarget.value)}
                />
                {documents.length > 0 && (
                    <Select
                        label={m.asterMethodAssembly()}
                        data={documents.map(({ file, name }) => ({
                            value: file,
                            label: name
                        }))}
                        value={file}
                        onChange={setFile}
                        searchable
                        clearable
                    />
                )}
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={save.isPending || isReading}
                    disabled={!isReady}
                >
                    {m.asterMethodSave()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
