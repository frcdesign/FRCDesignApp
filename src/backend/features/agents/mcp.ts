/**
 * The Model Context Protocol, for agents that connect to the app itself: a request and its answer are one POST, and
 * nothing is kept between them. Newer clients fall back to this handshake.
 */
import { HttpStatus } from "http-status-ts";
import z from "zod";
import { ApiError, ApiErrorKind } from "../../lib/api-error";
import type { AppContext } from "../../lib/context";
import { describeError } from "../../lib/error-text";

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
    /** Whether it changes nothing. */
    isReadOnly?: boolean;
    /** Answers with text, or with what's written as JSON. */
    run: (c: AppContext, input: Input) => Promise<unknown>;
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
                tools: Object.entries(server.tools).map(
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
            return answer(await runTool(c, tool, given));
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

/** What goes wrong in a tool is told to the agent as its answer, so that it can try again. */
async function runTool(c: AppContext, tool: McpTool, given: unknown) {
    const parsed = tool.input.safeParse(given);
    if (!parsed.success) return failed(z.prettifyError(parsed.error));
    try {
        const result = await tool.run(c, parsed.data);
        const text =
            typeof result === "string" ? result : JSON.stringify(result);
        return { content: [{ type: "text", text }] };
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

function failed(text: string) {
    return { content: [{ type: "text", text }], isError: true };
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
