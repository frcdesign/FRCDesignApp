import { Center, Loader } from "@mantine/core";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import type { PlacedComment } from "../../../skill/src/assembly/comment.ts";
import type { SceneUpdate } from "../../../skill/src/assembly/scene.ts";
import { Callout } from "../components/callout";
import { AssemblyViewer } from "../features/assemblies/components/assembly-viewer";
import type { CommentStore } from "../features/assemblies/comments";
import { Status } from "../lib/status";
import { m } from "../paraglide/messages";
import { FileError } from "./file-error";

type Shown = Extract<SceneUpdate, { file: string }>;

/** What the server that sent this page is showing, as it changes. */
export function LocalViewer(): ReactNode {
    const [shown, setShown] = useState<Shown | undefined>(undefined);
    const [error, setError] = useState<string | undefined>(undefined);
    const [isStopped, setIsStopped] = useState(false);
    /** The assembly asked for: the top one without. */
    const [file, setFile] = useState<string | undefined>(undefined);
    /** How many times it's been told the files changed. */
    const [changes, setChanges] = useState(0);
    const [commented, setCommented] = useState(0);
    const [comments, setComments] = useState<PlacedComment[]>([]);
    const shownFile = shown?.file;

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
            if ("error" in update) {
                setError(update.error);
                return;
            }
            setShown(update);
            setError(undefined);
            document.title = update.scene.name;
        };
        // A stopped server is told of by `/changes`
        read().catch(() => undefined);
        return () => abort.abort();
    }, [file, changes]);

    useEffect(() => {
        if (shownFile === undefined) return;
        const abort = new AbortController();
        send(shownFile, "", undefined, abort.signal)
            .then(setComments)
            .catch((error: unknown) => {
                if (!abort.signal.aborted) console.error(error);
            });
        return () => abort.abort();
    }, [shownFile, commented, changes]);
    const store = useMemo(
        (): CommentStore => ({
            comments,
            add: async (comment) =>
                setComments(await send(shownFile ?? "", "", comment)),
            reply: async ({ file, id }, reply) => {
                await send(file, `/${id}`, reply);
                setComments(await send(shownFile ?? "", ""));
            },
            pictureUrl: ({ file, id }) =>
                `/pictures/${id}?file=${encodeURIComponent(file)}`
        }),
        [comments, shownFile]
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
                onOpen={setFile}
                comments={store}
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
