/** What a robot's page and the worker that edits it say to each other. */
import type { PartEdit } from "../../../../../skill/src/assembly/edit.ts";
import type {
    EditedRobot,
    OpenedRobot
} from "../../../../../skill/src/assembly/robot-editor.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { DesignSource } from "@backend/features/aster/contract";

/** Each thing asked, and what it answers. */
export interface EditorCalls {
    /** Which of a version's files it hasn't been given. */
    missing: (source: DesignSource) => string[];
    open: (robot: OpenedRobot) => void;
    warm: (place: Pick<PartEdit, "file" | "entry">) => void;
    preview: (edits: readonly PartEdit[], file: string) => AssemblyScene;
    save: (edit: PartEdit) => EditedRobot;
    saved: (version: number) => void;
    learn: (file: string) => void;
    check: () => {
        reports: Record<string, string>;
        files: EditedRobot["files"];
    };
}

export interface EditorRequest {
    id: number;
    call: keyof EditorCalls;
    given: unknown[];
}

export type EditorReply =
    | { id: number; answer: unknown }
    | {
          id: number;
          error: string;
          stack?: string;
          /** The part can't be made as it was set, rather than something of ours breaking. */
          isTheirs: boolean;
      };
