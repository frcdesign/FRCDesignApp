import { Center, Loader } from "@mantine/core";
import { type ReactNode, useEffect, useState } from "react";
import type { SceneUpdate } from "../../../skill/src/assembly/scene.ts";
import { Callout } from "../components/callout";
import { AssemblyViewer } from "../features/assemblies/components/assembly-viewer";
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

    useEffect(() => {
        const source = new EventSource("/changes");
        source.onmessage = () => setChanges((count) => count + 1);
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
                notice={notice}
            />
        </div>
    );
}
