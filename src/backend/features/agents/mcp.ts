/**
 * The Model Context Protocol, for agents that connect to the app itself: a request and its answer are one POST, and
 * nothing is kept between them. Newer clients fall back to this handshake.
 */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { ApiError, ApiErrorKind } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { describeError } from "../../lib/error-text";

/** Under what clients and what sits between take for a dead connection. */
const PROGRESS_MS = 15_000;

/** The newest first, which is offered to a client that asks for one we don't have. */
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];

enum RpcError {
    PARSE = -32700,
    INVALID_REQUEST = -32600,
    NO_METHOD = -32601,
    INVALID_PARAMS = -32602
}

export interface McpTool<Input = unknown> {
    description: string;
    input: z.ZodType<Input>;
    /** Whether the caller is told of it, for one that few may use. It still checks for itself when it runs. */
    isOffered?: (c: AppContext) => Promise<boolean>;
    /** Whether it changes nothing. */
    isReadOnly?: boolean;
    /** Whether it can hold on past the minute or so that clients give a call, which it's told in `isLong`. */
    canBeLong?: (input: Input) => boolean;
    /** Answers with text, with a picture, or with what's written as JSON. */
    run: (c: AppContext, input: Input, call: McpCall) => Promise<unknown>;
}

export interface McpCall {
    /** Ends once the client has gone, where that's known. */
    signal?: AbortSignal;
    /** Whether the client is kept on the line, so that it doesn't give up. */
    isLong: boolean;
}

/** An answer's picture, beside what's written as JSON. */
export class McpPicture {
    constructor(
        readonly about: unknown,
        readonly bytes: Uint8Array,
        readonly type: "image/png" | "image/jpeg" = "image/png"
    ) {}
}

/** Keeps each tool's own type of input while it's written. */
export function mcpTool<Input>(tool: McpTool<Input>): McpTool {
    return tool as McpTool;
}

interface McpServer {
    instructions: string;
    tools: Record<string, McpTool>;
}

const requestType = z.object({
    jsonrpc: z.literal("2.0"),
    id: z.union([z.string(), z.number()]).optional(),
    method: z.string(),
    params: z.record(z.string(), z.unknown()).optional()
});

export async function answerMcp(
    c: AppContext,
    server: McpServer
): Promise<Response> {
    const body: unknown = await c.req.json().catch(() => undefined);
    if (body === undefined) {
        return refuse(c, undefined, RpcError.PARSE, "That isn't JSON");
    }
    const parsed = requestType.safeParse(body);
    if (!parsed.success) {
        return refuse(
            c,
            undefined,
            RpcError.INVALID_REQUEST,
            "That isn't one JSON-RPC request"
        );
    }
    const { id, method, params = {} } = parsed.data;
    // A notification, which has no answer
    if (id === undefined) return c.body(null, HttpStatus.ACCEPTED);
    const answer = (result: unknown) => c.json({ jsonrpc: "2.0", id, result });
    switch (method) {
        case "initialize": {
            const asked = params.protocolVersion;
            return answer({
                protocolVersion:
                    VERSIONS.find((version) => version === asked) ??
                    VERSIONS[0],
                capabilities: { tools: {} },
                serverInfo: { name: "aster", title: "Aster", version: "1" },
                instructions: server.instructions
            });
        }
        case "ping":
            return answer({});
        case "tools/list":
            return answer({
                tools: (await offeredTools(c, server)).map(
                    ([name, { description, input, isReadOnly = false }]) => ({
                        name,
                        description,
                        inputSchema: z.toJSONSchema(input, { io: "input" }),
                        annotations: { readOnlyHint: isReadOnly }
                    })
                )
            });
        case "tools/call": {
            const { name, arguments: given = {} } = params;
            const tool =
                typeof name === "string" && Object.hasOwn(server.tools, name)
                    ? server.tools[name]
                    : undefined;
            if (!tool) {
                return refuse(
                    c,
                    id,
                    RpcError.INVALID_PARAMS,
                    `There's no tool ${String(name)}`
                );
            }
            const token = progressToken(params);
            const parsed = tool.input.safeParse(given);
            if (!parsed.success) {
                return answer(failed(z.prettifyError(parsed.error)));
            }
            if (
                token !== undefined &&
                tool.canBeLong?.(parsed.data) &&
                c.req.header("Accept")?.includes("text/event-stream")
            ) {
                return keepOnLine(c.req.raw.signal, token, async (signal) => ({
                    jsonrpc: "2.0",
                    id,
                    result: await runTool(c, tool, parsed.data, {
                        signal,
                        isLong: true
                    })
                }));
            }
            return answer(
                await runTool(c, tool, parsed.data, {
                    signal: c.req.raw.signal,
                    isLong: false
                })
            );
        }
        default:
            return refuse(
                c,
                id,
                RpcError.NO_METHOD,
                `There's no method ${method}`
            );
    }
}

