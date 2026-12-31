import { Center, Loader } from "@mantine/core";
import { useHash } from "@mantine/hooks";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { PlacedComment } from "../../../skill/src/assembly/comment.ts";
import type { Report } from "../../../skill/src/assembly/report.ts";
import type { SceneUpdate } from "../../../skill/src/assembly/scene.ts";
import { TOPICS } from "../../../skill/src/assembly/topics.ts";
import { AppLink } from "../components/app-link";
import { Callout } from "../components/callout";
import { AssemblyViewer } from "../features/assemblies/components/assembly-viewer";
import type { CommentStore } from "../features/assemblies/comments";
import { Status } from "../lib/status";
import { m } from "../paraglide/messages";
import { FileError } from "./file-error";

const PROVEN_URL = "https://app.frcdesign.org/aster/proven";

type Shown = Extract<SceneUpdate, { file: string }>;

/** Something asked for after an assembly was shown, and about it. */
interface Of<Value> {
    of: Shown;
    value: Value;
}

/** What the server that sent this page is showing, as it changes. */
export function LocalViewer(): ReactNode {
    const [shown, setShown] = useState<Shown | undefined>(undefined);
    const [error, setError] = useState<string | undefined>(undefined);
    const [isReviewing, setIsReviewing] = useState(false);
    const [isStopped, setIsStopped] = useState(false);
    const [hash, setHash] = useHash({ getInitialValueInEffect: false });
    /** The assembly asked for: the top one without. */
    const file = new URLSearchParams(hash.slice(1)).get("file") ?? undefined;
    /** The one asked for that was last answered. */
    const [answered, setAnswered] = useState<string | undefined>(undefined);
    /** How many times it's been told the files changed. */
    const [changes, setChanges] = useState(0);
    const [commented, setCommented] = useState(0);
    const [saved, setSaved] = useState<Of<PlacedComment[]>>();
    const [checked, setChecked] = useState<Of<Report>>();
    const shownFile = shown?.file;
    // Another assembly's are about other parts
    const comments = useMemo(
        () => (saved && saved.of.file === shownFile ? saved.value : []),
        [saved, shownFile]
    );

    useEffect(() => {
        const source = new EventSource("/changes");
        source.onmessage = ({ data }) => {
            if (data === "comments") setCommented((count) => count + 1);
            else setChanges((count) => count + 1);
        };
        // Opened again after a stop, when what it shows may be old
        source.onopen = () => {
            setIsStopped(false);
            setChanges((count) => count + 1);
        };
        source.onerror = () => setIsStopped(true);
        return () => source.close();
    }, []);

    useEffect(() => {
        // It's listening first, so that no change is missed
        if (changes === 0) return;
        const abort = new AbortController();
        const read = async () => {
            const query = file ? `?file=${encodeURIComponent(file)}` : "";
            const response = await fetch(`/scene${query}`, {
                signal: abort.signal
            });
            const update = (await response.json()) as SceneUpdate;
            setAnswered(file);
            if ("error" in update) {
                setError(update.error);
                return;
            }
            setShown(update);
            setError(undefined);
            document.title = update.scene.name;
        };
        // A stopped server is told of by `/changes`
        read().catch(() => {
            if (!abort.signal.aborted) setAnswered(file);
        });
        return () => abort.abort();
    }, [file, changes]);

    useEffect(() => {
        if (shown === undefined) return;
        const abort = new AbortController();
        send(shown.file, "", undefined, abort.signal)
            .then((value) => setSaved({ of: shown, value }))
            .catch((error: unknown) => {
                if (!abort.signal.aborted) console.error(error);
            });
        return () => abort.abort();
    }, [shown, commented]);

    // After its comments, which the server can't send while it's checking
    useEffect(() => {
        if (shown === undefined) return;
        const abort = new AbortController();
        const read = async () => {
            const response = await fetch(
                `/report?file=${encodeURIComponent(shown.file)}`,
                { signal: abort.signal }
            );
            if (!response.ok) throw new Error(await response.text());
            const value = (await response.json()) as Report;
            setChecked({ of: shown, value });
        };
        read().catch((error: unknown) => {
            if (!abort.signal.aborted) console.error(error);
        });
        return () => abort.abort();
    }, [shown]);
    const store = useMemo(
        (): CommentStore => ({
            comments,
            add: async (comment) => {
                if (!shown) return;
                const value = await send(shown.file, "", comment);
                setSaved({ of: shown, value });
            },
            reply: async ({ file, id }, reply) => {
                if (!shown) return;
                await send(file, `/${id}`, reply);
                setSaved({ of: shown, value: await send(shown.file, "") });
            },
            pictureUrl: ({ file, id }) =>
                `/pictures/${id}?file=${encodeURIComponent(file)}`,
            canPropose: true
        }),
        [comments, shown]
    );

    if (shown === undefined) {
        return (
            <Center h="100dvh" p="md">
                {error ? <FileError error={error} isFirst /> : <Loader />}
            </Center>
        );
    }
    const notice = isStopped ? (
        <Callout status={Status.WARNING} text={m.assemblyViewerStopped()} />
    ) : (
        error && <FileError error={error} />
    );
    return (
        <div style={{ height: "100dvh" }}>
            <AssemblyViewer
                key={shown.file}
                {...shown}
                report={
                    checked?.of.file === shown.file ? checked.value : undefined
                }
                isChecking={checked?.of !== shown && !isStopped}
                opening={file === answered ? undefined : file}
                onOpen={(next) =>
                    setHash(new URLSearchParams({ file: next }).toString())
                }
                renderMethods={(topic) => (
                    <AppLink
                        href={`${PROVEN_URL}?topic=${topic}`}
                        size="sm"
                        display="block"
                        pb="sm"
                    >
                        {m.asterMethodsOfTopic({ topic: TOPICS[topic] })}
                    </AppLink>
                )}
                comments={store}
                review={{ isOpen: isReviewing, onChange: setIsReviewing }}
                notice={notice}
            />
        </div>
    );
}

/** Asks for an assembly's comments, after saving one or a reply if there's a body. */
async function send(
    file: string,
    path: string,
    body?: object,
    signal?: AbortSignal
): Promise<PlacedComment[]> {
    const response = await fetch(
        `/comments${path}?file=${encodeURIComponent(file)}`,
        {
            signal,
            ...(body && {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(body)
            })
        }
    );
    if (!response.ok) throw new Error(await response.text());
    return (await response.json()) as PlacedComment[];
}
