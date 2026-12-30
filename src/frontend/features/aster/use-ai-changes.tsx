import { Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { renderNotification, showInfoToast } from "../../lib/notifications";
import { m } from "../../paraglide/messages";
import { ASTER_URL } from "./navigation";
import { useVersionsQuery } from "./queries";

const seenKey = (designId: string) => `aster-seen-${designId}`;

const toastId = (designId: string) => `aster-ai-${designId}`;

/** Takes the notice down once its changes are looked at. */
export function useSeenAiChanges(designId: string): void {
    useEffect(() => {
        notifications.hide(toastId(designId));
    }, [designId]);
}

/** Tells someone on a robot's team what an AI published since they last looked, as it happens or once they're back. */
export function useAiChanges(designId: string, isOnTeam: boolean): void {
    const navigate = useNavigate();
    const { data } = useVersionsQuery(designId, isOnTeam);
    const versions = data?.versions;
    useEffect(() => {
        const newest = versions?.at(0)?.number;
        if (!versions || newest === undefined) return;
        const key = seenKey(designId);
        const saved = localStorage.getItem(key);
        localStorage.setItem(key, String(newest));
        // Nothing is news to someone who hasn't seen it before
        if (saved === null) return;
        const seen = Number(saved);
        const change = versions.find(
            ({ number, by }) => number > seen && by === "ai"
        );
        const before = versions.find(({ number }) => number <= seen);
        if (!change || !before) return;
        const id = toastId(designId);
        const message = (
            <>
                {m.asterAiChanged()}
                {change.note && (
                    <Text size="sm" lineClamp={3}>
                        {change.note}
                    </Text>
                )}
            </>
        );
        showInfoToast(
            renderNotification(message, {
                text: m.asterSeeChanges(),
                onClick: () =>
                    void navigate({
                        to: `${ASTER_URL}/$designId`,
                        params: { designId },
                        search: { compare: before.number, to: newest }
                    })
            }),
            { id, autoClose: false }
        );
    }, [designId, navigate, versions]);
}