async function offeredTools(
    c: AppContext,
    server: McpServer
): Promise<[string, McpTool][]> {
    const tools = Object.entries(server.tools);
    const offered = await Promise.all(
        tools.map(async ([, tool]) => (await tool.isOffered?.(c)) ?? true)
    );
    return tools.filter((_, index) => offered[index]);
}

/** What goes wrong in a tool is told to the agent as its answer, so that it can try again. */
async function runTool(
    c: AppContext,
    tool: McpTool,
    input: unknown,
    call: McpCall
) {
    try {
        const result = await tool.run(c, input, call);
        if (result instanceof McpPicture) {
            return { content: [textOf(result.about), pictureOf(result)] };
        }
        return { content: [textOf(result)] };
    } catch (error) {
        if (
            error instanceof ApiError &&
            error.body.kind !== ApiErrorKind.INTERNAL
        ) {
            return failed(error.body.message);
        }
        console.error(`An agent's tool failed: ${describeError(error)}`, error);
        return failed("Something went wrong in Aster. Try once more.");
    }
}

function textOf(result: unknown) {
    const text = typeof result === "string" ? result : JSON.stringify(result);
    return { type: "text", text };
}

function pictureOf({ bytes, type }: McpPicture) {
    const data = Buffer.from(bytes).toString("base64");
    return { type: "image", data, mimeType: type };
}

function failed(text: string) {
    return { content: [textOf(text)], isError: true };
}

function progressToken(params: Record<string, unknown>) {
    const parsed = z
        .object({ progressToken: z.union([z.string(), z.number()]) })
        .safeParse(params._meta);
    return parsed.data?.progressToken;
}

/** Answers as a stream that says it's still going until there's an answer, for clients that give up on silence. */
function keepOnLine(
    client: AbortSignal,
    token: string | number,
    run: (signal: AbortSignal) => Promise<object>
): Response {
    const gone = new AbortController();
    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval>;
    const leave = () => {
        clearInterval(timer);
        gone.abort();
    };
    client.addEventListener("abort", leave, { once: true });
    const stream = new ReadableStream<Uint8Array>({
        start: async (controller) => {
            const send = (message: object) => {
                const data = JSON.stringify(message);
                controller.enqueue(
                    encoder.encode(`event: message\ndata: ${data}\n\n`)
                );
            };
            let progress = 0;
            const stillGoing = () =>
                send({
                    jsonrpc: "2.0",
                    method: "notifications/progress",
                    params: { progressToken: token, progress: ++progress }
                });
            stillGoing();
            timer = setInterval(stillGoing, PROGRESS_MS);
            const answer = await run(gone.signal);
            clearInterval(timer);
            if (gone.signal.aborted) return;
            send(answer);
            controller.close();
        },
        cancel: leave
    });
    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-store"
        }
    });
}

function refuse(
    c: AppContext,
    id: string | number | undefined,
    code: RpcError,
    message: string
): Response {
    return c.json(
        { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
        id === undefined ? HttpStatus.BAD_REQUEST : HttpStatus.OK
    );
}
