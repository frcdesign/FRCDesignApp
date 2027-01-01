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
import type {
    Mark,
    Pieces
} from "../../../../skill/src/assembly/article-marks.ts";
import type { Article } from "../../../../skill/src/assembly/articles.ts";
import type { Rename } from "../../../../skill/src/assembly/relink.ts";
import { teams } from "../../db/schema";
import type { ProposalStatus, DesignManifest, DesignSource } from "./contract";
import type { JobAnswer, JobRequest } from "./jobs-contract";
import type { TeamReference, TeamSetup } from "./team-setup-contract";

/** A robot hosted for a team, or a workspace off one, which the code calls a proposal. A robot's files, and its proposals', are in R2 under its id; see `files.ts`. */
export const designs = sqliteTable(
    "designs",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        // No cascade: a deleted row would leave its files behind.
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id),
        name: text("name").notNull(),
        // The robot it's a workspace of; null for a robot. No cascade, as for the team.
        proposalFor: text("proposal_for").references(
            (): AnySQLiteColumn => designs.id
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
        manifest: text("manifest", { mode: "json" }).$type<DesignManifest>(),
        publishedAt: integer("published_at", { mode: "timestamp_ms" })
    },
    (t) => [
        index("designs_team_idx").on(t.teamId),
        index("designs_public_idx").on(t.isPublic, t.publishedAt),
        index("designs_proposal_idx").on(t.proposalFor),
        uniqueIndex("designs_upload_key_idx").on(t.uploadKeyHash)
    ]
);

/** What a workspace has besides what every design does. */
export const designProposals = sqliteTable("design_proposals", {
    id: text("id")
        .primaryKey()
        .references(() => designs.id, { onDelete: "cascade" }),
    // Empty where nobody said.
    description: text("description").notNull(),
    status: text("status").$type<ProposalStatus>().notNull(),
    // The robot's version it's made from.
    base: integer("base").notNull(),
    // Its own version that's a copy of that one. What's newer is its own work.
    start: integer("start").notNull().default(1),
    // The robot's comment that asked for it.
    commentId: text("comment_id"),
    // The robot's version it became.
    mergedVersion: integer("merged_version")
});

/** A robot as it was published once, or copied from an earlier one. Only its name ever changes. */
export const designVersions = sqliteTable(
    "design_versions",
    {
        designId: text("design_id")
            .notNull()
            .references(() => designs.id, { onDelete: "cascade" }),
        // From 1, and never used again.
        number: integer("number").notNull(),
        name: text("name"),
        // What changed and why, in the words of whoever published it.
        note: text("note"),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
        manifest: text("manifest", { mode: "json" })
            .$type<DesignManifest>()
            .notNull(),
        // Null for one published before these were kept.
        source: text("source", { mode: "json" }).$type<DesignSource>(),
        // "ai" where an agent published it.
        by: text("by").$type<Author>(),
        // Which of the robot's it answers, by id.
        comments: text("comments", { mode: "json" }).$type<string[]>(),
        // What's called something else since the version before.
        renames: text("renames", { mode: "json" }).$type<Rename[]>(),
        // Every stored file it needs, by hash, its source's included.
        files: text("files", { mode: "json" }).$type<string[]>().notNull()
    },
    (t) => [primaryKey({ columns: [t.designId, t.number] })]
);

/** A comment on one of a robot's assemblies. Its picture is in R2; see `comments.ts`. */
export const designComments = sqliteTable(
    "design_comments",
    {
        id: text("id").primaryKey(),
        // No reference, since it can be an example's id, which has no row.
        designId: text("design_id").notNull(),
        // The assembly it's on, as the manifest names it.
        file: text("file").notNull(),
        status: text("status").$type<Comment["status"]>().notNull(),
        type: text("type").$type<CommentType>().notNull().default("change"),
        about: text("about", { mode: "json" })
            .$type<Omit<NewComment, "text" | "type">>()
            .notNull(),
        hasPicture: integer("has_picture", { mode: "boolean" }).notNull(),
        // When an AI last said it was on it. Null once it answers.
        workingAt: integer("working_at", { mode: "timestamp_ms" }),
        // The id of that one's key.
        workingBy: text("working_by")
    },
    (t) => [index("design_comments_design_idx").on(t.designId)]
);

