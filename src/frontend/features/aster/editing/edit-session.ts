import type { QueryClient } from "@tanstack/react-query";
import { HttpStatus } from "http-status-ts";
import type {
    CheckedIn,
    DesignOut,
    DesignVersionOut,
    EditIn,
    MissingFilesIn,
    MissingFilesOut,
    PublishOut
} from "@backend/features/aster/contract";
import type { PartEdit } from "../../../../../skill/src/assembly/edit.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import {
    apiGet,
    apiGetBytes,
    apiGetGzipped,
    apiPost,
    apiPutBytes
} from "../../../lib/api-client";
import { AppError } from "../../../lib/errors";
import { takeTurns } from "../../../lib/take-turns";
import { m } from "../../../paraglide/messages";
import { designQueryKey, toDesignPath } from "../queries";
import { EditorClient, RefusedError } from "./editor-client";

/** How many teammates' saves one can lose to before it gives up. */
const MOST_TRIES = 5;
/** A version nobody has finished checking by now, someone closed too soon. */
const ABANDONED_MS = 3 * 60_000;

/** A worker with a version of the robot open in it. */
class OpenRobot {
    private client: EditorClient | undefined;
    private opened: { version: number; done: Promise<void> } | undefined;

    constructor(private readonly path: string) {}

    /** The worker, once it's at a version. */
    async at(version: number): Promise<EditorClient> {
        if (!this.client || this.client.isBroken) {
            this.client = new EditorClient();
            this.opened = undefined;
        }
        const { client } = this;
        let { opened } = this;
        if (opened?.version !== version) {
            const before = opened?.done.catch(() => undefined);
            const done = Promise.resolve(before).then(() =>
                this.open(client, version)
            );
            opened = { version, done };
            this.opened = opened;
            done.catch(() => (this.opened = undefined));
        }
        await opened.done;
        return client;
    }

    private async open(client: EditorClient, version: number): Promise<void> {
        const { manifest, source } = await apiGet<DesignVersionOut>(
            `${this.path}/versions/${version}`
        );
        if (!source) throw new RefusedError(m.asterEditNoFiles());
        const missing = await client.ask("missing", source);
        const inTurn = takeTurns(6);
        const files = await Promise.all(
            missing.map((hash) =>
                inTurn(async () => {
                    const bytes = source.built?.includes(hash)
                        ? await apiGetGzipped(`${this.path}/packs/${hash}`)
                        : await apiGetBytes(`${this.path}/files/${hash}`);
                    return [hash, bytes] as const;
                })
            )
        );
        await client.ask("open", {
            version,
            manifest,
            source,
            files: new Map(files)
        });
    }

    async saved(version: number): Promise<void> {
        await this.client?.ask("saved", version);
        this.opened = { version, done: Promise.resolve() };
    }

    stop(): void {
        this.client?.stop();
        this.client = undefined;
    }
}

/** Editing one robot, for as long as its page is open. */
export class EditSession {
    private readonly path: string;
    private readonly editing: OpenRobot;
    /** Apart, since checking a whole robot takes half a minute. */
    private readonly checking: OpenRobot;
    private toCheck: number | undefined;
    private isChecking = false;
    /** The last save, which the next one waits for. */
    private saving: Promise<unknown> = Promise.resolve();
    /** Those being saved, in order. */
    private unsaved: readonly PartEdit[] = [];
    /** The last version saved here, which the page can be a moment behind. */
    private saved = 0;
    private isClosed = false;
    /** The files whose parts have been checked before. */
    private readonly learned = new Set<string>();

    constructor(
        private readonly queryClient: QueryClient,
        private readonly designId: string
    ) {
        this.path = toDesignPath(designId);
        this.editing = new OpenRobot(this.path);
        this.checking = new OpenRobot(this.path);
    }

    /** Has the robot ready for a part's first change, and for the check after it. */
    async warm(
        { version, checking }: DesignOut,
        place: Pick<PartEdit, "file" | "entry">
    ): Promise<void> {
        const client = await this.editing.at(this.newest(version!));
        await client.ask("warm", place);
        const since = checking && new Date(checking.since).getTime();
        if (since && Date.now() - since > ABANDONED_MS) this.check(version!);
        else await this.learn(version!, place.file);
    }

