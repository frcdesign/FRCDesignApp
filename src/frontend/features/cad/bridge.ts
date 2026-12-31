/**
 * What the app and the add-in showing it say to each other: JSON, each a
 * `CadMessage` or a `CadAnswer`. The add-ins (`cad/`) hold the other end, and an
 * installed one is only as new as its last update, so a message's fields can be
 * added to but never change. See docs/architecture/cad.md.
 */
import { CadHost, type CadPartInfo } from "@backend/features/cad/contract";
import type { CadDecal } from "./decals";

/** Fusion passes a message as one string, so a file goes in pieces. */
const CHUNK_LENGTH = 256 * 1024;

/** A large part takes SOLIDWORKS a while to import; past this the add-in has died. */
const ANSWER_TIMEOUT_MS = 5 * 60 * 1000;

export type CadMessage =
    | {
          type: "insert";
          id: string;
          /** Names the configuration; see `CadPartOut`. */
          fileKey: string;
          part: CadPartInfo & { name: string };
          /** How many `step` messages follow, in order. */
          chunks: number;
          /** How many `decals` messages come before them, together a JSON list of `CadDecal`s. */
          decalChunks: number;
      }
    | { type: "decals"; id: string; index: number; text: string }
    | { type: "step"; id: string; index: number; text: string }
    | { type: "open-url"; url: string };

/** Why an add-in couldn't insert a part. */
export enum CadProblem {
    /** Nothing open that takes a part. */
    NO_DOCUMENT = "no-document",
    /** SOLIDWORKS keeps each part in a file, which goes beside the assembly's. */
    UNSAVED = "unsaved",
    /** A Fusion part design holds no other parts. */
    PART_DESIGN = "part-design",
    /** Anything else; `detail` says what. */
    FAILED = "failed"
}

export type CadAnswer =
    | {
          type: "inserted";
          id: string;
          /** Why some of its decals are missing. */
          decalProblem?: string;
      }
    | { type: "problem"; id: string; problem: CadProblem; detail?: string };

export class CadInsertError extends Error {
    constructor(
        readonly problem: CadProblem,
        detail?: string
    ) {
        super(detail ?? problem);
    }
}

declare global {
    interface Window {
        /** WebView2's, in SOLIDWORKS. */
        chrome?: {
            webview?: {
                postMessage: (message: string) => void;
                addEventListener: (
                    type: "message",
                    listener: (event: MessageEvent<string>) => void
                ) => void;
            };
        };
        /** Fusion's, which it adds some time after the page loads. */
        adsk?: {
            fusionSendData: (action: string, data: string) => Promise<string>;
        };
        /** Where Fusion hands the page a message. An empty answer reads as an error. */
        fusionJavaScriptHandler?: {
            handle: (action: string, data: string) => string;
        };
    }
}

const waiting = new Map<string, (answer: CadAnswer) => void>();

function receive(data: string): void {
    const answer = JSON.parse(data) as CadAnswer;
    waiting.get(answer.id)?.(answer);
}

const onWebviewMessage = (event: MessageEvent<string>) => receive(event.data);

/** Safe to repeat: the browser keeps one of the same listener. */
function listen(host: CadHost): void {
    switch (host) {
        case CadHost.SOLIDWORKS:
            window.chrome?.webview?.addEventListener(
                "message",
                onWebviewMessage
            );
            break;
        case CadHost.FUSION:
            window.fusionJavaScriptHandler = {
                handle: (_action, data) => {
                    receive(data);
                    return "ok";
                }
            };
            break;
    }
}

async function send(host: CadHost, message: CadMessage): Promise<void> {
    const data = JSON.stringify(message);
    const missing = () =>
        new CadInsertError(CadProblem.FAILED, "The add-in isn't there.");
    switch (host) {
        case CadHost.SOLIDWORKS:
            if (!window.chrome?.webview) throw missing();
            window.chrome.webview.postMessage(data);
            break;
        case CadHost.FUSION:
            if (!window.adsk) throw missing();
            await window.adsk.fusionSendData(message.type, data);
            break;
    }
}

function piecesOf(text: string): string[] {
    return Array.from(
        { length: Math.ceil(text.length / CHUNK_LENGTH) },
        (_, index) =>
            text.slice(index * CHUNK_LENGTH, (index + 1) * CHUNK_LENGTH)
    );
}

export interface CadFile {
    /** Names the configuration; see `CadPartOut`. */
    fileKey: string;
    part: CadPartInfo & { name: string };
    step: string;
    decals: CadDecal[];
}

interface CadInserted {
    /** Why some of its decals are missing. */
    decalProblem?: string;
}

/** Resolves once the part is in; throws a {@link CadInsertError} when the add-in says why it isn't. */
export async function insertIntoCad(
    host: CadHost,
    file: CadFile
): Promise<CadInserted> {
    listen(host);
    const id = crypto.randomUUID();
    const { fileKey, part } = file;
    const steps = piecesOf(file.step);
    const decals =
        file.decals.length > 0 ? piecesOf(JSON.stringify(file.decals)) : [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        const answered = new Promise<CadAnswer>((resolve, reject) => {
            waiting.set(id, resolve);
            timer = setTimeout(
                () =>
                    reject(
                        new CadInsertError(
                            CadProblem.FAILED,
                            "The add-in didn't answer."
                        )
                    ),
                ANSWER_TIMEOUT_MS
            );
        });
        const sending = (async () => {
            await send(host, {
                type: "insert",
                id,
                fileKey,
                part,
                chunks: steps.length,
                decalChunks: decals.length
            });
            for (const [index, text] of decals.entries()) {
                await send(host, { type: "decals", id, index, text });
            }
            // Last, as an add-in starts once it has them all
            for (const [index, text] of steps.entries()) {
                await send(host, { type: "step", id, index, text });
            }
        })();
        // The answer can come before the last send resolves, and a send that fails gets none
        const [answer] = await Promise.all([answered, sending]);
        if (answer.type === "problem") {
            throw new CadInsertError(answer.problem, answer.detail);
        }
        return { decalProblem: answer.decalProblem };
    } finally {
        clearTimeout(timer);
        waiting.delete(id);
    }
}

/** In the person's own browser: the add-in's has no tabs. */
export function openUrlFromCad(host: CadHost, url: string): void {
    send(host, {
        type: "open-url",
        url: new URL(url, window.location.href).href
    }).catch((error: unknown) => console.error("Failed to open a url", error));
}
