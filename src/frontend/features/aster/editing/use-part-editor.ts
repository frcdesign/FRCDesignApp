import { useDebouncedCallback } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ApiErrorKind } from "@backend/lib/api-error";
import type { DesignOut } from "@backend/features/aster/contract";
import type { PartEdit } from "../../../../../skill/src/assembly/edit.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import { AppError } from "../../../lib/errors";
import { showErrorToast } from "../../../lib/notifications";
import { m } from "../../../paraglide/messages";
import type { PartEditor } from "../../assemblies/part-editor";
import type { ShownDocument } from "../queries";
import { withSafeLinks } from "../safe-links";
import { EditSession } from "./edit-session";
import { RefusedError } from "./editor-client";

/** About as long as between two keys. */
const PAUSE_MS = 150;

interface Wanted {
    version: number;
    /** None for the robot with only what's being saved. */
    edit: PartEdit | undefined;
    file: string;
    /** The assembly it's a change to. */
    of: AssemblyScene;
}

/** An assembly as it would be. */
interface Built extends Pick<Wanted, "edit" | "of"> {
    scene: AssemblyScene;
}

interface UsedEditor {
    /** None for whoever can't change the robot. */
    editor?: PartEditor;
    /** What to draw in place of the assembly, while one of its parts is being edited or saved. */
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
    const [built, setBuilt] = useState<Built>();
    /** The last one with nothing in it that isn't saved, or being saved. */
    const [settled, setSettled] = useState<Built>();
    const [isBuilding, setIsBuilding] = useState(false);
    const [isWaiting, setIsWaiting] = useState(false);
    const [saving, setSaving] = useState(0);
    const [error, setError] = useState<string>();
    const wanted = useRef<Wanted>(undefined);
    const running = useRef<Promise<void>>(undefined);
    const lastBuilt = useRef<Built>(undefined);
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
            void sessionRef.current?.close();
            sessionRef.current = undefined;
        },
        [id]
    );

    // Its dialog has closed by the time it's saved
    useEffect(() => {
        if (!saving) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener("beforeunload", warn);
        return () => window.removeEventListener("beforeunload", warn);
    }, [saving]);

    const session = () =>
        (sessionRef.current ??= new EditSession(queryClient, id));

    const buildWanted = async () => {
        setIsBuilding(true);
        while (wanted.current) {
            const now: Wanted = wanted.current;
            const { version, edit, file, of } = now;
            try {
                const scene = await session().preview(version, edit, file);
                if (now !== wanted.current) continue;
                const next = { edit, scene: withSafeLinks(scene), of };
                lastBuilt.current = next;
                setBuilt(next);
                if (!edit) setSettled(next);
                setError(undefined);
            } catch (error) {
                if (now !== wanted.current) continue;
                setError(explain(error, m.asterEditFailed()));
            }
            wanted.current = undefined;
        }
        running.current = undefined;
        setIsBuilding(false);
    };
    // What's set while one is built is built after it, and only the last of those
    const build = useDebouncedCallback((next: Wanted) => {
        wanted.current = next;
        running.current ??= buildWanted();
    }, PAUSE_MS);

    // Again over what a teammate saves meanwhile
    useEffect(() => {
        if ((edit || saving) && scene && file && version !== undefined) {
            build({ version, edit, file, of: scene });
        }
        // eslint-disable-next-line react-x/exhaustive-deps, react-hooks/exhaustive-deps
    }, [edit, saving, scene, file, version]);

    if (!canEdit || !scene || !file) return {};

    /** Until the robot with what was saved has come. */
    const isSettled = settled && (saving > 0 || settled.of === scene);
    const settledScene = isSettled ? settled.scene : undefined;

    const start: PartEditor["start"] = (place) => {
        session()
            .warm(design, place)
            .catch((error: unknown) => console.error(error));
    };
    const show = (next: PartEdit | undefined) => {
        setEdit(next);
        setError(undefined);
        if (next) return;
        build.cancel();
        wanted.current = undefined;
        setBuilt(undefined);
    };
    const saveBehind = async (edit: PartEdit) => {
        setSaving((count) => count + 1);
        try {
            await session().save(version, edit);
        } catch (error) {
            showErrorToast(explain(error, m.asterSaveFailed()));
            setSettled(undefined);
        }
        setSaving((count) => count - 1);
    };
    const save = async (edit: PartEdit) => {
        const isMade = () => isSame(lastBuilt.current?.edit, edit);
        setIsWaiting(true);
        if (!isMade()) {
            build({ version, edit, file, of: scene });
            build.flush();
        }
        await running.current;
        setIsWaiting(false);
        // One that can't be made says so, and isn't saved
        if (!isMade()) return false;
        setSettled(lastBuilt.current);
        setBuilt(undefined);
        setEdit(undefined);
        void saveBehind(edit);
        return true;
    };
    return {
        editor: {
            saved: settledScene ?? scene,
            start,
            preview: show,
            isBuilding,
            isSaving: isWaiting,
            error,
            save
        },
        preview: edit && built ? built.scene : settledScene
    };
}

function isSame(a: PartEdit | undefined, b: PartEdit): boolean {
    return JSON.stringify(a) === JSON.stringify(b);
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
