import { openAppModal } from "../../components/open-app-modal";
import { m } from "../../paraglide/messages";
import { ReplaceMenuContent } from "./components/replace-menu";

/** Opens on one part, and more can be added to be replaced with it. */
export function openReplaceMenu(insertableId: string): void {
    openAppModal({
        title: m.replaceMenuTitle(),
        children: <ReplaceMenuContent insertableId={insertableId} />
    });
}
