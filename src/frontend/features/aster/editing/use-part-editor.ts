import { useDebouncedCallback } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ApiErrorKind } from "@backend/lib/api-error";
import type { DesignOut } from "@backend/features/aster/contract";
import type { PartEdit } from "../../../../../skill/src/assembly/edit.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { AppError } from "../../../lib/errors";
import { m } from "../../../paraglide/messages";
import type { PartEditor } from "../../assemblies/part-editor";
import type { ShownDocument } from "../queries";
import { withSafeLinks } from "../safe-links";
import { EditSession } from "./edit-session";
import { RefusedError } from "./editor-client";

/** Long enough to type a number in. */
const PAUSE_MS = 250;

interface Wanted {
    version: number;
    edit: PartEdit;
    file: string;
    /** The assembly it's a change to. */
    of: AssemblyScene;
}

interface UsedEditor {
    /** None for whoever can't change the robot. */
    editor?: PartEditor;
    /** What to draw in place of the assembly, while one of its parts is being edited. */
    preview?: AssemblyScene;
}

/** Editing the parts of a hosted robot's newest version. */
export function usePartEditor(
    design: DesignOut,
    shown: ShownDocument | undefined,
    isNewest: boolean
): UsedEditor {
    const queryClient = useQueryClient();
    const sessionRef = useRef<EditSession>(undefined);
    const [edit, setEdit] = useState<PartEdit>();
    const [preview, setPreview] = useState<{
        scene: AssemblyScene;
        /** The one it was made for. */
        of: AssemblyScene;
    }>();
    const [isBuilding, setIsBuilding] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string>();
    const wanted = useRef<Wanted>(undefined);
    const isRunning = useRef(false);
    const { id, version, manage, proposal } = design;
    const canEdit =
        isNewest &&
        manage !== undefined &&
        version !== undefined &&
        (proposal?.status ?? "open") === "open";
    const scene = shown?.scene;
    const file = shown?.document.file;

    useEffect(
        () => () => {
            sessionRef.current?.close();
            sessionRef.current = undefined;
        },
        [id]
    );

    const session = () =>
        (sessionRef.current ??= new EditSession(queryClient, id));

    const build = useDebouncedCallback(async (next: Wanted) => {
        wanted.current = next;
        // What's set while one is built is built after it, and only the last of those
        if (isRunning.current) return;
        isRunning.current = true;
        setIsBuilding(true);
        while (wanted.current) {
            const now: Wanted = wanted.current;
            const { version, edit, file, of } = now;
            try {
                const scene = await session().preview(version, edit, file);
                if (now !== wanted.current) continue;
                setPreview({ scene: withSafeLinks(scene), of });
                setError(undefined);
            } catch (error) {
                if (now !== wanted.current) continue;
                setError(explain(error, m.asterEditFailed()));
            }
            wanted.current = undefined;
        }
        isRunning.current = false;
        setIsBuilding(false);
    }, PAUSE_MS);

    // Again over what a teammate saves meanwhile
    useEffect(() => {
        if (edit && scene && file && version !== undefined) {
            build({ version, edit, file, of: scene });
        }
        // eslint-disable-next-line react-x/exhaustive-deps, react-hooks/exhaustive-deps
    }, [edit, scene, file, version]);

    if (!canEdit || !scene || !file) return {};

    const start = () => {
        session()
            .warm(design)
            .catch((error: unknown) => console.error(error));
    };
    const stopBuilding = () => {
        build.cancel();
        wanted.current = undefined;
    };
    const show = (next: PartEdit | undefined) => {
        setEdit(next);
        setError(undefined);
        if (next) return;
        stopBuilding();
        setPreview(undefined);
    };
    const save = async (edit: PartEdit) => {
        stopBuilding();
        setIsSaving(true);
        setError(undefined);
        try {
            await session().save(version, edit);
            // Its preview stays until the robot it's in has come
            setEdit(undefined);
            return true;
        } catch (error) {
            setError(explain(error, m.asterSaveFailed()));
            return false;
        } finally {
            setIsSaving(false);
        }
    };
    return {
        editor: {
            saved: scene,
            start,
            preview: show,
            isBuilding,
            isSaving,
            error,
            save
        },
        preview:
            preview && (edit !== undefined || preview.of === scene)
                ? preview.scene
                : undefined
    };
}

/** What whoever's editing can do something about, in its own words. */
function explain(error: unknown, otherwise: string): string {
    if (error instanceof RefusedError) return error.message;
    if (error instanceof AppError && error.body.kind === ApiErrorKind.HANDLED) {
        return error.body.message;
    }
    console.error(error);
    return otherwise;
}
