import type { PlacedComment } from "../../../../skill/src/assembly/comment.ts";
import type { AssemblyScene } from "../../../../skill/src/assembly/scene.ts";

/**
 * A robot's comments as one of its assemblies shows them: its own, and those on each assembly inside it, whose parts are
 * named from here. The top one also has any on an assembly that's no longer in the robot, so that none is lost.
 */
export function placeComments(
    comments: readonly PlacedComment[],
    file: string,
    assemblies: AssemblyScene["assemblies"],
    robot: { top: string; files: ReadonlySet<string> }
): PlacedComment[] {
    return comments.flatMap((comment) => {
        if (comment.file === file) return [comment];
        // One that's there more than once is commented on where it first is
        const inside = assemblies.find((each) => each.file === comment.file);
        if (!inside) {
            const isLost = file === robot.top && !robot.files.has(comment.file);
            return isLost ? [comment] : [];
        }
        const named = (id: string) => `${inside.id}/${id}`;
        return [
            {
                ...comment,
                parts: comment.parts.map(named),
                drawnOn: comment.drawnOn?.map(named),
                tagged: comment.tagged?.map((each) => ({
                    ...each,
                    part: named(each.part)
                })),
                messages: comment.messages.map((message) => ({
                    ...message,
                    parts: message.parts?.map(named)
                }))
            }
        ];
    });
}
