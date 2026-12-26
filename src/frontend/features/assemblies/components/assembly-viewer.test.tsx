import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../../../__test_utils__/render";
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import type { Finding } from "../../../../../skill/src/assembly/report.ts";
import type { AssemblyScene } from "../../../../../skill/src/assembly/scene.ts";
import type { CommentStore } from "../comments";
import { dragAction, wheelZoomsInToward } from "../mouse-controls";
import { AssemblyViewer } from "./assembly-viewer";

afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
});

const tight = (copy: number): Finding => ({
    check: "hole-size",
    severity: "error",
    parts: [`arm/screws#${copy}`, "plate"],
    message: `arm/screws#${copy} is 0.19 in across, too big for the 0.188 in hole in plate`
});

/** A plate, and an arm holding two screws. */
function show(findings: Finding[] | undefined, comments?: CommentStore) {
    const mesh = { primitives: [], lines: [], connectors: [] };
    const placed = { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] };
    const scene = {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: [
            { name: "0.25 in aluminum plate", massGrams: 453.59237, mesh },
            { name: "Button Head Screw", partNumber: "WCP-0253", mesh }
        ],
        parts: [
            {
                id: "plate",
                entry: "plate",
                category: "plate",
                model: 0,
                placed
            },
            {
                id: "arm/screws#1",
                entry: "arm/screws",
                category: "cots",
                model: 1,
                placed
            },
            {
                id: "arm/screws#2",
                entry: "arm/screws",
                category: "cots",
                model: 1,
                placed
            }
        ],
        assemblies: [{ id: "arm", name: "Arm", file: "arm.assembly.json" }]
    } as unknown as AssemblyScene;
    const onOpen = vi.fn();
    renderWithProviders(
        <AssemblyViewer
            scene={scene}
            report={
                findings && {
                    findings,
                    accepted: [],
                    joints: [],
                    parts: 3,
                    massGrams: 453.59237,
                    massUnknown: ["arm/screws"],
                    sizeMm: {}
                }
            }
            isChecking={!findings}
            file="robot.assembly.json"
            documents={[
                { file: "robot.assembly.json", name: "Robot" },
                { file: "arm.assembly.json", name: "Arm" }
            ]}
            onOpen={onOpen}
            comments={comments}
        />
    );
    return onOpen;
}

const row = (label: string) =>
    screen.getByTitle(label).closest<HTMLElement>("[data-value]")!;

const expand = (label: string) =>
    fireEvent.click(within(row(label)).getAllByRole("button")[0]);

it("lists a problem its copies share once, and picks their parts", () => {
    show([tight(1), tight(2)]);
    expect(screen.getByText("At least 1.00 lb")).toBeDefined();
    fireEvent.click(screen.getByText("Problems"));

    const problem = screen.getByText(/too big for/);
    expect(problem.textContent).toBe(
        "arm/screws is 0.19 in across, too big for the 0.188 in hole in plate"
    );
    fireEvent.click(problem);
    expect(screen.getByText("plate, arm/screws")).toBeDefined();
});

it("lists an assembly's parts under it, and its copies under them", () => {
    show([]);
    expect(screen.queryByTitle("screws")).toBeNull();
    expand("arm");
    fireEvent.click(row("screws"));
    expect(screen.getByText("WCP-0253")).toBeDefined();
    expect(row("arm").dataset.selected).toBe("true");

    expand("screws");
    fireEvent.click(row("screws#2"));
    expect(row("screws#2").dataset.selected).toBe("true");
    expect(row("screws").dataset.selected).toBeUndefined();
});

it("shows only the parts got one way, wherever they are", () => {
    show([]);
    fireEvent.click(screen.getByPlaceholderText("All categories"));
    fireEvent.click(screen.getByText("COTS (2)"));
    expect(screen.queryByTitle("plate")).toBeNull();
    expect(row("screws").dataset.selected).toBe("true");
});

it("hides a part, and shows it again", () => {
    show([]);
    fireEvent.click(row("plate"));
    fireEvent.click(screen.getByText("Hide"));
    fireEvent.click(screen.getByText("Show all"));
    expect(screen.queryByText("Show all")).toBeNull();
});

it("opens an assembly by itself", () => {
    const onOpen = show([]);
    fireEvent.doubleClick(row("arm"));
    expect(onOpen).toHaveBeenCalledWith("arm.assembly.json");
});

it("moves the view as each program does", () => {
    const press = { button: 1, ctrlKey: false, metaKey: false };
    const plain = { ...press, shiftKey: false };
    const shift = { ...press, shiftKey: true };
    const ctrl = { ...plain, ctrlKey: true };
    const right = { ...plain, button: 2 };
    const presses = [plain, shift, ctrl, right, { ...ctrl, button: 2 }];
    const actions = (program: Parameters<typeof dragAction>[0]) =>
        presses.map((each) => dragAction(program, each));
    expect(actions("onshape")).toEqual(["pan", "pan", "pan", "rotate", "pan"]);
    expect(actions("solidworks").slice(0, 3)).toEqual([
        "rotate",
        "zoom",
        "pan"
    ]);
    expect(actions("inventor").slice(0, 2)).toEqual(["pan", "rotate"]);

    const isWheelReversed = true;
    expect(wheelZoomsInToward({ program: "onshape", isWheelReversed })).toBe(
        true
    );
    expect(wheelZoomsInToward({ program: "inventor", isWheelReversed })).toBe(
        false
    );
});

it("comments on what's picked, by the name its copies share", async () => {
    const add = vi.fn(() => Promise.resolve());
    show([], { comments: [], add, reply: vi.fn(), pictureUrl: () => "" });
    expand("arm");
    fireEvent.click(row("screws"));
    fireEvent.click(screen.getByText("Comment"));
    fireEvent.change(screen.getByPlaceholderText("What should change?"), {
        target: { value: "Use longer ones" }
    });
    fireEvent.click(screen.getByText("Comment"));
    await waitFor(() =>
        expect(add).toHaveBeenCalledWith(
            expect.objectContaining({
                text: "Use longer ones",
                parts: ["arm/screws"],
                pose: "start"
            })
        )
    );
    expect(await screen.findByText("No comments yet")).toBeDefined();
});

it("shows a comment's parts and replies, and resolves it", async () => {
    const at = "2026-12-01T12:00:00.000Z";
    const comment: PlacedComment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        parts: ["arm/screws"],
        hasPicture: false,
        messages: [
            { by: "team", at, text: "Too short" },
            { by: "ai", at: "2026-12-01T12:01:00.000Z", text: "Which ones?" }
        ]
    };
    const reply = vi.fn(() => Promise.resolve());
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply,
        pictureUrl: () => ""
    });
    fireEvent.click(screen.getByText("Comments"));
    fireEvent.click(screen.getByText("Too short"));
    expect(screen.getByText("Which ones?")).toBeDefined();
    expect(screen.getByText("AI")).toBeDefined();
    expect(screen.getByText("Hide")).toBeDefined();

    fireEvent.click(screen.getByText("Resolve"));
    await waitFor(() =>
        expect(reply).toHaveBeenCalledWith(comment, {
            status: "resolved",
            text: undefined
        })
    );
});

it("shows an assembly before it's checked", () => {
    show(undefined);
    expect(row("plate")).toBeDefined();
    expect(screen.getByText("At least 1.00 lb")).toBeDefined();
    fireEvent.click(screen.getByText("Problems"));
    expect(screen.queryByText("No problems found")).toBeNull();
});
