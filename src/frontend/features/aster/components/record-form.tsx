import { Button } from "@mantine/core";
import { type ReactNode, type SubmitEvent, useState } from "react";
import type { DesignRecord } from "@backend/features/aster/methods-contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { useSaveRecordMutation } from "../queries";
import { fromRecordValues, toRecordValues } from "../record-values";
import { RecordFields } from "./record-fields";

interface RecordFormProps {
    designId: string;
    /** The link the robot was opened with, which its query is kept under. */
    link: string | undefined;
    record?: DesignRecord;
}

export function RecordForm(props: RecordFormProps): ReactNode {
    const { designId, link, record } = props;
    const modal = useAppModal();
    const save = useSaveRecordMutation(designId, link);
    const [values, setValues] = useState(() => toRecordValues(record));
    const entered = fromRecordValues(values);

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        if (entered) save.mutate(entered, { onSuccess: () => modal.close() });
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <RecordFields values={values} onChange={setValues} />
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={save.isPending}
                    disabled={!entered}
                >
                    {m.asterMethodSave()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
