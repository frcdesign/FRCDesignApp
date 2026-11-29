/**
 * Researching COTS parts with FRCDesign's usage data (see docs/featurescripts/cots-research.md).
 *
 * FRCDesign (https://app.frcdesign.org) is an Onshape app whose libraries hold most of the COTS parts FRC and FTC teams
 * use. The endpoints used here need no sign-in (and aren't Onshape's, so they don't count against Onshape's API
 * limits); docs/featurescripts/cots-research.md lists the others:
 *
 * - `/api/library-version/library/{library}`: the library's current version, which the data below is cached by.
 * - `/api/library-data/library/{library}?v={version}`: its groups and parts ("insertables").
 * - `/api/analytics/parts/library/{library}?from=...&to=...`: how often each part was inserted.
 * - `/api/analytics/insertable/library/{library}/element/{element id}?from=...&to=...`: how often each of a part's
 *   configuration options was chosen.
 * - `/api/configuration/insertable/{insertable id}?v={version}`: a part's configuration parameters, and its
 *   configurations' part numbers, names, and vendor links.
 */

import { partition } from "../util/text.ts";

export const API = "https://app.frcdesign.org/api";
export const LIBRARIES: Record<string, string> = { frc: "frc-design-lib", config: "config-lib", mkcad: "mkcad" };

export class CotsError extends Error {}

export class Part {
    constructor(
        public name: string,
        public group: string,
        public vendors: string[],
        public uses: number,
        public insertableId: string,
        public elementId: string
    ) {}
}

export interface Response {
    status: number;
    text: string;
    json(): any;
}

/** What requests FRCDesign's API: `fetch`, or a stand-in in tests. */
export interface Session {
    get(url: string, params: Record<string, string | number>): Promise<Response>;
}

export const fetchSession: Session = {
    async get(url, params) {
        const query = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)])).toString();
        const response = await fetch(query ? `${url}?${query}` : url, { signal: AbortSignal.timeout(60000) });
        const text = await response.text();
        return { status: response.status, text, json: () => JSON.parse(text) };
    }
};

function isoDate(date: Date): string {
    const pad = (value: number): string => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export class FrcDesign {
    library: string;
    period: { from: string; to: string };
    private cachedVersion: number | null = null;

    constructor(
        library: string,
        days = 365,
        private session: Session = fetchSession
    ) {
        this.library = LIBRARIES[library] ?? library;
        const today = new Date();
        const from = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
        this.period = { from: isoDate(from), to: isoDate(today) };
    }

    async get(path: string, query: Record<string, string | number> = {}): Promise<any> {
        const response = await this.session.get(API + path, query);
        if (response.status !== 200) {
            throw new CotsError(`FRCDesign returned ${response.status} for ${path}: ${response.text.slice(0, 200)}`);
        }
        return response.json();
    }

    async version(): Promise<number> {
        if (this.cachedVersion === null) this.cachedVersion = (await this.get(`/library-version/library/${this.library}`)).version;
        return this.cachedVersion!;
    }

    /** Every part in the library, most used first. */
    async parts(): Promise<Part[]> {
        const data = await this.get(`/library-data/library/${this.library}`, { v: await this.version() });
        const uses = new Map<string, number>();
        for (const entry of await this.get(`/analytics/parts/library/${this.library}`, this.period)) {
            uses.set(entry.path.elementId, entry.useCount);
        }
        const groups = new Map(Object.entries(data.groups as Record<string, any>).map(([id, group]) => [id, group.name]));
        const parts = Object.values(data.insertables as Record<string, any>).map(
            (insertable) =>
                new Part(
                    insertable.name,
                    groups.get(insertable.groupId) ?? "",
                    insertable.vendors || [],
                    uses.get(insertable.elementId) ?? 0,
                    insertable.id,
                    insertable.elementId
                )
        );
        return parts.sort((a, b) => b.uses - a.uses || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    }

    /** How often each of a part's configuration options was chosen, as lines of text. */
    async options(part: Part): Promise<string[]> {
        const usage = await this.get(`/analytics/insertable/library/${this.library}/element/${part.elementId}`, this.period);
        const lines: string[] = [];
        for (const parameter of usage.parameters ?? []) {
            if (parameter.type !== "enum") {
                lines.push(`${parameter.name} (${parameter.type})`);
                continue;
            }
            const condition = parameter.path?.length ? ` when ${parameter.path.join(" / ")}` : "";
            // Stable, as Python's sorted is
            const values = [...parameter.values].sort((a: any, b: any) => b.count - a.count);
            const counts = values.map((value: any) => `${value.label} = ${value.count}`).join(", ");
            lines.push(`${parameter.name}${condition} (${parameter.total}): ${counts}`);
        }
        return lines;
    }

    /**
     * A part's configurations with part numbers: maps of `partNumber`, `name`, and `url`, and `options`, the options its
     * `configurationKey` chooses (options left at their defaults aren't in it).
     */
    async records(part: Part): Promise<Record<string, any>[]> {
        const configuration = await this.get(`/configuration/insertable/${part.insertableId}`, { v: await this.version() });
        const parameters = new Map<string, any>((configuration.parameters ?? []).map((parameter: any) => [parameter.id, parameter]));
        const records: Record<string, any>[] = configuration.records ?? [];
        for (const record of records) {
            const options: string[] = [];
            for (const pair of (record.configurationKey || "").split(";").filter(Boolean)) {
                const [parameterId, , value] = partition(pair, "=");
                const parameter = parameters.get(parameterId) ?? { name: parameterId };
                const names = new Map<string, string>((parameter.options || []).map((option: any) => [option.id, option.name]));
                options.push(`${parameter.name} = ${names.get(value) ?? value}`);
            }
            record.options = options.join(", ");
        }
        return records;
    }
}

/** The parts whose names (or groups) match query, a regular expression (ignoring case). */
export function find(parts: Part[], query: string): Part[] {
    let pattern: RegExp;
    try {
        pattern = new RegExp(query, "i");
    } catch (error) {
        throw new CotsError(`Invalid regular expression ${query}: ${(error as Error).message}`);
    }
    return parts.filter((part) => pattern.test(part.name) || pattern.test(part.group));
}
