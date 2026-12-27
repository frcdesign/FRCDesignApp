import { Button, Text } from "@mantine/core";
import { type ReactNode } from "react";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { CopyField } from "./copy-field";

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
                    label="FRCDESIGN_STUDIO_KEY"
                    description={m.studioUploadKeyOnce()}
                    value={uploadKey}
                />
                <Text>{m.studioUploadKeyUse()}</Text>
            </AppModalBody>
            <AppModalFooter>
                <Button ml="auto" onClick={modal.close}>
                    {m.studioDone()}
                </Button>
            </AppModalFooter>
        </>
    );
}
