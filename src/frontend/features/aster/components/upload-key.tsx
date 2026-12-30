import { Button, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { CopyField } from "../../../components/copy-field";

interface UploadKeyProps {
    uploadKey: string;
}

/** The one time a key is shown. */
export function UploadKey(props: UploadKeyProps): ReactNode {
    const { uploadKey } = props;
    const modal = useAppModal();
    return (
        <>
            <AppModalBody>
                <CopyField
                    label="FRCDESIGN_ASTER_KEY"
                    description={m.asterUploadKeyOnce()}
                    value={uploadKey}
                />
                <Text>{m.asterUploadKeyUse()}</Text>
            </AppModalBody>
            <AppModalFooter>
                <Button ml="auto" onClick={modal.close}>
                    {m.asterDone()}
                </Button>
            </AppModalFooter>
        </>
    );
}