/** What's said in a comment, which is its first, and the replies. */
export const designCommentMessages = sqliteTable(
    "design_comment_messages",
    {
        // In the order they were written.
        id: integer("id").primaryKey({ autoIncrement: true }),
        commentId: text("comment_id")
            .notNull()
            .references(() => designComments.id, { onDelete: "cascade" }),
        by: text("by").$type<Author>().notNull(),
        // Whose it is, or whose agent's. The robot's team is shown their name.
        userId: text("user_id").notNull(),
        at: integer("at", { mode: "timestamp_ms" }).notNull(),
        text: text("text").notNull(),
        extras: text("extras", { mode: "json" }).$type<ReplyExtras>(),
        // The robot's newest when it was written; null on an example.
        version: integer("version")
    },
    (t) => [index("design_comment_messages_comment_idx").on(t.commentId)]
);

/** The full name in Onshape of each person who has opened a robot's comments, which theirs are shown under. */
export const designCommenters = sqliteTable("design_commenters", {
    userId: text("user_id").primaryKey(),
    name: text("name").notNull()
});

/** An article only its team reads. What it says is in `articleVersions`, under its id. */
export const teamArticles = sqliteTable(
    "team_articles",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        // No cascade: a deleted row would leave its versions and comments behind.
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [index("team_articles_team_idx").on(t.teamId)]
);

/** How a team builds, as its members said once for every robot. */
export const teamSetups = sqliteTable("team_setups", {
    teamId: text("team_id")
        .primaryKey()
        .references(() => teams.id, { onDelete: "cascade" }),
    setup: text("setup", { mode: "json" }).$type<TeamSetup>().notNull(),
    updatedBy: text("updated_by").notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull()
});

/** What a team gives its AI agents to design from. Its file and text are in R2 under its id; see `team-setups.ts`. */
export const teamReferences = sqliteTable(
    "team_references",
    {
        id: text("id").primaryKey(),
        // No cascade: a deleted row would leave its file behind.
        teamId: text("team_id")
            .notNull()
            .references(() => teams.id),
        title: text("title").notNull(),
        note: text("note"),
        url: text("url"),
        file: text("file", { mode: "json" }).$type<TeamReference["file"]>(),
        hasText: integer("has_text", { mode: "boolean" }).notNull(),
        createdBy: text("created_by").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [index("team_references_team_idx").on(t.teamId)]
);

/** An article as it was published once in the app. The newest is shown, but for one of Aster's own whose file's number is as high. */
export const articleVersions = sqliteTable(
    "article_versions",
    {
        // One of Aster's own by its topic, or a team's by its id.
        topic: text("topic").notNull(),
        // The article's own `version`.
        number: integer("number").notNull(),
        article: text("article", { mode: "json" }).$type<Article>().notNull(),
        // What changed and why. Null for the file's, kept from before the first change.
        note: text("note"),
        // The comment it answers.
        commentId: text("comment_id"),
        // Null for the file's.
        by: text("by").$type<Author>(),
        createdBy: text("created_by"),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [primaryKey({ columns: [t.topic, t.number] })]
);

/** What the wiki's admins think of Aster's own articles, a piece at a time; see `article-marks.ts`. */
export const articleMarks = sqliteTable(
    "article_marks",
    {
        topic: text("topic").notNull(),
        // A piece, a section with its cards, or the whole article.
        target: text("target").notNull(),
        mark: text("mark").$type<Mark>().notNull(),
        // What it said then, to tell what changed since.
        seen: text("seen", { mode: "json" }).$type<Pieces>().notNull(),
        markedBy: text("marked_by").notNull(),
        markedAt: integer("marked_at", { mode: "timestamp_ms" }).notNull()
    },
    (t) => [primaryKey({ columns: [t.topic, t.target] })]
);

/** What a robot that was built and played did. */
export const designRecords = sqliteTable("design_records", {
    designId: text("design_id")
        .primaryKey()
        .references(() => designs.id, { onDelete: "cascade" }),
    season: integer("season").notNull(),
    // Null for the robot's own team.
    builtBy: integer("built_by"),
    results: text("results"),
    cadUrl: text("cad_url")
});

/** What an agent asked of its person's open tab, kept an hour; see `jobs.ts`. */
export const designJobs = sqliteTable(
    "design_jobs",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => crypto.randomUUID()),
        designId: text("design_id")
            .notNull()
            .references(() => designs.id, { onDelete: "cascade" }),
        // Whoever connected the agent, and whose tab does it.
        userId: text("user_id").notNull(),
        createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
        request: text("request", { mode: "json" })
            .$type<JobRequest>()
            .notNull(),
        // When a tab last said it's on it. Null until one takes it.
        beatAt: integer("beat_at", { mode: "timestamp_ms" }),
        // How many times a tab took it.
        tries: integer("tries").notNull().default(0),
        // Null until it's done.
        answer: text("answer", { mode: "json" }).$type<JobAnswer>()
    },
    (t) => [index("design_jobs_design_idx").on(t.designId, t.userId)]
);
