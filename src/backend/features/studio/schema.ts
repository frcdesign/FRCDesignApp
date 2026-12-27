import {
    type AnySQLiteColumn,
    index,
    integer,
    primaryKey,
    sqliteTable,
    text,
    uniqueIndex
} from "drizzle-orm/sqlite-core";
import type {
    Author,
    Comment,
    CommentType,
    NewComment,
    ReplyExtras
} from "../../../../skill/src/assembly/comment.ts";
import { teams } from "../../db/schema";
import type { ProposalStatus, StudioManifest, StudioSource } from "./contract";

/** A robot hosted for a team, or a proposal for one. A robot's files, and its proposals', are in R2 under its id; see `files.ts`. */
export const studios = sqliteTable(
    "studios",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        // No cascade: a deleted row would leave its files behind.
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id),
        name: text("name").notNull(),
        // The robot it's a proposal for; null for a robot. No cascade, as for the team.
        proposalFor: text("proposal_for").references(
            (): AnySQLiteColumn => studios.id
        ),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
        isPublic: integer("is_public", { mode: "boolean" })
            .notNull()
            .default(false),
        // Null while it has no view-only link.
        linkToken: text("link_token"),
        // The SHA-256 of the key the command publishes with. Nobody has a proposal's.
        uploadKeyHash: text("upload_key_hash").notNull(),
        // Who made that key, whom a publish is counted for.
        uploadKeyBy: text("upload_key_by").notNull(),
        // Its newest version's.
        manifest: text("manifest", { mode: "json" }).$type<StudioManifest>(),
        publishedAt: integer("published_at", { mode: "timestamp_ms" })
    },
    (t) => [
        index("studios_team_idx").on(t.teamId),
        index("studios_public_idx").on(t.isPublic, t.publishedAt),
        index("studios_proposal_idx").on(t.proposalFor),
        uniqueIndex("studios_upload_key_idx").on(t.uploadKeyHash)
    ]
);

/** What a proposal has besides what every studio does. */
export const studioProposals = sqliteTable("studio_proposals", {
    id: text("id")
        .primaryKey()
        .references(() => studios.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    status: text("status").$type<ProposalStatus>().notNull(),
    // The robot's version it's made from.
    base: integer("base").notNull(),
    // The robot's comment that asked for it.
    commentId: text("comment_id"),
    // The robot's version it became.
    mergedVersion: integer("merged_version")
});

/** A robot as it was published once, or copied from an earlier one. Only its name ever changes. */
export const studioVersions = sqliteTable(
    "studio_versions",
    {
        studioId: text("studio_id")
            .notNull()
            .references(() => studios.id, { onDelete: "cascade" }),
        // From 1, and never used again.
        number: integer("number").notNull(),
        name: text("name"),
        // What changed and why, in the words of whoever published it.
        note: text("note"),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
        manifest: text("manifest", { mode: "json" })
            .$type<StudioManifest>()
            .notNull(),
        // Null for one published before these were kept.
        source: text("source", { mode: "json" }).$type<StudioSource>(),
        // Every stored file it needs, by hash, its source's included.
        files: text("files", { mode: "json" }).$type<string[]>().notNull()
    },
    (t) => [primaryKey({ columns: [t.studioId, t.number] })]
);

/** A comment on one of a robot's assemblies. Its picture is in R2; see `comments.ts`. */
export const studioComments = sqliteTable(
    "studio_comments",
    {
        id: text("id").primaryKey(),
        // No reference, since it can be an example's id, which has no row.
        studioId: text("studio_id").notNull(),
        // The assembly it's on, as the manifest names it.
        file: text("file").notNull(),
        status: text("status").$type<Comment["status"]>().notNull(),
        type: text("type").$type<CommentType>().notNull().default("change"),
        about: text("about", { mode: "json" })
            .$type<Omit<NewComment, "text" | "type">>()
            .notNull(),
        hasPicture: integer("has_picture", { mode: "boolean" }).notNull()
    },
    (t) => [index("studio_comments_studio_idx").on(t.studioId)]
);

/** What's said in a comment, which is its first, and the replies. */
export const studioCommentMessages = sqliteTable(
    "studio_comment_messages",
    {
        // In the order they were written.
        id: integer("id").primaryKey({ autoIncrement: true }),
        commentId: text("comment_id")
            .notNull()
            .references(() => studioComments.id, { onDelete: "cascade" }),
        by: text("by").$type<Author>().notNull(),
        // Whose it is, or whose agent's. The robot's team is shown their name.
        userId: text("user_id").notNull(),
        at: integer("at", { mode: "timestamp_ms" }).notNull(),
        text: text("text").notNull(),
        extras: text("extras", { mode: "json" }).$type<ReplyExtras>(),
        // The robot's newest when it was written; null on an example.
        version: integer("version")
    },
    (t) => [index("studio_comment_messages_comment_idx").on(t.commentId)]
);

/** The full name in Onshape of each person who has opened a robot's comments, which theirs are shown under. */
export const studioCommenters = sqliteTable("studio_commenters", {
    userId: text("user_id").primaryKey(),
    name: text("name").notNull()
});
