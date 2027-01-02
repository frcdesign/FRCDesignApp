/** A report as a Discord webhook message, and posting it. */
import { HttpStatus } from "http-status-ts";
import { internalError } from "../../lib/api-error";
import { FeedbackCategory } from "./contract";
import type { Report } from "./report";
import { detailLines, errorLines, truncate } from "./report-lines";

interface DiscordEmbedField {
    name: string;
    value: string;
    inline?: boolean;
}

interface DiscordEmbed {
    title?: string;
    url?: string;
    description: string;
    color: number;
    fields?: DiscordEmbedField[];
    footer?: { text: string };
    timestamp?: string;
}

export interface DiscordMessage {
    embeds: DiscordEmbed[];
    /** Empty, so text a reporter typed can't ping anyone. */
    allowed_mentions: { parse: [] };
    /** A forum opens the post as a thread named this, and needs one; a text channel refuses it. */
    thread_name?: string;
    /** The forum's own tag ids; absent when the forum has none configured. */
    applied_tags?: string[];
}

/** Discord's limits on an embed; the total is across a message's embeds. */
const TITLE_LIMIT = 256;
const FIELD_LIMIT = 1024;
const DESCRIPTION_LIMIT = 4096;
const EMBEDS_LIMIT = 6000;
const THREAD_NAME_LIMIT = 100;

const RED = 0xe03131;
const BLUE = 0x1c7ed6;
const ORANGE = 0xf08c00;
const GRAY = 0x868e96;
const GREEN = 0x2f9e44;

const CATEGORY_COLORS: Record<FeedbackCategory, number> = {
    [FeedbackCategory.BUG]: RED,
    [FeedbackCategory.BROKEN_CONFIGURATION]: RED,
    [FeedbackCategory.INCORRECT_GEOMETRY]: ORANGE,
    [FeedbackCategory.METADATA]: ORANGE,
    [FeedbackCategory.ORGANIZATION]: ORANGE,
    [FeedbackCategory.FEATURE_REQUEST]: BLUE,
    [FeedbackCategory.PART_REQUEST]: BLUE,
    [FeedbackCategory.KUDOS]: GREEN,
    [FeedbackCategory.OTHER]: GRAY
};

/** Fenced, so a value can't format the rest of the embed. */
function code(text: string, limit = FIELD_LIMIT): string {
    const fence = "```";
    const clean = text.replaceAll(fence, "'''");
    return fence + "\n" + truncate(clean, limit - 8) + "\n" + fence;
}

function field(name: string, value: string, inline = false) {
    return { name, value: truncate(value, FIELD_LIMIT), inline };
}

/** What the reporter is reporting, shown first. */
function reportFields(report: Report): DiscordEmbedField[] {
    const { diagnostics, part } = report;
    const fields: DiscordEmbedField[] = [];
    if (part) {
        fields.push(field("Part", `${part.groupName} / ${part.name}`));
        if (part.configuration?.length) {
            fields.push(
                field("Configuration", code(part.configuration.join("\n")))
            );
        }
    }
    if (report.featureScript) {
        const { name, releaseVersion, sourceUrl } = report.featureScript;
        const value = releaseVersion ? `${name} v${releaseVersion}` : name;
        fields.push(
            field(
                "FeatureScript",
                sourceUrl ? `${value} ([source](${sourceUrl}))` : value
            )
        );
    }
    if (diagnostics.error) {
        fields.push(
            field("Error", code(errorLines(diagnostics.error).join("\n")))
        );
    }
    if (report.contact) {
        fields.push(field("Discord username", report.contact, true));
    }
    if (report.teamNumber !== undefined) {
        fields.push(field("Team number", String(report.teamNumber), true));
    }
    return fields;
}

function embedLength(embed: DiscordEmbed): number {
    return (
        (embed.title?.length ?? 0) +
        embed.description.length +
        (embed.footer?.text.length ?? 0) +
        (embed.fields ?? []).reduce(
            (total, each) => total + each.name.length + each.value.length,
            0
        )
    );
}

/**
 * Two embeds: the report as the reporter wrote it, then a gray block of where
 * it came from. Discord has no collapsible embed, so the details go last.
 */
export function buildReportMessage(report: Report): DiscordMessage {
    const title = truncate(report.title, TITLE_LIMIT);
    const main: DiscordEmbed = {
        title,
        url: report.part?.url ?? report.featureScript?.url,
        description: report.message || "_No description given._",
        color: CATEGORY_COLORS[report.category],
        fields: reportFields(report)
    };
    const details: DiscordEmbed = {
        description: code(detailLines(report).join("\n"), DESCRIPTION_LIMIT),
        color: GRAY,
        footer: { text: `Report ${report.id}` },
        timestamp: report.createdAt.toISOString()
    };
    // The message is what gives: everything else is short and bounded.
    const excess = embedLength(main) + embedLength(details) - EMBEDS_LIMIT;
    if (excess > 0) {
        main.description = truncate(
            main.description,
            main.description.length - excess
        );
    }
    return {
        embeds: [main, details],
        allowed_mentions: { parse: [] },
        thread_name: truncate(title, THREAD_NAME_LIMIT),
        ...(report.tagIds.length > 0 && { applied_tags: report.tagIds })
    };
}

function send(url: URL, message: DiscordMessage): Promise<Response> {
    return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message)
    });
}

/**
 * Opens the report's thread in the topic's forum channel. A tag id the forum
 * doesn't have fails the whole post, so a refused tagged post goes again
 * untagged: a report matters more than its tags.
 */
export async function postToDiscord(
    webhookUrl: string,
    message: DiscordMessage
): Promise<void> {
    const url = new URL(webhookUrl);
    // Without it a message Discord drops still answers 204.
    url.searchParams.set("wait", "true");

    let response = await send(url, message);
    if (response.status === HttpStatus.BAD_REQUEST && message.applied_tags) {
        console.error(
            "Discord refused a tagged report; sending it untagged",
            await response.text().catch(() => "")
        );
        // Undefined is left out of the JSON.
        response = await send(url, { ...message, applied_tags: undefined });
    }
    if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw internalError(
            `Discord answered ${response.status}: ${text}`,
            HttpStatus.BAD_GATEWAY
        );
    }
}
