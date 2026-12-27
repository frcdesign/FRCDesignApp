/** Separate from the other modals, which open this one. */
import { KeyIcon } from "@phosphor-icons/react";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { UploadKey } from "./components/upload-key";

export const MODAL_SIZE = 460;

export function openUploadKey(uploadKey: string): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.studioUploadKey()}
                icon={<KeyIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: MODAL_SIZE,
        children: <UploadKey uploadKey={uploadKey} />
    });
}
