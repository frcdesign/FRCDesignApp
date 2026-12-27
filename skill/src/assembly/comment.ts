/** What people and AIs say about an assembly. A leaf: the viewer reads it too. */

export type Author = "team" | "ai";

export interface CommentMessage {
    by: Author;
    /** When, as an ISO time. */
    at: string;
    text: string;
}

/** Where the viewer looked from, in meters. */
export interface CommentView {
    /** From what it looks at to the eye. */
    direction: [number, number, number];
    target: [number, number, number];
    /** How much of the model fits down the picture. */
    height: number;
}

export interface NewComment {
    text: string;
    /** The ids of the parts it's about. */
    parts: string[];
    /** Those behind what's drawn on its picture, which someone may not have meant: for an AI to go by. */
    drawnOn?: string[];
    /** Where on its first part its pin is, in that part's axes and meters. */
    pin?: [number, number, number];
    pose?: string;
    /** How far each part that moves had been dragged, where that wasn't to a pose. In its file's units, or degrees. */
    moved?: Record<string, number>;
    view?: CommentView;
}

export interface Comment extends Omit<NewComment, "text"> {
    id: string;
    status: "open" | "resolved";
    /** Whether it has a screenshot, drawn on or not. */
    hasPicture: boolean;
    /** The first is the comment, and the rest replies. */
    messages: CommentMessage[];
}

/** A comment as it's seen from an assembly, which can be on one inside it. */
export interface PlacedComment extends Comment {
    /** The assembly it's on, as `AssemblyDocument` has it. */
    file: string;
}