    /** What the robot is with what's being saved, and with an edit if there is one. */
    async preview(
        version: number,
        edit: PartEdit | undefined,
        file: string
    ): Promise<AssemblyScene> {
        const client = await this.editing.at(this.newest(version));
        const edits = edit ? [...this.unsaved, edit] : this.unsaved;
        return client.ask("preview", edits, file);
    }

    /** Saves an edit as the robot's next version, over anything teammates have saved since. */
    async save(shown: number, edit: PartEdit): Promise<void> {
        this.unsaved = [...this.unsaved, edit];
        const before = this.saving;
        const done = before.then(() => this.saveNow(shown, edit));
        this.saving = done.catch(() => undefined);
        await done;
        await this.queryClient.invalidateQueries({
            queryKey: designQueryKey(this.designId, undefined)
        });
    }

    private async saveNow(shown: number, edit: PartEdit): Promise<void> {
        let base = this.newest(shown);
        try {
            for (let tries = 1; ; tries++) {
                const client = await this.editing.at(base);
                const { files, manifest, source } = await client.ask(
                    "save",
                    edit
                );
                try {
                    await this.upload(files, base);
                    const { version } = await apiPost<PublishOut>(
                        `${this.path}/edit/publish`,
                        { body: { ...manifest, source, base } satisfies EditIn }
                    );
                    await this.editing.saved(version);
                    this.saved = version;
                    this.check(version);
                    return;
                } catch (error) {
                    const newest = isConflict(error)
                        ? await this.newestVersion()
                        : base;
                    if (newest === base || tries === MOST_TRIES) throw error;
                    base = newest;
                }
            }
        } finally {
            this.unsaved = this.unsaved.filter((each) => each !== edit);
        }
    }

    private newest(version: number): number {
        return Math.max(version, this.saved);
    }

    /** Checks what a part is in, so that checking it once it's changed only takes a few seconds. */
    private async learn(version: number, file: string): Promise<void> {
        if (this.learned.has(file)) return;
        this.learned.add(file);
        const client = await this.checking.at(this.newest(version));
        await client.ask("learn", file);
    }

    /** Lets go of its workers, once what it's saving and checking is done. */
    async close(): Promise<void> {
        this.isClosed = true;
        await this.saving;
        this.editing.stop();
        if (!this.isChecking) this.checking.stop();
    }

    private check(version: number): void {
        this.toCheck = version;
        if (!this.isChecking) void this.checkAll();
    }

    /** One that's saved while another is checked waits for it, and only the last of them is checked. */
    private async checkAll(): Promise<void> {
        this.isChecking = true;
        while (this.toCheck !== undefined) {
            const version = this.toCheck;
            this.toCheck = undefined;
            try {
                const client = await this.checking.at(version);
                const { reports, files } = await client.ask("check");
                await this.upload(files);
                await apiPost(`${this.path}/edit/reports`, {
                    body: { version, reports } satisfies CheckedIn
                });
            } catch (error) {
                // The last report stays, and the next edit has it checked again
                console.error(error);
            }
        }
        this.isChecking = false;
        if (this.isClosed) this.checking.stop();
    }

    private async upload(
        files: ReadonlyMap<string, Uint8Array<ArrayBuffer>>,
        base?: number
    ): Promise<void> {
        const { missing } = await apiPost<MissingFilesOut>(
            `${this.path}/edit/missing`,
            {
                body: {
                    files: [...files.keys()],
                    base
                } satisfies MissingFilesIn
            }
        );
        await Promise.all(
            missing.map((hash) =>
                apiPutBytes(`${this.path}/edit/files/${hash}`, files.get(hash)!)
            )
        );
    }

    private async newestVersion(): Promise<number> {
        const design = await apiGet<DesignOut>(this.path, {
            query: { again: "" }
        });
        return design.version!;
    }
}

function isConflict(error: unknown): boolean {
    return (
        error instanceof AppError &&
        error.request?.status === HttpStatus.CONFLICT
    );
}
