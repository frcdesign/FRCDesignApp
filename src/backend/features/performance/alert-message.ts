/** New alerts as a message for the private Discord channel. */
import type { DiscordMessage } from "../feedback/discord";
import { type Alert, AlertRule } from "./contract";

const RED = 0xe03131;
/** Discord's limit on a description is 4096 characters. */
const MOST_LINES = 20;

export function buildAlertMessage(
    alerts: Alert[],
    environment: string,
    appUrl: string
): DiscordMessage {
    const lines = alerts
        .slice(0, MOST_LINES)
        .map((alert) => `- ${describeAlert(alert)}`);
    if (alerts.length > MOST_LINES) {
        lines.push(`- And ${alerts.length - MOST_LINES} more`);
    }
    const count = alerts.length === 1 ? "1 alert" : `${alerts.length} alerts`;
    return {
        embeds: [
            {
                title: `${count} on ${environment}`,
                url: `${appUrl}/dashboard/performance?environment=${environment}`,
                description: lines.join("\n"),
                color: RED
            }
        ],
        allowed_mentions: { parse: [] }
    };
}

export function describeAlert({ rule, subject, value, limit }: Alert): string {
    switch (rule) {
        case AlertRule.WORKFLOW_CALLS:
            return `The release workflow made ${count(value)} Onshape calls in a day. They count toward the yearly limit. Alerts over ${count(limit)}.`;
        case AlertRule.ONSHAPE_CALLS:
            return `The app made ${count(value)} Onshape calls in a day. Alerts over ${count(limit)}.`;
        case AlertRule.REQUESTS:
            return `The app was sent ${count(value)} requests in a day. Alerts over ${count(limit)}.`;
        case AlertRule.FAILURES:
            return `${Math.round(value * 100)}% of requests failed in the last hour. Alerts over ${Math.round(limit * 100)}%.`;
        case AlertRule.SLOW_ROUTE:
        case AlertRule.SLOW_WAIT:
            return `\`${subject}\` now takes up to ${seconds(value)} for 95% of requests. Alerts over ${seconds(limit)}.`;
        case AlertRule.DAY_COST:
            return `Cloudflare charged ${dollars(value)} for one day. Alerts over ${dollars(limit)}.`;
        case AlertRule.PERIOD_COST:
            return `Cloudflare's bill is heading for ${dollars(value)} this period. Alerts over ${dollars(limit)}.`;
        case AlertRule.DATABASE_SIZE:
            return `The database is ${gigabytes(value)}. It stops at 10 GB. Alerts over ${gigabytes(limit)}.`;
    }
}

function count(value: number): string {
    return Math.round(value).toLocaleString("en-US");
}

function seconds(ms: number): string {
    return `${(ms / 1000).toFixed(1)} s`;
}

function dollars(value: number): string {
    return `$${value.toFixed(2)}`;
}

function gigabytes(bytes: number): string {
    return `${(bytes / 1e9).toFixed(1)} GB`;
}
