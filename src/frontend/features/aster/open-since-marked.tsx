import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { AppModalBody } from "../../components/app-modal";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { SinceMarked } from "./components/since-marked";

export function openSinceMarked(
    topic: string,
    piece: string,
    keep: (piece: string) => void
): void {
    const close = openAppModal({
        title: (
            <AppTitle
                title={m.asterMarkSince()}
                icon={<ClockCounterClockwiseIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: "lg",
        children: (
            <AppModalBody>
                <SinceMarked
                    topic={topic}
                    piece={piece}
                    onKeep={() => {
                        keep(piece);
                        close();
                    }}
                />
            </AppModalBody>
        )
    });
}
