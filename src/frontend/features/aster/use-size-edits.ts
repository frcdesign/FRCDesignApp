import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { DesignOut } from "@backend/features/aster/contract";
import { nameOf, type Report } from "../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneSize
} from "../../../../skill/src/assembly/scene.ts";
import { showReportableErrorToast } from "../../lib/errors";
import { showSuccessToast } from "../../lib/notifications";
import { m } from "../../paraglide/messages";
import type { SizeEditing } from "../assemblies/size-editing";
import { formatSize, sizeName } from "../assemblies/size-name";
import { resizeRobot } from "./agent/resize-robot";
import { keepBuilt, readDesignAgain, useSendCommentMutation } from "./queries";
import { uploadRobot } from "./upload-robot";
import type { UploadedRobot } from "./uploaded-robot";

/** A size someone is trying: as it's saved, and as it would be. */
interface Resized {
    from: SceneSize;
    to: SceneSize;
}

/** The sizes someone tried, which nobody else sees until they're saved. */
export interface TriedSizes {
    changes: Resized[];
    /** The version they were tried on. */
    version: number;
    /** The robot as it would be; absent where it can't be built. */
    built?: UploadedRobot;
    /** What's wrong with it that isn't with the saved one, or why it can't be built. */
    problems: string[];
}

export interface SizeEdits {
    /** What the viewer's list of sizes needs; absent for who can't change them. */
    editing?: SizeEditing;
    isBuilding: boolean;
    tried?: TriedSizes;
    discard: () => void;
    /** Makes it the robot's newest version; absent where only a comment can ask for it. */
    save?: () => void;
    /** Has an AI make the change, and fix what it causes. */
    ask: () => void;
    isSending: boolean;
}

/** Tries sizes on a robot in this tab, then saves them or asks an AI to. */
export function useSizeEdits(
    design: DesignOut,
    /** The whole robot's, as it's saved. */
    saved: { scene?: AssemblyScene; report?: Report }
): SizeEdits {
    const { id, version, documents, canComment, manage, isProtected } = design;
    const queryClient = useQueryClient();
    const { mutateAsync: sendComment } = useSendCommentMutation(id);
    const [tried, setTried] = useState<TriedSizes>();
    // Someone else's version is what's to be changed now
    const current = tried?.version === version ? tried : undefined;
    const build = useMutation({
        mutationFn: async (changes: Resized[]): Promise<TriedSizes> => {
            const on = { changes, version: version! };
            const sizes = Object.fromEntries(
                changes.map(({ to }) => [to.id, to.value])
            );
            const reply = await resizeRobot(id, on.version, sizes);
            if ("reason" in reply) return { ...on, problems: [reply.reason] };
            const { findings } = await keepBuilt(queryClient, id, reply);
            const known = new Set(saved.report?.findings.map(nameOf));
            return {
                ...on,
                built: reply,
                problems: findings
                    .filter((finding) => !known.has(nameOf(finding)))
                    .map(({ message }) => message)
            };
        },
        onSuccess: setTried,
        onError: (error) =>
            showReportableErrorToast(m.asterSizesBuildFailed(), error)
    });
    const discard = () => setTried(undefined);
    const save = useMutation({
        mutationFn: (robot: UploadedRobot) =>
            uploadRobot(
                robot,
                { query: { robot: id } },
                { note: changesText(current!), base: version }
            ),
        onSuccess: async () => {
            showSuccessToast(m.asterSizesSaved());
            // Shown as unsaved until it's the newest
            await readDesignAgain(queryClient, id);
        },
        onError: (error) =>
            showReportableErrorToast(m.asterSizesSaveFailed(), error)
    });
    const ask = useMutation({
        mutationFn: (tried: TriedSizes) =>
            sendComment({
                body: {
                    type: "change",
                    text: commentText(tried),
                    parts: [],
                    file: documents[0].file
                }
            }),
        onSuccess: () => {
            discard();
            showSuccessToast(m.asterSizesAsked());
        },
        onError: (error) =>
            showReportableErrorToast(m.asterSizesAskFailed(), error)
    });
    const isSending = save.isPending || ask.isPending;
    // What's new can't be told without what was there
    const canEdit =
        canComment && version !== undefined && saved.report !== undefined;
    return {
        editing: canEdit
            ? {
                  isBusy: build.isPending || isSending,
                  onTry: (size, value) => {
                      const sizes = new Map(
                          current?.changes.map(({ to }) => [to.id, to.value])
                      ).set(size, value);
                      const changes = (saved.scene?.sizes ?? []).flatMap(
                          (from) => {
                              const value = sizes.get(from.id) ?? from.value;
                              return value === from.value
                                  ? []
                                  : [{ from, to: { ...from, value } }];
                          }
                      );
                      if (changes.length) build.mutate(changes);
                      else discard();
                  }
              }
            : undefined,
        isBuilding: build.isPending,
        tried: current,
        discard,
        save:
            current?.built && manage && !isProtected
                ? () => save.mutate(current.built!)
                : undefined,
        ask: () => {
            if (current) ask.mutate(current);
        },
        isSending
    };
}

/** What was changed, a line for each. */
function changesText({ changes }: TriedSizes): string {
    return changes
        .map(({ from, to }) =>
            m.asterSizesChange({
                name: sizeName(from.name),
                from: formatSize(from),
                to: formatSize(to)
            })
        )
        .join("\n");
}

/** As many problems as are worth reading in a comment. */
const TOLD = 5;

function commentText(tried: TriedSizes): string {
    const { problems, built } = tried;
    return [
        m.asterSizesComment({ changes: changesText(tried) }),
        ...(problems.length
            ? [
                  built
                      ? m.asterSizesCommentProblems({ count: problems.length })
                      : m.asterSizesCommentUnbuilt(),
                  ...problems.slice(0, TOLD).map((each) => `- ${each}`)
              ]
            : [])
    ].join("\n");
}
