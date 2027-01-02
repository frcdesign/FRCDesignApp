import {
    act,
    cleanup,
    fireEvent,
    screen,
    waitFor,
    within
} from "@testing-library/react";
import {
    BoxGeometry,
    CylinderGeometry,
    EdgesGeometry,
    type LineSegments,
    OrthographicCamera,
    Raycaster,
    Vector3
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "../../../../__test_utils__/render";
import type { PlacedComment } from "../../../../../skill/src/assembly/comment.ts";
import type {
    Finding,
    Report
} from "../../../../../skill/src/assembly/report.ts";
import type {
    AssemblyScene,
    SceneBoard,
    ScenePart,
    SceneSequence
} from "../../../../../skill/src/assembly/scene.ts";
import type { CommentStore } from "../comments";
import { pulled } from "../drag";
import {
    NOT_ZOOMED,
    panBy,
    partsUnder,
    type Screenshot,
    type Shape,
    zoomAt
} from "../drawing";
import { outlineAround } from "../guides";
import { type Handle, Handles } from "../handles";
import { passGestures } from "../pin-gestures";
import { forgetFingers } from "../lost-fingers";
import {
    distancesBetween,
    lengthsOf,
    type Measured,
    measuredFrom,
    sizesOf
} from "../measured";
import {
    DEFAULT_MOUSE_CONTROLS,
    dragAction,
    wheelZoomsInToward
} from "../mouse-controls";
import { AssemblyViewer } from "./assembly-viewer";
import type { Frame, Vec3 } from "../../../../../skill/src/assembly/frames.ts";
import {
    type Drawn,
    findTagged,
    geometryAt,
    holeAround,
    isSameGeometry
} from "../tagged-geometry";
import { DetailPicker } from "../detail";
import { Mechanism } from "../../../../../skill/src/assembly/motion.ts";
import { edgeOpacity, type Moved } from "../assembly-stage";
import { buildSimplePart, loadSimplifier, SimpleMesh } from "../simple-part";
import { plateAlone } from "../plate-look";
import { platesOf } from "../plates";
import { focusOnExample, type RestShown, showRest } from "../example-focus";
import { settledParts } from "../nearby";
import { focusOn, playFocus, tintsOf } from "../focus";
import { poseIn } from "../sequences";
import { liftsIn } from "../lifts";
import { amountsAt, eased, paceOf, partOf, uneased } from "../playback";
import { realTimeOf } from "../real-time";
import { connectionsOf } from "../connections";
import {
    extended,
    lineOfTag,
    meets,
    NEW_DRAFT,
    sideFacing,
    tagOfDraft,
    undone
} from "../wire-drawing";
import { playRigging } from "../rigging";
import { playRunning } from "../running";
import { DrawingEditor } from "./drawing-editor";
import type { Span } from "../shape-distance";
import { MeasureWindow } from "./measure-window";

afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
});

const tight = (copy: number): Finding => ({
    check: "hole-size",
    severity: "error",
    parts: [`Arm/Screws#${copy}`, "Plate"],
    message: `Screws <${copy}> is too big for its hole in Plate`,
    fix: `Drill the hole for Screws <${copy}> to 0.196 in`
});

/** A plate in a folder, and an arm holding two screws. */
function show(
    findings: Finding[] | undefined,
    comments?: CommentStore,
    rest?: Partial<
        Pick<
            AssemblyScene,
            | "limits"
            | "poses"
            | "motion"
            | "startingPose"
            | "shownPose"
            | "parts"
            | "trains"
            | "drives"
            | "wiring"
            | "sizes"
        >
    >,
    team?: Pick<Report, "off" | "guides" | "blockCad">,
    isChecked?: boolean
) {
    const mesh = { primitives: [], lines: [], connectors: [] };
    const placed = { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] };
    const scene = {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: [
            {
                name: "0.25 in aluminum plate",
                massGrams: 453.59237,
                mesh,
                bounds: [
                    [0, 0, 0],
                    [0.1, 0.1, 0.00635]
                ]
            },
            { name: "Button Head Screw", partNumber: "WCP-0253", mesh }
        ],
        parts: [
            {
                id: "Plate",
                entry: "Plate",
                category: "plate",
                model: 0,
                placed
            },
            {
                id: "Arm/Screws#1",
                entry: "Arm/Screws",
                category: "cots",
                model: 1,
                placed
            },
            {
                id: "Arm/Screws#2",
                entry: "Arm/Screws",
                category: "cots",
                model: 1,
                placed
            }
        ],
        assemblies: [{ id: "Arm", name: "Arm", file: "arm.assembly.json" }],
        folders: [{ id: "Drivetrain", entries: ["Plate"] }],
        ...rest
    } as unknown as AssemblyScene;
    const onOpen = vi.fn();
    renderWithProviders(
        <AssemblyViewer
            scene={scene}
            report={
                findings && {
                    findings: findings.filter(
                        ({ severity }) => severity !== "consideration"
                    ),
                    guidance: findings.filter(
                        ({ severity }) => severity === "consideration"
                    ),
                    accepted: [],
                    joints: [],
                    parts: 3,
                    massGrams: 453.59237,
                    massUnknown: ["Arm/Screws"],
                    mockups: [],
                    sizeMm: {},
                    ...team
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
            isChecked={isChecked}
        />
    );
    return onOpen;
}

const row = (label: string) =>
    screen.getByTitle(label).closest<HTMLElement>("[data-value]")!;

const expand = (label: string) =>
    fireEvent.click(within(row(label)).getAllByRole("button")[0]);

const isPicked = (label: string) => row(label).dataset.selected === "true";

const choose = async (label: string, item: string) => {
    fireEvent.contextMenu(row(label));
    fireEvent.click(await screen.findByRole("menuitem", { name: item }));
};

const chooseIn = async (label: string, assembly: string, item: string) => {
    await choose(label, assembly);
    const items = await screen.findAllByRole("menuitem", { name: item });
    fireEvent.click(items.at(-1)!);
};

/** Its corner's buttons have only icons: view options, the mouse, then fit. */
const openViewOptions = () =>
    fireEvent.click(screen.getAllByRole("button").at(-3)!);

it("lists a problem its copies share once, with how to fix it, and picks their parts", () => {
    show([tight(1), tight(2)]);
    expect(screen.getByText("At least 1.00 lb")).toBeDefined();
    fireEvent.click(rail("Problems"));

    expect(
        screen.getByText("Drill the hole for Screws to 0.196 in")
    ).toBeDefined();
    fireEvent.click(
        screen.getByText("Screws is too big for its hole in Plate")
    );
    expect(screen.getByText("Plate, Screws")).toBeDefined();
});

it("lists what's a matter of judgment apart, with more about it", () => {
    show([
        {
            check: "bearing-retention",
            severity: "consideration",
            parts: ["Plate"],
            message: "Only a tight fit holds Plate in.",
            guide: "bearings"
        }
    ]);
    fireEvent.click(rail("Problems"));
    expect(screen.getByText("No problems found")).toBeDefined();
    fireEvent.click(rail("Guidance"));
    fireEvent.click(screen.getByText("Only a tight fit holds Plate in."));
    expect(screen.getByText("Holding bearings in")).toBeDefined();
    expect(screen.getByText("0.25 in aluminum plate")).toBeDefined();
});

it("quotes the article a finding is about, and links to the rest of it", () => {
    show([
        {
            check: "thin-jackshaft",
            severity: "consideration",
            parts: ["Plate"],
            message: "Plate could twist.",
            guide: "arm-drives",
            article: "arm-pivot#across"
        }
    ]);
    fireEvent.click(rail("Guidance"));
    fireEvent.click(screen.getByText("Plate could twist."));
    screen.getByText(/How far a shaft twists/);
    expect(
        screen
            .getByText("Driving an arm: When to use hex shaft")
            .closest("a")!
            .getAttribute("href")
    ).toBe("/aster/articles/arm-pivot#across");
});

it("says why a team has a check of its own, and why it turned one of ours off", () => {
    const check = "team/no-small-screws";
    const finding: Finding = {
        check,
        severity: "consideration",
        parts: ["Plate"],
        message: "Plate has small screws.",
        guide: check
    };
    show([finding], undefined, undefined, {
        off: [{ check: "tapped-plate", why: "We use thread locker" }],
        guides: {
            [check]: { title: "No small screws", points: ["They strip"] }
        }
    });
    fireEvent.click(rail("Guidance"));
    fireEvent.click(screen.getByText("Plate has small screws."));
    expect(screen.getByText("They strip")).toBeDefined();
    expect(screen.getByText("Turned off")).toBeDefined();
    expect(screen.getByText("Tapped plate")).toBeDefined();
    expect(screen.getByText("We use thread locker")).toBeDefined();
});

it("says what of a robot has only had its layout checked", () => {
    show([], undefined, undefined, {
        blockCad: { isWhole: true, others: ["Arm"] }
    });
    fireEvent.click(rail("Problems"));
    expect(screen.getAllByText("Block CAD").length).toBeGreaterThan(0);
    expect(
        screen.getAllByText(
            "Only its layout is checked so far, except for Arm."
        ).length
    ).toBeGreaterThan(0);
});

it("lists an assembly's parts under it, and its copies under them", () => {
    show([]);
    expect(screen.queryByTitle("Screws")).toBeNull();
    expand("Arm");
    fireEvent.click(row("Screws"));
    expect(screen.getByText("WCP-0253")).toBeDefined();
    expect(isPicked("Arm")).toBe(true);

    expand("Screws");
    fireEvent.click(row("Screws <2>"));
    expect(isPicked("Screws <1>")).toBe(true);
    expect(isPicked("Screws <2>")).toBe(false);
    expect(isPicked("Screws")).toBe(false);
});

it("lists a folder's parts under it, and picks them together", () => {
    show([]);
    expect(screen.queryByTitle("Plate")).toBeNull();
    fireEvent.click(row("Drivetrain"));
    expand("Drivetrain");
    expect(isPicked("Plate")).toBe(true);
});

const isLit = (label: string) => row(label).dataset.hovered === "true";

it("lights up what's hovered in the instance list, and the closed group it's in", async () => {
    show([tight(1)]);
    fireEvent.click(rail("Problems"));
    const problem = screen
        .getByText("Screws <1> is too big for its hole in Plate")
        .closest("button, a")!;
    fireEvent.pointerEnter(problem);
    expect(isLit("Arm")).toBe(true);
    expect(isLit("Drivetrain")).toBe(true);
    fireEvent.pointerLeave(problem);
    expect(isLit("Arm")).toBe(false);

    fireEvent.click(rail("Instances"));
    expand("Arm");
    expand("Screws");
    fireEvent.contextMenu(row("Screws <1>"));
    fireEvent.pointerEnter(
        await screen.findByRole("menuitem", { name: "Arm" }),
        { pointerType: "mouse" }
    );
    expect(isLit("Arm")).toBe(true);
    expect(isLit("Screws")).toBe(true);
    expect(isLit("Drivetrain")).toBe(false);
});

it("leaves groups closed around what's picked, until it's revealed", async () => {
    show([tight(1)]);
    fireEvent.click(rail("Problems"));
    fireEvent.click(
        screen.getByText("Screws <1> is too big for its hole in Plate")
    );
    fireEvent.click(rail("Instances"));
    expect(screen.queryByTitle("Screws")).toBeNull();
    expect(row("Arm").dataset.pickedInside).toBe("true");

    const card = document.querySelector<HTMLElement>(
        ".mantine-FloatingWindow-root"
    )!;
    fireEvent.click(within(card).getAllByRole("button").at(-2)!);
    fireEvent.click(
        await screen.findByRole("menuitem", {
            name: "Reveal in instance list"
        })
    );
    await screen.findByTitle("Screws <1>");
    expect(isPicked("Screws <1>")).toBe(true);
    expect(isPicked("Plate")).toBe(true);
});

it("adds each part clicked, until a space clears them", () => {
    show([]);
    expand("Drivetrain");
    fireEvent.click(row("Plate"));
    fireEvent.click(row("Arm"));
    expect(screen.getByText("Plate, Screws")).toBeDefined();
    fireEvent.click(row("Arm"));
    expect(isPicked("Plate")).toBe(true);
    expect(isPicked("Arm")).toBe(false);

    fireEvent.keyDown(screen.getByPlaceholderText("Search instances"), {
        key: " "
    });
    expect(isPicked("Plate")).toBe(true);
    fireEvent.keyDown(document.body, { key: " " });
    expect(isPicked("Plate")).toBe(false);
});

it("shows only the parts got one way, wherever they are", () => {
    show([]);
    fireEvent.click(screen.getByPlaceholderText("All categories"));
    fireEvent.click(screen.getByText("COTS (2)"));
    expect(screen.queryByTitle("Drivetrain")).toBeNull();
    expect(isPicked("Screws")).toBe(true);
});

it("hides the assembly around a part from its menu, and shows it again", async () => {
    show([]);
    expand("Arm");
    expand("Screws");
    await chooseIn("Screws <1>", "Arm", "Hide");
    // Its row, its copies', and the assembly of nothing else
    const hidden = ["Arm", "Screws", "Screws <1>", "Screws <2>"];
    for (const label of hidden) {
        expect(within(row(label)).getByText(label).style.opacity).toBe("0.5");
    }
    fireEvent.click(screen.getByText("Show all"));
    expect(within(row("Screws")).getByText("Screws").style.opacity).toBe("1");
});

it("hides and shows a part from its row's eye", () => {
    show([]);
    expand("Drivetrain");
    const eye = () => within(row("Plate")).getAllByRole("button").at(-1)!;
    fireEvent.click(eye());
    expect(within(row("Plate")).getByText("Plate").style.opacity).toBe("0.5");
    expect(isPicked("Plate")).toBe(false);
    fireEvent.click(eye());
    expect(within(row("Plate")).getByText("Plate").style.opacity).toBe("1");
});

it("hides what's picked from its card, and closes it", () => {
    show([]);
    expand("Drivetrain");
    fireEvent.click(row("Plate"));
    const card = () =>
        document.querySelector<HTMLElement>(".mantine-FloatingWindow-root");
    // It has no comments, so its first button hides
    fireEvent.click(within(card()!).getAllByRole("button")[0]);
    expect(within(row("Plate")).getByText("Plate").style.opacity).toBe("0.5");
    expect(card()).toBeNull();

    fireEvent.click(row("Plate"));
    fireEvent.click(within(card()!).getAllByRole("button").at(-1)!);
    expect(card()).toBeNull();
    expect(isPicked("Plate")).toBe(false);
});

it("isolates what's picked from its card, and shows all again", () => {
    show([]);
    expand("Drivetrain");
    expand("Arm");
    fireEvent.click(row("Plate"));
    const card = document.querySelector<HTMLElement>(
        ".mantine-FloatingWindow-root"
    )!;
    const opacityOf = (label: string) =>
        within(row(label)).getByText(label).style.opacity;
    // It has no comments, so its second button isolates
    fireEvent.click(within(card).getAllByRole("button")[1]);
    expect(opacityOf("Plate")).toBe("1");
    expect(opacityOf("Arm")).toBe("0.5");
    // Ghosts are still hidden
    const ghosts = screen.getByLabelText<HTMLInputElement>("Ghosts");
    expect(ghosts.checked).toBe(false);
    fireEvent.click(ghosts);
    expect(ghosts.checked).toBe(true);
    expect(opacityOf("Arm")).toBe("0.5");
    fireEvent.click(screen.getByText("Show all"));
    expect(opacityOf("Arm")).toBe("1");
    expect(screen.queryByLabelText("Ghosts")).toBeNull();
});

/** A round hole's edge or wall, about z. */
const roundAt = (
    middle: Vec3,
    radius: number,
    sides: number,
    depth?: number
) => {
    const ring = Array.from({ length: sides }, (_, i): Vec3 => {
        const angle = (i * 2 * Math.PI) / sides;
        return [
            middle[0] + radius * Math.cos(angle),
            middle[1] + radius * Math.sin(angle),
            middle[2]
        ];
    });
    const up = ([x, y, z]: Vec3): Vec3 => [x, y, z + (depth ?? 0)];
    const points = ring.flatMap((a, i) => {
        const b = ring[(i + 1) % sides];
        return depth === undefined
            ? [...a, ...b]
            : [a, b, up(b), a, up(b), up(a)].flat();
    });
    const kind = depth === undefined ? "circle" : "face";
    return measuredFrom("Plate", new Float64Array(points), {
        tag: { part: "Plate", kind, at: middle, radius },
        depth
    });
};

it("measures between holes as they're made, not as they're drawn", () => {
    const wall = roundAt([0, 0, 0], 0.01, 12, 0.006);
    const rim = roundAt([0.06, 0.08, 0.05], 0.02, 32);
    const { centers, least, most } = distancesBetween(wall, rim);
    // Across, as they go the same way
    expect(lengthsOf(centers!).straight).toBeCloseTo(0.1, 6);
    expect(lengthsOf(centers!).z).toBeCloseTo(0, 9);
    expect(lengthsOf(least).straight).toBeCloseTo(
        Math.hypot(0.1 - 0.03, 0.05 - 0.006),
        6
    );
    expect(lengthsOf(most).straight).toBeCloseTo(Math.hypot(0.13, 0.05), 6);
    const { diameter, depth, area } = sizesOf(wall);
    expect(diameter).toBeCloseTo(0.02, 6);
    expect(depth).toBe(0.006);
    expect(area).toBeCloseTo(2 * Math.PI * 0.01 * 0.006, 7);
});

it("finds the nearest and furthest of a detailed part as checking every triangle does", () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cloud = (x: number): Measured => {
        const points = Array.from({ length: 150 }, () => {
            const at = [x + random(), random(), random()];
            return [0, 1, 2].flatMap(() =>
                at.map((each) => each + random() * 0.1)
            );
        });
        return measuredFrom("Part", new Float64Array(points.flat()));
    };
    const [a, b] = [cloud(0), cloud(1.6)];
    const { least, most } = distancesBetween(a, b);
    const each = ({ shape: { points } }: Measured) =>
        Array.from(
            { length: points.length / 9 },
            (_, i): Measured => ({
                part: "Part",
                shape: { points: points.slice(i * 9, i * 9 + 9), corners: 3 }
            })
        );
    const pairs = each(a).flatMap((one) =>
        each(b).map((other) => distancesBetween(one, other))
    );
    const straight = (span: Span) => lengthsOf(span).straight;
    expect(straight(least)).toBeCloseTo(
        Math.min(...pairs.map(({ least }) => straight(least))),
        7
    );
    expect(straight(most)).toBeCloseTo(
        Math.max(...pairs.map(({ most }) => straight(most))),
        7
    );
    expect(straight(distancesBetween(a, a).least)).toBe(0);
});

it("says how big what's measured is, and how far apart two are along each axis", () => {
    const edge = (at: Vec3, to: Vec3) =>
        measuredFrom("Tube", new Float64Array([...at, ...to]), {
            tag: { part: "Tube", kind: "edge", at }
        });
    const things = [
        edge([0, 0, 0], [0, 0, 0.0254]),
        edge([0.0762, 0.1016, 0], [0.0762, 0.1016, 0.0254])
    ];
    const onSpan = vi.fn();
    const windowOf = (count: number) => (
        <MeasureWindow
            things={things.slice(0, count)}
            units="in"
            onSpan={onSpan}
            onClose={() => undefined}
        />
    );
    const { rerender } = renderWithProviders(windowOf(1));
    expect(screen.getByText("Length 1.000 in")).toBeTruthy();
    expect(
        screen.getByText("X 0.000 in · Y 0.000 in · Z 1.000 in")
    ).toBeTruthy();
    rerender(windowOf(2));
    const cells = (label: string) =>
        within(screen.getByText(label).closest("tr")!)
            .getAllByRole("cell")
            .map(({ textContent }) => textContent);
    expect(cells("Minimum").slice(1)).toEqual([
        "5.000 in",
        "3.000",
        "4.000",
        "0.000"
    ]);
    expect(cells("Maximum")[1]).toBe("5.099 in");
    fireEvent.click(screen.getByText("Maximum"));
    const [span] = onSpan.mock.lastCall as [Span];
    expect(lengthsOf(span).z).toBeCloseTo(0.0254);
});

it("hides everything in a folder from its menu", async () => {
    show([]);
    await choose("Drivetrain", "Hide");
    expand("Drivetrain");
    expect(within(row("Plate")).getByText("Plate").style.opacity).toBe("0.5");
});

it("isolates a part, or the whole assembly around it", async () => {
    show([]);
    expand("Drivetrain");
    expand("Arm");
    expand("Screws");
    const isHidden = (label: string) =>
        within(row(label)).getByText(label).style.opacity === "0.5";
    await chooseIn("Screws <1>", "Arm", "Isolate");
    expect(isHidden("Plate")).toBe(true);
    expect(isHidden("Screws <2>")).toBe(false);
    await choose("Screws <1>", "Isolate");
    expect(isHidden("Screws <2>")).toBe(true);
    fireEvent.click(screen.getByText("Show all"));
    fireEvent.doubleClick(row("Arm"));
    expect(isHidden("Plate")).toBe(true);
    expect(isHidden("Arm")).toBe(false);
});

it("leaves out of its menu what there's nothing to do with", async () => {
    show([]);
    expand("Drivetrain");
    fireEvent.contextMenu(row("Plate"));
    await screen.findByRole("menuitem", { name: "Collapse all" });
    expect(screen.queryByRole("menuitem", { name: "Expand" })).toBeNull();
});

it("opens on the starting configuration or the pose chosen for it, and says which pose it is", () => {
    show([], undefined, {
        poses: ["start", "Stowed", "Up"],
        startingPose: "Stowed"
    });
    const picker = screen.getByDisplayValue("Stowed (start)");
    fireEvent.click(picker);
    expect(screen.getByText("As drawn")).toBeDefined();
    cleanup();

    show([], undefined, { poses: ["start", "Up"] });
    expect(screen.getByDisplayValue("Start")).toBeDefined();
    cleanup();

    show([], undefined, {
        poses: ["start", "Stowed", "Deployed"],
        startingPose: "Stowed",
        shownPose: "Deployed"
    });
    expect(screen.getAllByDisplayValue("Deployed")).not.toEqual([]);
});

it("offers the extension limits only where the assembly has them", async () => {
    show([]);
    openViewOptions();
    expect(await screen.findByLabelText("Origin")).toBeDefined();
    expect(screen.queryByLabelText("Extension limits")).toBeNull();
    cleanup();

    const frame: [number, number][] = [
        [0, 0],
        [1, 0],
        [1, 1]
    ];
    show([], undefined, { limits: { frame, reach: 0.3 } });
    openViewOptions();
    fireEvent.click(await screen.findByLabelText("Extension limits"));
    expect(JSON.parse(localStorage.getItem("assembly-viewer-guides")!)).toEqual(
        {
            hasOrigin: true,
            hasLimits: true,
            hasComments: true
        }
    );
});

it("opens a comment from its mark on a part, until marks are turned off", async () => {
    // As it was saved before comments could be turned off
    localStorage.setItem(
        "assembly-viewer-guides",
        JSON.stringify({ hasOrigin: false, hasLimits: false })
    );
    const comment = {
        id: "one",
        file: "robot.assembly.json",
        status: "open",
        type: "change",
        parts: ["Plate"],
        hasPicture: false,
        messages: [{ by: "team", at: "2026-01-01T00:00:00Z", text: "Thicker" }]
    } as PlacedComment;
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    const scroll = vi
        .spyOn(Element.prototype, "scrollIntoView")
        .mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    expect(scroll).toHaveBeenCalled();
    screen.getByPlaceholderText("Reply");
    // The part it's about is picked, and its card's last button closes it
    fireEvent.click(screen.getAllByRole("button").at(-1)!);
    openViewOptions();
    fireEvent.click(await screen.findByRole("switch", { name: "Comments" }));
    expect(screen.queryByRole("button", { name: "1" })).toBeNull();
});

it("expands and collapses one row or all of them from the menu", async () => {
    show([]);
    await choose("Arm", "Expand");
    screen.getByTitle("Screws");
    expect(screen.queryByTitle("Plate")).toBeNull();
    await choose("Arm", "Collapse");
    expect(screen.queryByTitle("Screws")).toBeNull();
    await choose("Arm", "Expand all");
    screen.getByTitle("Plate");
    screen.getByTitle("Screws <1>");
    await choose("Plate", "Collapse all");
    expect(screen.queryByTitle("Plate")).toBeNull();
    expect(screen.queryByTitle("Screws")).toBeNull();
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

/** Picks what a new comment is after. */
const pickType = async (name: string) => {
    fireEvent.click(screen.getByRole("combobox", { name: "Type" }));
    fireEvent.click(
        await screen.findByRole("option", { name: new RegExp(`^${name}`) })
    );
};

it("comments on what's picked, with no screenshot", async () => {
    const add = vi.fn(() => Promise.resolve());
    show([], {
        comments: [],
        add,
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    expand("Arm");
    await choose("Screws", "Comment");
    screen.getByPlaceholderText("What do you want to change or ask?");
    await pickType("Question");
    fireEvent.change(
        screen.getByPlaceholderText("What do you want to understand?"),
        { target: { value: "Use longer ones" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Comment" }));
    await waitFor(() =>
        expect(add).toHaveBeenCalledWith(
            expect.objectContaining({
                text: "Use longer ones",
                type: "question",
                parts: ["Arm/Screws"],
                picture: undefined,
                drawnOn: undefined,
                pose: "start"
            })
        )
    );
    expect(await screen.findByText("No comments yet")).toBeDefined();
});

it("sends a comment on Enter, and closes it on Escape or a Backspace with nothing written", async () => {
    const add = vi.fn(() => Promise.resolve());
    show([], {
        comments: [],
        add,
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    expand("Arm");
    const prompt = "What do you want to change or ask?";
    for (const key of ["Escape", "Backspace"]) {
        await choose("Screws", "Comment");
        const input = screen.getByPlaceholderText(prompt);
        fireEvent.keyDown(input, { key: "Enter" });
        fireEvent.keyDown(input, { key: "Backspace", repeat: true });
        expect(screen.getByText("New comment")).toBeDefined();
        fireEvent.keyDown(input, { key });
        expect(screen.queryByText("New comment")).toBeNull();
    }
    await choose("Screws", "Comment");
    const input = screen.getByPlaceholderText(prompt);
    fireEvent.change(input, { target: { value: "Use longer ones" } });
    fireEvent.keyDown(input, { key: "Backspace" });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(add).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(add).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByText("New comment")).toBeNull());
});

it("keeps a comment that isn't sent, and starts a new line on a phone's Enter", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
        (query) =>
            ({
                matches: query === "(pointer: coarse)",
                media: query,
                addEventListener: () => undefined,
                removeEventListener: () => undefined
            }) as unknown as MediaQueryList
    );
    const add = vi.fn(() => Promise.resolve());
    const store = {
        comments: [],
        add,
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    };
    const prompt = "What do you want to change or ask?";
    show([], store);
    expand("Arm");
    await choose("Screws", "Comment");
    const input = screen.getByPlaceholderText(prompt);
    // It would bring up the keyboard, over the parts to tag
    expect(document.activeElement).not.toBe(input);
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(screen.getByText("New comment")).toBeDefined();
    fireEvent.change(input, { target: { value: "Use longer ones" } });
    // Not prevented, so that the browser types it
    expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(true);
    expect(add).not.toHaveBeenCalled();
    cleanup();

    // As open as it was, once the page is loaded again
    show([], store);
    expect(screen.getByPlaceholderText(prompt)).toHaveProperty(
        "value",
        "Use longer ones"
    );
    fireEvent.click(screen.getByRole("button", { name: "Comment" }));
    await waitFor(() =>
        expect(add).toHaveBeenCalledWith(
            expect.objectContaining({
                text: "Use longer ones",
                parts: ["Arm/Screws"]
            })
        )
    );
    await waitFor(() => expect(screen.queryByText("New comment")).toBeNull());
    cleanup();

    show([], store);
    expect(screen.queryByText("New comment")).toBeNull();
});

it("says that comments failed to load, rather than that there are none", () => {
    const retry = vi.fn();
    show([], {
        comments: [],
        unread: { isFailed: true, retry },
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    fireEvent.click(rail("Comments"));
    expect(screen.queryByText("No comments yet")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledOnce();
});

/** 100 by 100 pixels: a part on its left half, and another on its right. */
const screenshot: Screenshot = {
    picture: document.createElement("canvas"),
    width: 100,
    height: 100,
    view: { direction: [0, -1, 0], target: [0, 0, 0], height: 1 },
    pose: "start",
    partAt: (x) => (x < 50 ? "Left" : "Right")
};

it("draws on a screenshot, and takes it back", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    const onDone = vi.fn();
    renderWithProviders(
        <DrawingEditor
            screenshot={screenshot}
            shapes={[]}
            mouse={DEFAULT_MOUSE_CONTROLS}
            onDone={onDone}
            onCancel={vi.fn()}
        />
    );
    fireEvent.click(await screen.findByText("Text"));
    const canvas = document.querySelector("canvas")!;
    canvas.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200);
    const write = (text: string) => {
        fireEvent.pointerDown(canvas, { button: 0, clientX: 20, clientY: 40 });
        const input = screen.getByPlaceholderText("Text");
        fireEvent.change(input, { target: { value: text } });
        fireEvent.keyDown(input, { key: "Enter" });
    };
    write("Longer");
    write("Wrong");
    fireEvent.click(screen.getByText("Undo"));
    fireEvent.click(screen.getByText("Done"));
    expect(onDone).toHaveBeenCalledWith([
        expect.objectContaining({ kind: "text", text: "Longer", at: [10, 20] })
    ]);
});

it("draws a line where it's seen while zoomed in", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    const onDone = vi.fn();
    renderWithProviders(
        <DrawingEditor
            screenshot={screenshot}
            shapes={[]}
            mouse={DEFAULT_MOUSE_CONTROLS}
            onDone={onDone}
            onCancel={vi.fn()}
        />
    );
    fireEvent.click(await screen.findByText("Line"));
    const canvas = document.querySelector("canvas")!;
    const frame = canvas.parentElement!.parentElement!.parentElement!;
    frame.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    expect(screen.queryByText("Zoom to fit")).toBeNull();
    // Onshape's wheel zooms in rolled away
    fireEvent.wheel(frame, { deltaY: -500, clientX: 0, clientY: 0 });
    expect(screen.getByText("Zoom to fit")).toBeDefined();

    canvas.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
    fireEvent.pointerDown(canvas, { button: 1, clientX: 40, clientY: 40 });
    fireEvent.pointerMove(canvas, { clientX: 20, clientY: 40 });
    fireEvent.pointerUp(canvas, { button: 1 });
    fireEvent.pointerDown(canvas, { button: 0, clientX: 40, clientY: 80 });
    fireEvent.pointerMove(canvas, { clientX: 200, clientY: 80 });
    fireEvent.pointerUp(canvas, { button: 0 });
    fireEvent.click(screen.getByText("Done"));
    expect(onDone).toHaveBeenCalledWith([
        expect.objectContaining({ kind: "line", from: [10, 20], to: [50, 20] })
    ]);
});

it("zooms a picture in toward the pointer, and never past its edges", () => {
    const frame: [number, number] = [100, 100];
    const near = zoomAt(NOT_ZOOMED, 2, [50, 50], frame);
    expect(near).toEqual({ scale: 2, x: -50, y: -50 });
    expect(panBy(near, [500, -500], frame)).toEqual({
        scale: 2,
        x: 0,
        y: -100
    });
    expect(zoomAt(near, 0.1, [0, 0], frame)).toEqual(NOT_ZOOMED);
});

it("finds the parts a drawing is about", () => {
    const color = "red";
    const under = (shape: Shape) => partsUnder([shape], screenshot);
    expect(
        under({ kind: "arrow", color, from: [10, 10], to: [90, 10] })
    ).toEqual(["Right"]);
    expect(under({ kind: "box", color, from: [48, 100], to: [0, 0] })).toEqual([
        "Left"
    ]);
    expect(
        under({ kind: "line", color, from: [10, 10], to: [90, 10] })
    ).toEqual(["Left", "Right"]);
    // Mostly within neither, so the most seen
    expect(
        under({ kind: "circle", color, from: [40, 40], to: [80, 80] })
    ).toEqual(["Right"]);
    expect(under({ kind: "text", color, at: [10, 10], text: "Here" })).toEqual(
        []
    );
});

it("tags an edge, a hole or a face, and finds each again once the part changes", () => {
    /** A square plate with a hole drawn on its top, which is two triangles. */
    const plate = (thick: number, hole: number): Drawn => {
        const z = thick;
        const corners: Vec3[] = [
            [0, 0, z],
            [0.1, 0, z],
            [0.1, 0.1, z],
            [0, 0.1, z]
        ];
        const [a, b, c, d] = corners;
        const around = Array.from({ length: 24 }, (_, i): Vec3 => {
            const angle = (i * Math.PI) / 12;
            return [
                0.05 + hole * Math.cos(angle),
                0.05 + hole * Math.sin(angle),
                z
            ];
        });
        const loop = (points: Vec3[]) =>
            points.flatMap((each, i) => [
                ...each,
                ...points[(i + 1) % points.length]
            ]);
        const side = [a, [0, 0, 0], b, b, [0, 0, 0], [0.1, 0, 0]];
        return {
            triangles: new Float32Array([a, b, c, a, c, d, ...side].flat(2)),
            edges: [...loop(corners), ...loop(around)]
        };
    };
    const before = plate(0.003, 0.005);
    const after = plate(0.006, 0.006);
    const tagged = (at: Vec3) => geometryAt(at, before, 0.001)!;

    const hole = tagged([0.0551, 0.05, 0.003]).tag;
    expect(hole.kind).toBe("circle");
    expect(hole.radius).toBeCloseTo(0.005, 4);
    expect(findTagged(hole, after)?.tag.radius).toBeCloseTo(0.006, 4);

    const edge = tagged([0.03, 0.0004, 0.003]);
    expect(edge.tag.kind).toBe("edge");
    expect(edge.lines).toHaveLength(6);
    expect(findTagged(edge.tag, after)?.tag.at[2]).toBeCloseTo(0.006, 5);

    const hexagon = Array.from({ length: 6 }, (_, i): Vec3 => {
        const angle = (i * Math.PI) / 3;
        return [0.006 * Math.cos(angle), 0.006 * Math.sin(angle), 0];
    });
    const nut = {
        triangles: new Float32Array(),
        edges: hexagon.flatMap((each, i) => [...each, ...hexagon[(i + 1) % 6]])
    };
    const side = geometryAt([0.0055, 0.001, 0], nut, 0.001);
    expect(side?.tag.kind).toBe("edge");
    expect(side?.lines).toHaveLength(6);

    const face = tagged([0.02, 0.03, 0.003]);
    expect(face.tag).toMatchObject({ kind: "face", normal: [0, 0, 1] });
    const known = geometryAt([0.02, 0.03, 0.003], before, 0.001, 0);
    expect(known?.triangles).toHaveLength(18);
    // All of the top, and none of the side past its edge
    expect(face.triangles).toHaveLength(18);
    expect(findTagged(face.tag, after)?.triangles).toHaveLength(18);
    // A detailed part's face takes too long to work out at every click
    expect(tagged([0.05, 0.02, 0.003]).triangles).toBe(face.triangles);
    expect(findTagged(hole, { triangles: after.triangles, edges: [] })).toBe(
        undefined
    );
});

it("finds the whole wall of a hole or pocket, from its middle or any of its sides", () => {
    /** A plate that's 0.01 thick and 0.1 across, with an opening through it. */
    const plate = (opening: [number, number][]): Drawn => {
        const angled = (scaled: number) =>
            opening.map(([x, y]) => {
                const far = Math.max(Math.abs(x), Math.abs(y));
                return scaled
                    ? [(x / far) * scaled, (y / far) * scaled]
                    : [x, y];
            });
        const [inner, outer] = [angled(0), angled(0.05)];
        const triangles = inner.flatMap((_, i) => {
            const next = (i + 1) % inner.length;
            const [a, b, c, d] = [
                inner[i],
                inner[next],
                outer[next],
                outer[i]
            ].map(([x, y]) => [
                [x, y, 0],
                [x, y, 0.01]
            ]);
            return [
                ...[a[1], c[1], b[1], a[1], d[1], c[1]],
                ...[a[0], b[0], c[0], a[0], c[0], d[0]],
                ...[a[0], a[1], b[1], a[0], b[1], b[0]],
                ...[d[0], c[1], d[1], d[0], c[0], c[1]]
            ].flat();
        });
        const rims = [0, 0.01].flatMap((z) =>
            inner.flatMap((each, i) => [
                ...[...each, z],
                ...[...inner[(i + 1) % inner.length], z]
            ])
        );
        // A side of the wall ends at each drawn edge down it
        const down = inner
            .slice(0, 2)
            .flatMap(([x, y]) => [x, y, 0, x, y, 0.01]);
        return {
            triangles: new Float32Array(triangles),
            edges: [...rims, ...down]
        };
    };
    const through: Vec3 = [0, 0, -1];
    const square = plate([
        [0.02, 0.02],
        [-0.02, 0.02],
        [-0.02, -0.02],
        [0.02, -0.02]
    ]);
    const wall = holeAround([0.005, 0.001, 1], through, square)!.found;
    expect(wall.tag.kind).toBe("face");
    expect(wall.triangles).toHaveLength(4 * 2 * 9);
    expect(wall.lines).toHaveLength(4 * 2 * 6);
    const side = geometryAt([0.02, 0, 0.005], square, 0.003)!;
    expect(isSameGeometry(side, wall)).toBe(true);
    const across = findTagged(side.tag, square)!;
    expect(isSameGeometry(across, wall)).toBe(true);
    const top = geometryAt([0.04, 0.001, 0.01], square, 0.001)!;
    expect(isSameGeometry(top, wall)).toBe(false);
    expect(holeAround([0.06, 0, 1], through, square)).toBeUndefined();

    const round = plate(
        Array.from({ length: 16 }, (_, i) => {
            const angle = (i * Math.PI) / 8;
            return [0.02 * Math.cos(angle), 0.02 * Math.sin(angle)];
        })
    );
    const rim = holeAround([0.005, 0.001, 1], through, round)!.found;
    expect(rim.tag.kind).toBe("circle");
    expect(rim.tag.radius).toBeCloseTo(0.02, 5);
    // The end that's nearer to whoever's looking
    expect(rim.tag.at[2]).toBeCloseTo(0.01, 5);
    const again = geometryAt([0, 0.02, 0.01], round, 0.001)!;
    expect(isSameGeometry(again, rim)).toBe(true);
    const bore = geometryAt([0, 0.0199, 0.005], round, 0.001)!;
    expect(bore.triangles).toHaveLength(16 * 2 * 9);
});

it("draws the extension limits as far out from a corner as from a side", () => {
    const outline = outlineAround(
        [
            [0, 0],
            [2, 0],
            [2, 2],
            [0, 2]
        ],
        1
    );
    const far = outline.map(([x, y]) =>
        Math.hypot(
            x - Math.min(2, Math.max(0, x)),
            y - Math.min(2, Math.max(0, y))
        )
    );
    for (const each of far) expect(each).toBeCloseTo(1);
    expect(Math.max(...outline.map(([x]) => x))).toBeCloseTo(3);
});

it("says which assembly a part is in, and picks it all", () => {
    show([]);
    expand("Arm");
    expand("Screws");
    fireEvent.click(row("Screws <1>"));
    expect(isPicked("Screws <2>")).toBe(false);
    const path = document.querySelector<HTMLElement>(
        ".mantine-Breadcrumbs-root"
    )!;
    fireEvent.click(within(path).getByText("Arm"));
    expect(isPicked("Screws <2>")).toBe(true);
});

it("shows a comment's parts and replies, and resolves it", async () => {
    const at = "2026-12-01T12:00:00.000Z";
    const comment: PlacedComment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        type: "question",
        parts: ["Arm/Screws"],
        hasPicture: false,
        messages: [
            { by: "team", at, text: "Too short", name: "Ada" },
            {
                by: "ai",
                at: "2026-12-01T12:01:00.000Z",
                text: "Which ones?",
                name: "Ada"
            },
            { by: "ai", at: "2026-12-01T12:02:00.000Z", text: "These?" }
        ]
    };
    const reply = vi.fn(() => Promise.resolve());
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply,
        pictureUrl: () => "",
        canPropose: true
    });
    fireEvent.click(rail("Comments"));
    fireEvent.click(screen.getByText("Too short"));
    expect(screen.getByText("Which ones?")).toBeDefined();
    expect(screen.getByText("Ada")).toBeDefined();
    expect(screen.getByText("Ada's AI")).toBeDefined();
    expect(screen.getByText("AI")).toBeDefined();
    expect(screen.getByText("WCP-0253")).toBeDefined();

    const input = screen.getByPlaceholderText("Reply");
    fireEvent.change(input, { target: { value: "All of them" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() =>
        expect(reply).toHaveBeenCalledWith(comment, { text: "All of them" })
    );
    await waitFor(() => expect(input).toHaveProperty("value", ""));

    fireEvent.click(screen.getByText("Resolve"));
    await waitFor(() =>
        expect(reply).toHaveBeenCalledWith(comment, {
            status: "resolved",
            text: undefined
        })
    );
});

it("says when no agent is there to hear a comment", () => {
    const comment = (id: string, type: PlacedComment["type"]) => ({
        id,
        file: "robot.assembly.json",
        status: "open" as const,
        type,
        parts: [],
        hasPicture: false,
        messages: [
            {
                by: "team" as const,
                at: "2026-12-01T12:00:00.000Z",
                text: `A ${type}`
            }
        ]
    });
    const onOpen = vi.fn();
    show([], {
        comments: [comment("asked", "auto"), comment("noted", "note")],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true,
        notHeard: { label: "AI not listening", onOpen }
    });
    fireEvent.click(rail("Comments"));
    fireEvent.click(screen.getByText("A auto"));
    fireEvent.click(screen.getByText("AI not listening"));
    expect(onOpen).toHaveBeenCalled();
    fireEvent.click(screen.getByText("A note"));
    expect(screen.queryByText("AI not listening")).toBeNull();
});

it("shows that an AI is on a comment, opened or not", () => {
    const comment: PlacedComment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        type: "change",
        parts: [],
        hasPicture: false,
        isWorking: true,
        messages: [
            { by: "team", at: "2026-12-01T12:00:00.000Z", text: "Too thin" }
        ]
    };
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    fireEvent.click(rail("Comments"));
    const spinners = () => document.querySelectorAll(".mantine-Loader-root");
    expect(spinners()).toHaveLength(1);
    fireEvent.click(screen.getByText("Too thin"));
    screen.getByText("AI is working on this");
    expect(spinners()).toHaveLength(1);
});

it("marks what's gone from a comment, and highlights the rest again once let go of", async () => {
    const comment: PlacedComment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        type: "change",
        parts: ["Old Bracket", "Plate"],
        hasPicture: false,
        messages: [
            { by: "team", at: "2026-12-01T12:00:00.000Z", text: "Too thin" }
        ]
    };
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    fireEvent.click(rail("Comments"));
    fireEvent.click(screen.getByText("Too thin"));
    const isPicked = () =>
        screen.queryByText("0.25 in aluminum plate") !== null;
    expect(isPicked()).toBe(true);
    screen.getByRole("button", { name: "Plate" });
    expect(screen.queryByRole("button", { name: "Old Bracket" })).toBeNull();
    fireEvent.mouseEnter(screen.getByText("Old Bracket"));
    await screen.findByText("No longer in the assembly");

    fireEvent.keyDown(window, { key: " " });
    expect(isPicked()).toBe(false);
    fireEvent.click(screen.getByText("Too thin"));
    expect(isPicked()).toBe(true);
    fireEvent.click(screen.getByText("Too thin"));
    expect(isPicked()).toBe(false);
});

it("isolates what a comment is about, or resolves it, from its menu", async () => {
    const comment: PlacedComment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        type: "question",
        parts: ["Arm/Screws"],
        hasPicture: false,
        messages: [
            { by: "team", at: "2026-12-01T12:00:00.000Z", text: "Too short" }
        ]
    };
    const reply = vi.fn(() => Promise.resolve());
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply,
        pictureUrl: () => "",
        canPropose: true
    });
    expand("Drivetrain");
    fireEvent.click(rail("Comments"));
    const pick = async (name: string) => {
        fireEvent.contextMenu(screen.getByText("Too short"));
        fireEvent.click(await screen.findByRole("menuitem", { name }));
    };
    await pick("Isolate");
    expect(within(row("Plate")).getByText("Plate").style.opacity).toBe("0.5");
    await pick("Resolve");
    await waitFor(() =>
        expect(reply).toHaveBeenCalledWith(comment, { status: "resolved" })
    );
});

it("opens the list again with a click once it's closed", () => {
    localStorage.setItem("assembly-viewer-list-width", JSON.stringify(0));
    show([]);
    const handle = document.querySelector(".mantine-Splitter-handle")!;
    fireEvent.click(handle);
    expect(
        JSON.parse(localStorage.getItem("assembly-viewer-list-width")!)
    ).toBe("24rem");
});

it("starts a reply with the option picked, for a person to say why", async () => {
    const at = "2026-12-01T12:00:00.000Z";
    const reply = vi.fn(() => Promise.resolve());
    const ask = { by: "team" as const, at, text: "Lighter?" };
    const answer = {
        by: "ai" as const,
        at: "2026-12-01T12:01:00.000Z",
        text: "Two ways",
        parts: ["Arm/Screws"],
        options: ["Pocket the plate", "Use thinner plate"]
    };
    const comment: PlacedComment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        type: "idea",
        parts: ["Plate"],
        hasPicture: false,
        messages: [ask, answer]
    };
    show([], {
        comments: [comment],
        add: vi.fn(),
        reply,
        pictureUrl: () => "",
        canPropose: true
    });
    fireEvent.click(rail("Comments"));
    screen.getByText("Options");
    fireEvent.click(screen.getByText("Lighter?"));
    fireEvent.click(screen.getByRole("button", { name: "Screws" }));
    screen.getByText("WCP-0253");

    fireEvent.click(screen.getAllByRole("button", { name: "Choose" })[1]);
    const box = screen.getByPlaceholderText<HTMLTextAreaElement>("Reply");
    expect(box.value).toBe("Option 2, because ");
    expect(reply).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: "Option 2, because it's easy" } });
    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    await waitFor(() =>
        expect(reply).toHaveBeenCalledWith(comment, {
            text: "Option 2, because it's easy"
        })
    );
});

it("shows where a comment's parts were dragged, until a pose is picked", () => {
    const comment = {
        id: "abcdefgh",
        file: "robot.assembly.json",
        status: "open",
        type: "change",
        parts: ["Plate"],
        hasPicture: false,
        pose: "start",
        moved: { Arm: 40 },
        messages: [{ by: "team", at: "2026-12-01T12:00:00.000Z", text: "Hits" }]
    } satisfies PlacedComment;
    show(
        [],
        {
            comments: [comment],
            add: vi.fn(),
            reply: vi.fn(),
            pictureUrl: () => "",
            canPropose: true
        },
        {
            poses: ["start", "Up"],
            motion: {
                movers: [{ id: "Arm", type: "turn", units: "in" }],
                joints: [{ mover: 0, origin: [0, 0, 0], axis: [0, 0, 1] }],
                linkages: [],
                poses: { start: {}, Up: { Arm: 90 } }
            }
        }
    );
    const isShown = (pose: string) => screen.queryByDisplayValue(pose) !== null;
    expect(isShown("Start")).toBe(true);
    fireEvent.click(rail("Comments"));
    fireEvent.click(screen.getByText("Hits"));
    expect(isShown("Start")).toBe(false);
    fireEvent.click(screen.getByPlaceholderText("Moved"));
    fireEvent.click(screen.getByText("Start"));
    expect(isShown("Start")).toBe(true);
});

it("keeps an elevator's arrows clear of the ring that turns the arm on it", () => {
    const home = { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] } as const;
    const up = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } as const;
    const origin = [0, 0, 0] as const;
    // jsdom has no canvas to read the color with
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
        fillRect: () => undefined,
        getImageData: () => ({ data: [0, 0, 0, 255] })
    } as never);
    const handles = new Handles("orange");
    handles.show([
        {
            driver: { mover: 0, joint: 0 },
            type: "turn",
            home: { ...home, origin }
        },
        {
            driver: { mover: 1, joint: 0 },
            type: "slide",
            home: { ...up, origin }
        }
    ] as unknown as Handle[]);
    const still = {
        x: [1, 0, 0],
        y: [0, 1, 0],
        z: [0, 0, 1],
        origin
    } as unknown as Frame;
    // A millimeter to each pixel, seen along the arm's axis
    handles.place([still], 1e-3, new Vector3(1, 0, 0));
    const found = (y: number, z: number) =>
        handles.near([y, z], (at) => [at.y * 1000, at.z * 1000], 6)?.handle
            .type;
    expect(found(46, 0)).toBe("turn");
    expect(found(0, 46)).toBe("turn");
    expect(found(0, 90)).toBe("slide");
    expect(found(0, -90)).toBe("slide");
    expect(found(0, 20)).toBeUndefined();
    // Looked straight along, an arrow has no length to take hold of
    handles.place([still], 1e-3, new Vector3(0, 0, 1));
    expect(found(0, 90)).toBeUndefined();
    handles.dispose();
});

it("drags a part as near the pointer as it goes", () => {
    const slide = (to: [number, number]) =>
        pulled({
            amount: 0,
            range: [0, 50],
            seenAt: (amount) => [amount, 2 * amount],
            to,
            nudge: 0.01,
            most: 100,
            least: 0.1
        });
    expect(slide([20, 40])).toBeCloseTo(20, 1);
    expect(slide([22, 39])).toBeCloseTo(20, 1);
    expect(slide([200, 400])).toBe(50);
    expect(slide([-10, -10])).toBe(0);

    // Nothing goes past where its stages stop
    const atTop = pulled({
        amount: 50,
        range: [0, 50],
        seenAt: (amount) => [0, Math.min(amount, 50)],
        to: [0, 30],
        nudge: 0.01,
        most: 100,
        least: 0.1
    });
    expect(atTop).toBeCloseTo(30, 1);

    const turn = (to: [number, number], from = 0, tilt = 1) =>
        pulled({
            amount: from,
            seenAt: (amount) => {
                const angle = (amount * Math.PI) / 180;
                return [100 * Math.cos(angle) * tilt, 100 * Math.sin(angle)];
            },
            to,
            nudge: 0.01,
            most: 15,
            least: 0
        });
    expect(turn([-50, 50])).toBeCloseTo(135, 0);
    // From its side, where its end is as far across as it gets
    expect(Math.sin((turn([0, 20], 90, 0) * Math.PI) / 180)).toBeCloseTo(
        0.2,
        1
    );
});

it("shows an assembly before it's checked", () => {
    show(undefined);
    expect(row("Arm")).toBeDefined();
    expect(screen.getByText("At least 1.00 lb")).toBeDefined();
    fireEvent.click(rail("Problems"));
    expect(screen.queryByText("No problems found")).toBeNull();
});

/** A phone held upright, until it's turned. */
function holdPhone() {
    const queries = new EventTarget();
    let isUpright = true;
    vi.spyOn(window, "matchMedia").mockImplementation((query) => {
        const isEither = query.includes("max-height");
        const matches = () =>
            isEither || (isUpright && query.includes("max-width"));
        return {
            matches: matches(),
            addEventListener: (_: string, listener: (event: object) => void) =>
                queries.addEventListener("turn", () =>
                    listener({ matches: matches() })
                ),
            removeEventListener: () => undefined
        } as unknown as MediaQueryList;
    });
    return () =>
        act(() => {
            isUpright = false;
            queries.dispatchEvent(new Event("turn"));
        });
}

it.each(["blocks", "full"])("asks for a proposal in %s", async (detail) => {
    const add = vi.fn(() => Promise.resolve());
    show([], {
        comments: [],
        add,
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: true
    });
    await choose("Drivetrain", "Comment");
    await pickType("Experiment");
    if (detail === "full") fireEvent.click(screen.getByText("Detailed"));
    fireEvent.change(screen.getByPlaceholderText("What do you want to try?"), {
        target: { value: "A climber" }
    });
    fireEvent.click(screen.getByRole("button", { name: "Comment" }));
    await waitFor(() =>
        expect(add).toHaveBeenCalledWith(
            expect.objectContaining({ type: "proposal", detail })
        )
    );
});

it("asks for no proposal where none can be made", async () => {
    show([], {
        comments: [],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl: () => "",
        canPropose: false
    });
    await choose("Drivetrain", "Comment");
    await pickType("Question");
    expect(screen.queryByText("Experiment")).toBeNull();
});

it("closes a part's card on a phone when it's swiped down", () => {
    holdPhone();
    show([]);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);
    const card = () => screen.queryByText("0.25 in aluminum plate");
    let time = 0;
    /** Drags the card to each height, a while apart. */
    const swipe = (...heights: number[]) => {
        const send = (type: string, target: Node, clientY: number) => {
            const event = new PointerEvent(type, {
                bubbles: true,
                pointerId: 1,
                pointerType: "touch",
                clientY
            });
            time += 200;
            Object.defineProperty(event, "timeStamp", { value: time });
            fireEvent(target, event);
        };
        send("pointerdown", card()!, 0);
        heights.forEach((height) => send("pointermove", document, height));
        send("pointerup", document, heights.at(-1)!);
    };
    fireEvent.click(row("Drivetrain"));
    swipe(20, 40);
    expect(card()).not.toBeNull();
    swipe(-60);
    expect(card()).not.toBeNull();
    swipe(30, 60);
    expect(card()).toBeNull();
});

it("shows one card at a time on a phone, in the drawing", async () => {
    holdPhone();
    const pictureUrl = () => "";
    show([], {
        comments: [],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl,
        canPropose: true
    });
    fireEvent.click(row("Drivetrain"));
    expect(screen.getByText("0.25 in aluminum plate")).toBeDefined();
    expect(document.querySelector(".mantine-FloatingWindow-root")).toBeNull();

    await choose("Drivetrain", "Comment");
    expect(screen.getByText("New comment")).toBeDefined();
    expect(screen.queryByText("0.25 in aluminum plate")).toBeNull();
});

it("keeps a half-written comment and the drawing when a phone is turned", async () => {
    const turn = holdPhone();
    const pictureUrl = () => "";
    show([], {
        comments: [],
        add: vi.fn(),
        reply: vi.fn(),
        pictureUrl,
        canPropose: true
    });
    const splitter = document.querySelector(".mantine-Splitter-root")!;
    const panes = () => [
        ...splitter.querySelectorAll(".mantine-Splitter-pane")
    ];
    const [drawing, list] = panes();
    expect(list.contains(row("Drivetrain"))).toBe(true);
    await choose("Drivetrain", "Comment");
    const input = screen.getByPlaceholderText(
        "What do you want to change or ask?"
    );
    fireEvent.change(input, { target: { value: "Shorter" } });

    turn();
    expect(panes()).toEqual([list, drawing]);
    expect(screen.getByDisplayValue("Shorter")).toBe(input);
});

it("pinches a picture with two fingers, rather than drawing on it", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    HTMLElement.prototype.setPointerCapture = vi.fn();
    const onDone = vi.fn();
    renderWithProviders(
        <DrawingEditor
            screenshot={screenshot}
            shapes={[]}
            mouse={DEFAULT_MOUSE_CONTROLS}
            onDone={onDone}
            onCancel={vi.fn()}
        />
    );
    fireEvent.click(await screen.findByText("Line"));
    const canvas = document.querySelector("canvas")!;
    const frame = canvas.parentElement!.parentElement!.parentElement!;
    frame.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
    const finger = (pointerId: number, clientX: number) => ({
        pointerType: "touch",
        pointerId,
        button: 0,
        clientX,
        clientY: 50
    });
    fireEvent.pointerDown(canvas, finger(1, 40));
    fireEvent.pointerDown(canvas, finger(2, 60));
    fireEvent.pointerMove(canvas, finger(2, 80));
    fireEvent.pointerUp(canvas, finger(2, 80));
    fireEvent.pointerMove(canvas, finger(1, 10));
    fireEvent.pointerUp(canvas, finger(1, 10));
    expect(screen.getByText("Zoom to fit")).toBeDefined();
    fireEvent.click(screen.getByText("Done"));
    expect(onDone).toHaveBeenCalledWith([]);
});

it("opens a row's menu when a finger holds it, but not for a pinch", async () => {
    show([]);
    const target = row("Drivetrain");
    const at = (clientX: number) => ({ clientX, clientY: 10, target });
    const hold = async (...touches: object[]) => {
        fireEvent.touchStart(target, { touches: [at(10)] });
        if (touches.length) fireEvent.touchStart(target, { touches });
        await act(() => new Promise((done) => setTimeout(done, 550)));
        // Or it's a click, which would close the menu
        return fireEvent.touchEnd(target, { touches: [] });
    };
    await hold(at(10), at(60));
    expect(screen.queryByRole("menuitem")).toBeNull();
    expect(isPicked("Drivetrain")).toBe(false);

    expect(await hold()).toBe(false);
    expect(await screen.findByRole("menuitem", { name: "Hide" })).toBeDefined();
    expect(isPicked("Drivetrain")).toBe(true);
});

it("pinches from a pin, which a tap still opens", () => {
    const box = document.createElement("div");
    const canvas = document.createElement("canvas");
    const pin = document.createElement("button");
    box.appendChild(canvas);
    box.appendChild(pin);
    const ids: number[] = [];
    canvas.addEventListener("pointerdown", ({ pointerId }) =>
        ids.push(pointerId)
    );
    const stop = passGestures(box, canvas);
    const press = (target: Element, pointerId: number) =>
        fireEvent.pointerDown(target, {
            pointerType: "touch",
            pointerId,
            isPrimary: pointerId === 1
        });
    press(pin, 1);
    fireEvent.pointerUp(pin, { pointerId: 1 });
    expect(ids).toEqual([]);

    press(pin, 1);
    press(canvas, 2);
    expect(ids).toEqual([2, 1]);
    stop();
});

it("turns with one finger after another's lifting was never reported", () => {
    const canvas = document.createElement("canvas");
    canvas.setPointerCapture = vi.fn();
    const controls = new OrbitControls(new OrthographicCamera(), canvas);
    const stateOf = () => (controls as unknown as { state: number }).state;
    const press = (pointerId: number) =>
        fireEvent.pointerDown(canvas, { pointerType: "touch", pointerId });
    press(1);
    const turning = stateOf();
    press(2);
    expect(stateOf()).not.toBe(turning);
    forgetFingers(controls);
    press(3);
    expect(stateOf()).toBe(turning);
});

it("puts one list at a time over the drawing on a phone, and goes back to it for what's picked", () => {
    holdPhone();
    const onPlace = vi.fn();
    renderWithProviders(
        <AssemblyViewer
            scene={
                {
                    name: "Robot",
                    units: "in",
                    poses: ["start"],
                    models: [{ name: "Part" }],
                    parts: [
                        {
                            id: "Arm",
                            entry: "Arm",
                            category: "cots",
                            model: 0,
                            placed: {
                                start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
                            }
                        }
                    ],
                    assemblies: [],
                    folders: []
                } as unknown as AssemblyScene
            }
            file="robot.assembly.json"
            documents={[]}
            onOpen={vi.fn()}
            onPlace={onPlace}
        />
    );
    expect(screen.queryByRole("heading", { name: "Instances" })).toBeNull();
    fireEvent.click(rail("Instances"));
    expect(onPlace).toHaveBeenLastCalledWith({ list: "instances" });
    expect(screen.getByRole("heading", { name: "Instances" })).toBeDefined();

    fireEvent.click(row("Arm"));
    expect(onPlace).toHaveBeenLastCalledWith({});
    expect(screen.queryByRole("heading", { name: "Instances" })).toBeNull();
    expect(isPicked("Arm")).toBe(true);
});

it("has no comments or problems where there can't be, whichever was open before", () => {
    sessionStorage.setItem("assembly-viewer-tab", JSON.stringify("comments"));
    show([], undefined, undefined, undefined, false);
    expect(screen.queryByRole("button", { name: "Comments" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Problems" })).toBeNull();
    expect(row("Arm")).toBeDefined();
});

/** What opens one of the sidebar's lists. */
function rail(name: string): HTMLElement {
    return screen.getByRole("button", { name });
}

/** Opens or closes a view, from the list of them. */
function openView(name: string): void {
    if (
        !screen.queryByRole("button", {
            name: /^Mechanisms|^Rigging|^Electrical/
        })
    ) {
        fireEvent.click(rail("Views"));
    }
    fireEvent.click(rail(name));
}

describe("connections", () => {
    const link = (from: string, to: string | undefined, rest: object) => {
        const [near, far] = [from, to].map((end) => {
            const [part, terminal] = end?.split(".") ?? [];
            return part ? { part, terminal } : undefined;
        });
        return { from: near, to: far, parts: [`${from} wire`], ...rest };
    };
    const lead = { wire: "battery", conductor: "positive" };
    const wiring = {
        links: [
            // Back to front, as a file can have them
            link("Hub.channel10", "Arm/Motor.power", {
                wire: "power",
                gauge: 12,
                joint: "powerpole"
            }),
            link("Hub.channel2", "Module.steerPower", { wire: "power" }),
            link("Hub.channel1", "Module.drivePower", { wire: "power" }),
            link("Breaker.load", "Hub.positive", lead),
            link("Plug 2.positive", "Breaker.line", lead),
            link("Battery.positive", "Plug 1.positive", lead),
            link("Battery.negative", "Plug 1.negative", {
                ...lead,
                conductor: "negative"
            }),
            link("Plug 2.negative", "Hub.negative", {
                ...lead,
                conductor: "negative"
            }),
            link("Hub", "Sensor", { parts: [] }),
            link("Controller.can0", "Module.steerCan", { wire: "can" }),
            link("Module.steerCan", "Module.driveCan", { wire: "can" }),
            link("Module.driveCan", undefined, {
                wire: "can",
                joint: "molex-sl"
            })
        ],
        mated: [["Plug 1", "Plug 2"]],
        roles: {
            Battery: "battery",
            Breaker: "main-breaker",
            Hub: "power-distribution",
            Controller: "robot-controller"
        }
    } as unknown as AssemblyScene["wiring"];
    const scene = { wiring } as AssemblyScene;

    it("goes out from the battery, by the panel's channels", () => {
        const { networks, diagram } = connectionsOf(scene)!;
        expect(networks).toEqual(["power", "can"]);
        expect(diagram.devices.map(({ name }) => name)).toEqual([
            "Battery",
            "Plug",
            "Breaker",
            "Hub",
            "Module",
            "Motor",
            "Sensor"
        ]);
        const [battery, , , hub, module] = diagram.devices;
        expect(hub.left).toBe(battery.left);
        expect(module.left).toBeGreaterThan(hub.left);
        // The way back to the battery, down the side
        const beside = diagram.connections.filter(({ label }) => !label);
        expect(beside.map(({ parts }) => parts)).toEqual([
            ["Plug 2.negative wire"]
        ]);
        const planned = diagram.connections.filter(({ isRouted }) => !isRouted);
        expect(planned.map(({ ends }) => ends[1])).toEqual(["Sensor"]);
    });

    it("starts a bus at its controller, and says where one isn't plugged in", () => {
        const { diagram, shown } = connectionsOf(scene, "can")!;
        expect(diagram.devices.map(({ name }) => name)).toEqual([
            "Controller",
            "Module",
            ""
        ]);
        // Though it's inside a device
        expect(shown).toContain("Module.steerCan wire");
    });

    it("draws a loop of devices without losing one", () => {
        const can = { wire: "can" };
        const looped = [
            link("A", "B", can),
            link("B", "C", can),
            link("C", "A", can)
        ];
        const { diagram } = connectionsOf({
            wiring: { links: looped, mated: [], roles: {} }
        } as unknown as AssemblyScene)!;
        expect(diagram.devices).toHaveLength(3);
        expect(diagram.connections).toHaveLength(3);
    });

    it("picks what's clicked, with the rest hidden", () => {
        const placed = { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] };
        const ids = ["Hub", "Arm/Motor", "Controller", "Frame"];
        const parts = ids.map((id) => ({
            id,
            entry: id,
            category: "cots",
            model: 0,
            placed
        }));
        show([], undefined, { wiring, parts } as never);
        openView("Electrical");
        fireEvent.click(screen.getAllByText("Power")[0]);
        expect(screen.getByText("Channel 1, 2")).toBeDefined();
        expect(screen.getByText("12 AWG, Powerpole")).toBeDefined();
        const eye = (label: string) =>
            within(row(label)).getAllByRole("button", { hidden: true }).at(-1)!;
        expect(eye("Frame").dataset.hidden).toBe("true");
        fireEvent.click(screen.getByText("Motor"));
        fireEvent.click(rail("Instances"));
        expand("Arm");
        expect(isPicked("Motor")).toBe(true);
        fireEvent.click(rail("Views"));
        fireEvent.click(screen.getByText("CAN"));
        expect(screen.getByText("Not plugged in")).toBeDefined();
        expect(eye("Controller").dataset.hidden).toBeUndefined();
    });

    it("shows every device by what it's for, and the paths wires run along", () => {
        const placed = { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] };
        const ids = ["Battery", "Hub", "Controller", "Pan", "Frame"];
        const parts = ids.map((id) => ({
            id,
            entry: id,
            category: "cots",
            model: 0,
            placed
        }));
        const laid = {
            ...wiring,
            boards: [{ part: "Pan", top: [0, 0, 1], isUsed: true }],
            paths: [
                {
                    id: "leftTrunk",
                    part: "Pan",
                    line: [],
                    wires: ["One", "Two"],
                    places: []
                }
            ],
            ties: [],
            unreached: ["Sensor Power"]
        };
        const comments = {
            comments: [],
            add: vi.fn(),
            reply: vi.fn(),
            pictureUrl: () => "",
            canPropose: false
        };
        show([], comments, { wiring: laid, parts } as never);
        openView("Electrical");
        expect(screen.getByText("Control")).toBeDefined();
        expect(screen.getByText("2 wires")).toBeDefined();
        expect(screen.getByText("No path reaches Sensor Power")).toBeDefined();
        const eye = (label: string) =>
            within(row(label)).getAllByRole("button", { hidden: true }).at(-1)!;
        expect(eye("Frame").dataset.hidden).toBe("true");
        expect(eye("Pan").dataset.hidden).toBeUndefined();

        fireEvent.click(screen.getByText("Draw a path"));
        const done = screen.getByRole("button", { name: "Done" });
        expect(done).toHaveProperty("disabled", true);
        fireEvent.click(screen.getByText("Cancel"));
        expect(screen.queryByText("Drag along a plate or tube")).toBeNull();
    });

    describe("a drawn path", () => {
        const placed = { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] };
        const board = { part: "Pan", top: [0, 0, 1], heights: [0, 0.002] };
        const tube = { part: "Rail" };
        const model = {
            bounds: [
                [0, -0.025, -0.0125],
                [0.5, 0.025, 0.0125]
            ]
        };
        const robot = {
            units: "in",
            models: [model],
            parts: ["Pan", "Rail"].map((id) => ({ id, model: 0, placed })),
            wiring: { boards: [board, tube] }
        } as unknown as AssemblyScene;
        const top = sideFacing(
            board as SceneBoard,
            model.bounds as never,
            [0.2, 0, 0.9]
        );

        it("is a few points of what was drawn, on the side that's looked at", () => {
            // A hand's line, out and then up, that shakes by a millimeter
            const line = Array.from({ length: 41 }, (_, i): [number, number] =>
                i <= 20
                    ? [i * 0.0127, (i % 2) * 0.001]
                    : [0.254 + (i % 2) * 0.001, (i - 20) * 0.0127]
            );
            const drawn = extended(NEW_DRAFT, top, line, []);
            const tag = tagOfDraft(drawn, "in")!;
            expect(tag).toMatchObject({
                part: "Pan",
                kind: "path",
                path: {
                    units: "in",
                    at: [
                        [0, 0],
                        [10, 0],
                        [10, 10]
                    ]
                }
            });
            expect(lineOfTag(robot, tag)![1]).toEqual([
                expect.closeTo(0.254),
                expect.closeTo(0),
                expect.closeTo(0.002)
            ]);
            // Each stroke goes back in one
            const more = extended(drawn, top, [[0.4, 0.3]], []);
            expect(undone(more).points).toEqual(drawn.points);
            expect(tagOfDraft(undone(drawn), "in")).toBeUndefined();
        });

        it("joins another path where it ends beside it", () => {
            const other: [number, number][] = [
                [0.2, -1],
                [0.2, 1]
            ];
            const near: [number, number][] = [
                [0, 0],
                [0.19, 0.1]
            ];
            const { points } = extended(NEW_DRAFT, top, near, [other]);
            expect(points).toEqual([
                [0, 0],
                [expect.closeTo(0.2), expect.closeTo(0.1)]
            ]);
        });

        it("says which side it's on, as a file's own would", () => {
            const under = sideFacing(
                board as SceneBoard,
                model.bounds as never,
                [0, 0, -1]
            );
            expect(under).toMatchObject({ part: "Pan", under: true });
            expect(under.out[2]).toBe(-1);
            const side = sideFacing(
                tube as SceneBoard,
                model.bounds as never,
                [0.3, -0.9, 0.3]
            );
            expect(side).toMatchObject({ face: "-y", out: [0, -1, 0] });
            expect(meets(side, [0.1, -1, 0.01], [0, 1, 0])).toEqual([
                expect.closeTo(0.1),
                expect.closeTo(0.01)
            ]);
        });
    });
});

describe("a view of some of it", () => {
    const held = (joint: number | undefined, z: number) => ({
        joint,
        at: { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0], origin: [0, 0, z] }
    });
    const slide = { type: "slide", units: "in" } as const;
    /** A cord from the plate over a pulley on a stage that slides on an arm that turns. */
    const rigged = {
        motion: {
            movers: [
                { id: "Pivot", type: "turn", units: "in", range: [0, 90] },
                { id: "Lift/Stage", ...slide, range: [0, 10] }
            ],
            joints: [
                { mover: 0, origin: [0, 0, 0], axis: [1, 0, 0] },
                { mover: 1, parent: 0, origin: [0, 0, 0], axis: [0, 0, 1] }
            ],
            linkages: [],
            poses: { start: {} }
        },
        parts: [
            ["Plate", undefined],
            ["Winch", held(0, 0)],
            ["Pulley", held(1, 100)],
            ["Loose", undefined]
        ]
            .map(([id, place]) => ({
                id,
                entry: id,
                category: "cots",
                model: 0,
                placed: { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
                place
            }))
            .concat([
                {
                    id: "Cord",
                    entry: "Cord",
                    category: "cots",
                    model: 1,
                    placed: { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
                    place: {
                        rope: [held(0, 0), held(1, 100)],
                        path: { wheels: [], diameter: 3 }
                    },
                    run: { type: "cable", around: ["Winch", "Pulley"] }
                } as never
            ]),
        models: [{ name: "Part" }, { name: "Cord" }]
    } as unknown as Pick<AssemblyScene, "motion" | "models" | "parts">;

    it("follows a cord through what it goes around, with the rest hidden", () => {
        show([], undefined, rigged);
        openView("Rigging");
        const highlight = screen.getByLabelText<HTMLInputElement>("Highlight");
        expect(highlight.checked).toBe(true);
        fireEvent.click(highlight);
        expect(highlight.checked).toBe(false);
        // Only the pivot and the stage carry it
        const stage = screen.getByText("Stage");
        expect(screen.getByText("Pivot")).toBeDefined();
        const eye = (label: string) =>
            within(row(label)).getAllByRole("button", { hidden: true }).at(-1)!;
        expect(eye("Loose").dataset.hidden).toBe("true");
        expect(eye("Pulley").dataset.hidden).toBeUndefined();

        fireEvent.click(stage);
        expect(isPicked("Pulley")).toBe(true);
        // Another list leaves it drawn
        fireEvent.click(rail("Instances"));
        expect(eye("Loose").dataset.hidden).toBe("true");
        fireEvent.click(rail("Views"));
        fireEvent.click(rail("Rigging"));
        expect(eye("Loose").dataset.hidden).toBeUndefined();
        expect(screen.queryByText("Stage")).toBeNull();
    });

    it("says what each size is, and why", () => {
        const sizes = [
            {
                id: "Robot.assembly.json uprightLength",
                name: "uprightLength",
                value: 38.5,
                unit: "in" as const,
                why: "It fits under the trench",
                sets: ["Plate"]
            },
            {
                id: "Robot.assembly.json topShaft",
                name: "topShaft",
                value: 37,
                unit: "in" as const,
                formula: "uprightLength - 1.5",
                sets: ["Pulley"]
            }
        ];
        show([], undefined, { ...rigged, sizes });
        openView("Sizes");
        expect(screen.getByText("Upright length")).toBeDefined();
        expect(screen.getByText("38.5 in")).toBeDefined();
        expect(screen.getByText("upright length - 1.5")).toBeDefined();
        expect(screen.getByText("It fits under the trench")).toBeDefined();
        const scene = { ...rigged, sizes } as unknown as AssemblyScene;
        const tintOf = (size: string, part: string) =>
            focusOn(scene, "sizes", String, size)!.tints!.get(part)!;
        expect(tintOf(sizes[1].id, "Pulley").isFaint).toBe(false);
        expect(tintOf(sizes[1].id, "Plate").isFaint).toBe(true);
        fireEvent.click(screen.getByText("Top shaft"));
        expect(screen.queryByText("It fits under the trench")).toBeNull();
    });

    it("reveals a part picked in a view", async () => {
        show([], undefined, rigged);
        openView("Rigging");
        fireEvent.click(screen.getByText("Stage"));
        const card = document.querySelector<HTMLElement>(
            ".mantine-FloatingWindow-root"
        )!;
        fireEvent.click(within(card).getAllByRole("button").at(-2)!);
        fireEvent.click(
            await screen.findByRole("menuitem", {
                name: "Reveal in instance list"
            })
        );
        expect(isPicked("Pulley")).toBe(true);
        expect(screen.queryByText("Stage")).toBeNull();
    });

    it("plays what moves the pulleys apart, and leaves the rest where it is", () => {
        const played = playRigging(rigged as AssemblyScene, { Pivot: 45 });
        expect(played?.stops).toEqual([
            { Pivot: 45, "Lift/Stage": 0 },
            { Pivot: 45, "Lift/Stage": 10 }
        ]);
        expect(played?.seconds).toBe(2);
    });

    it("plays slowly enough to follow what spins", () => {
        const { motion } = rigged;
        const spool = {
            id: "Spool",
            type: "turn",
            units: "in",
            follows: { mover: 1, ratio: 270 }
        } as const;
        const played = playRigging(
            {
                ...rigged,
                motion: { ...motion!, movers: [...motion!.movers, spool] }
            } as AssemblyScene,
            {}
        );
        expect(played?.seconds).toBe(5);
    });

    it("plays each way something moves, and how far, by mechanism", () => {
        show([], undefined, rigged);
        openView("Mechanisms");
        // The whole of what's open is one, and what's in an assembly in it another
        expect(screen.getByText("90.0°")).toBeDefined();
        expect(screen.getByText("Lift")).toBeDefined();
        fireEvent.click(screen.getByText("Stage"));
        expect(screen.getByText("10.00 in")).toBeDefined();
    });

    it("is an article's example with only what its parts hold, and what's behind them", () => {
        const scene = { ...rigged, poses: ["start"] } as AssemblyScene;
        const example = { parts: ["Pulley"], held: ["Cord"] };
        const { shown, around } = focusOnExample(
            scene,
            { ...example, around: ["Plate"] },
            String
        );
        expect([...shown.hidden]).toEqual(["Winch", "Loose"]);
        expect([...shown.tints!.keys()]).toEqual(["Pulley"]);
        // What's behind them can be far larger
        expect([...around]).toEqual(["Pulley", "Cord"]);
        const labels = [{ name: "Turns", parts: ["Pulley"] }];
        const labeled = focusOnExample(scene, { ...example, labels }, String);
        const [{ name, color }] = labeled.legend;
        expect(name).toBe("Turns");
        expect(labeled.shown.tints!.get("Pulley")!.color).toBe(color);
        const alone = { parts: ["Pulley"] };
        const close = focusOnExample(scene, alone, String);
        const drawn = (rest: RestShown, isHighlighted: boolean) =>
            showRest(scene, close, rest, isHighlighted, String).shown;
        const ghost = drawn("ghost", true);
        expect(ghost.hidden.size).toBe(0);
        expect(ghost.tints!.get("Pulley")!.isFaint).toBe(false);
        expect(ghost.tints!.get("Plate")!.isFaint).toBe(true);
        expect(drawn("ghost", false).tints!.has("Pulley")).toBe(false);
        const real = drawn("real", true);
        expect(real.hidden.size).toBe(0);
        expect([...real.tints!.keys()]).toEqual(["Pulley"]);
        expect(drawn("real", false).tints!.size).toBe(0);
    });

    describe("on a robot", () => {
        type Side = [name: string, category: string, size: Vec3];
        const GEAR: Side = ["40T Gear", "cots", [0.05, 0.05, 0.01]];
        const PINION: Side = ["12T Pinion", "cots", [0.02, 0.02, 0.01]];
        const MOTOR: Side = ["Kraken X60 Motor", "cots", [0.06, 0.06, 0.1]];
        const SHAFT: Side = ["Shaft.step", "stock", [0.013, 0.013, 0.2]];
        const BEARING: Side = ["Bearing", "cots", [0.028, 0.028, 0.008]];
        const TUBE: Side = ["2x1 Tube", "stock", [0.05, 0.3, 0.025]];
        const CAMERA: Side = ["Limelight 4", "cots", [0.08, 0.05, 0.03]];
        const sceneOf = (placed: Record<string, [Side, Vec3]>) => {
            const parts = Object.entries(placed);
            return {
                ...rigged,
                poses: ["start"],
                models: parts.map(([, [[name, , size]]]) => ({
                    name,
                    bounds: [
                        size.map((side) => -side / 2),
                        size.map((side) => side / 2)
                    ]
                })),
                parts: parts.map(([id, [[, category], at]], model) => ({
                    id,
                    entry: id.replace(/ \d+$/, ""),
                    category,
                    model,
                    placed: { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, ...at] }
                }))
            } as unknown as AssemblyScene;
        };
        const realOn = (
            placed: Record<string, [Side, Vec3]>,
            from: Vec3,
            how: { isOnRobot?: boolean; isAlone?: boolean } = {}
        ) => {
            const { hidden } = focusOnExample(
                sceneOf(placed),
                { parts: ["Gear"], from, isOnRobot: true, ...how },
                String
            ).shown;
            return Object.keys(placed).flatMap((id) =>
                hidden.has(id) ? [] : [id]
            );
        };
        const gearbox: Record<string, [Side, Vec3]> = {
            Gear: [GEAR, [0, 0, 0]],
            Pinion: [PINION, [0.035, 0, 0]],
            Motor: [MOTOR, [0.062, 0, -0.055]],
            Shaft: [SHAFT, [0, 0, 0.05]],
            Bearing: [BEARING, [0, 0, 0.03]]
        };

        it("is the whole mechanism its parts are in, and not what's only close", () => {
            const placed = {
                ...gearbox,
                Tube: [TUBE, [-0.055, 0, 0]],
                Camera: [CAMERA, [0, 0.055, 0]],
                // Nearer than the boxes around them, but round
                "Other Gear": [GEAR, [-0.04, -0.04, 0]],
                "Loose Bearing": [BEARING, [-0.03, -0.06, 0]]
            } as typeof gearbox;
            const real = Object.keys(gearbox);
            expect(realOn(placed, [0, 1, 0])).toEqual(real);
            for (const how of [{ isOnRobot: false }, { isAlone: true }]) {
                expect(realOn(placed, [0, 1, 0], how)).toEqual(["Gear"]);
            }
        });

        it("leaves out what of it would cover its parts", () => {
            const real = realOn(gearbox, [0.9, 0, -1]);
            expect(real).not.toContain("Motor");
            expect(real).toContain("Bearing");
        });

        it("goes past its parts' sub-assembly only to what touches them", () => {
            const { Gear, Pinion, Motor } = gearbox;
            const placed = { Gear, "Arm/Pinion": Pinion, "Arm/Motor": Motor };
            expect(realOn(placed, [0, 1, 0])).toEqual(["Gear", "Arm/Pinion"]);
        });

        it("has each belt with its pulleys and motor, each joint with its screws, and nothing loose", () => {
            const pulley: Side = ["24T Pulley", "cots", [0.04, 0.04, 0.01]];
            const placed = {
                "Gear Pulley": [pulley, [0, 0, 0]],
                "Motor Pulley": [pulley, [0, 0.2, 0]],
                "Roller Belt": [
                    ["60T Belt", "cots", [0.04, 0.24, 0.009]],
                    [0, 0.1, 0]
                ],
                Motor: [MOTOR, [0, 0.2, -0.055]],
                "Side Plate": [
                    ["Plate", "plate", [0.2, 0.3, 0.006]],
                    [0, 0, 0.008]
                ],
                "Plate Screw": [
                    ["Screw", "cots", [0.01, 0.01, 0.03]],
                    [0, 0, 0.005]
                ],
                "Far Shaft": [SHAFT, [0.3, 0, 0]],
                Camera: [CAMERA, [0, 0.055, 0]]
            } as Record<string, [Side, Vec3]>;
            const ids = Object.keys(placed);
            const solidIn = (touching?: [string, string][]) => {
                const scene = {
                    ...sceneOf(placed),
                    touching: touching?.map((pair) =>
                        pair.map((id) => ids.indexOf(id))
                    )
                } as AssemblyScene;
                const parts = new Set(["Gear Pulley"]);
                const near = new Set(["Side Plate", "Far Shaft"]);
                const solid = settledParts(scene, parts, parts, near, "start");
                return ids.filter((id) => solid.has(id));
            };
            expect(solidIn()).toEqual([
                "Gear Pulley",
                "Side Plate",
                "Far Shaft"
            ]);
            const joined: [string, string][] = [
                ["Motor Pulley", "Motor"],
                ["Gear Pulley", "Side Plate"],
                ["Gear Pulley", "Plate Screw"],
                ["Side Plate", "Plate Screw"]
            ];
            expect(solidIn(joined)).toEqual([
                "Gear Pulley",
                "Motor Pulley",
                "Roller Belt",
                "Motor",
                "Side Plate",
                "Plate Screw"
            ]);
            expect(solidIn(joined.slice(0, 3))).not.toContain("Plate Screw");
        });

        it("has ghosts only near what's real, with a row of copies kept whole", () => {
            const scene = sceneOf({
                Gear: [GEAR, [0, 0, 0]],
                "Near Camera": [CAMERA, [0.16, 0, 0]],
                "Far Camera": [CAMERA, [0.17, 0, 0]],
                "Wheel 1": [GEAR, [0, 0.1, 0]],
                "Wheel 2": [GEAR, [0, 0.9, 0]]
            });
            const hiddenOn = (
                rest: RestShown,
                ghostsWithin?: number | "all"
            ) => {
                const example = {
                    parts: ["Gear"],
                    isOnRobot: true,
                    ghostsWithin
                };
                const focus = focusOnExample(scene, example, String);
                const { shown } = showRest(scene, focus, rest, true, String);
                return [...shown.hidden];
            };
            expect(hiddenOn("ghost")).toEqual(["Far Camera"]);
            expect(hiddenOn("ghost", 20)).toEqual([
                "Near Camera",
                "Far Camera",
                "Wheel 1",
                "Wheel 2"
            ]);
            expect(hiddenOn("ghost", "all")).toEqual([]);
            expect(hiddenOn("real")).toEqual([]);
        });
    });

    it("is an article's plates from square on, with all of them in the picture", () => {
        const [plate] = rigged.parts;
        const shape = { thickness: 6, normal: [0, 0, 1], area: 1, cutAway: 0 };
        const scene = {
            ...rigged,
            poses: ["start"],
            models: rigged.models.map((each) => ({ ...each, plate: shape })),
            parts: [plate, { ...plate, id: "Other" }]
        } as AssemblyScene;
        const example = { parts: ["Plate"], around: ["Other"] };
        const { around, from } = focusOnExample(scene, example, String);
        expect([...around]).toEqual(["Plate", "Other"]);
        expect(from).toBeDefined();
        const solid = { ...scene, models: rigged.models };
        expect(focusOnExample(solid, example, String).from).toBeUndefined();
        const seen = { ...example, from: [0, 1, 0] as Vec3 };
        expect(focusOnExample(scene, seen, String).from).toEqual([0, 1, 0]);
    });

    it("is an example in the pose it names, or the first one", () => {
        const scene = { ...rigged, poses: ["start", "Up"] } as AssemblyScene;
        const poseOf = (pose?: string) =>
            focusOnExample(scene, { pose }, String).shown.pose;
        expect(poseOf("Up")).toBe("Up");
        expect(poseOf("Gone")).toBe("start");
        expect(poseOf()).toBe("start");
    });

    it("is an example that holds still, or plays only what it names", () => {
        const scene = { ...rigged, poses: ["start"] } as AssemblyScene;
        const playing = (moves?: string) =>
            focusOnExample(scene, { parts: ["Pulley"], moves }, String).shown
                .playing;
        expect(playing()).toBeUndefined();
        const [{ id }] = scene.motion!.movers;
        const amounts = playing(id)!.stops.map((stop) => Object.keys(stop));
        expect(new Set(amounts.flat())).toEqual(new Set([id]));
        const view = { view: "rigging" as const };
        const rigging = focusOnExample(scene, view, String).shown;
        expect(rigging.playing).toBeUndefined();
    });

    describe("of a sequence", () => {
        const mover = ">Score";
        const sequence = {
            name: "Score",
            mover,
            steps: ["start", "start", "Up"],
            stops: [
                { Pivot: 0, [mover]: 1 },
                { Pivot: 0, [mover]: 2 },
                { Pivot: 90, [mover]: 3 }
            ],
            piece: {
                part: "Loose",
                shownBy: ["Loose", "Plate"],
                touching: ["Pulley"]
            }
        };
        const climb = {
            name: "Climb",
            mover: ">Climb",
            steps: ["start", "Up"],
            stops: [
                { Pivot: 0, ">Climb": 1 },
                { Pivot: 90, ">Climb": 2 }
            ]
        };
        const played = {
            ...rigged,
            poses: ["start", "Up"],
            sequences: [sequence, climb]
        } as unknown as AssemblyScene;

        it("picks out its piece and what drives it, and plays it one way", () => {
            const focus = focusOn(played, "sequences", String)!;
            // Another of the same piece would be a second one
            expect(focus.shown.has("Plate")).toBe(false);
            expect(focus.tints!.get("Pulley")!.isFaint).toBe(false);
            expect(focus.tints!.get("Winch")!.isFaint).toBe(true);
            expect(playFocus(played, focus, {})).toMatchObject({
                stops: sequence.stops,
                isOneWay: true
            });
            const other = focusOn(played, "sequences", String, "Climb")!;
            expect(other.tints).toBeUndefined();
            expect(other.shown.size).toBe(played.parts.length);
        });

        it("is in the pose it's going to", () => {
            const poseAt = (along: number) =>
                poseIn(played.sequences![0], { [mover]: along });
            expect([1, 2, 2.1, 3].map(poseAt)).toEqual([
                "start",
                "start",
                "Up",
                "Up"
            ]);
        });

        it("lists each, and goes to a pose of the one shown", () => {
            show([], undefined, played);
            openView("Sequences");
            const bar = screen
                .getByRole("slider")
                .closest<HTMLElement>(".mantine-Paper-root")!;
            const [play] = within(bar).getAllByRole("button");
            fireEvent.mouseEnter(play);
            fireEvent.click(play);
            expect(screen.getByText("Pause")).toBeDefined();
            fireEvent.click(screen.getByText("Up"));
            expect(screen.getByText("Play")).toBeDefined();
        });
    });

    it("hides comments' marks", () => {
        const comment = {
            id: "one",
            file: "robot.assembly.json",
            status: "open",
            type: "change",
            parts: ["Plate"],
            hasPicture: false,
            messages: [{ by: "team", at: "2026-01-01T00:00:00Z", text: "" }]
        } as PlacedComment;
        const store = {
            comments: [comment],
            add: vi.fn(),
            reply: vi.fn(),
            pictureUrl: () => "",
            canPropose: true
        };
        show([], store, rigged);
        expect(screen.getByRole("button", { name: "1" })).toBeDefined();
        openView("Mechanisms");
        expect(screen.queryByRole("button", { name: "1" })).toBeNull();
    });

    it("shows only the mechanism, with what stays still faint", () => {
        const [plate, , pulley] = rigged.parts;
        const scene = {
            ...rigged,
            parts: [
                ...rigged.parts,
                { ...pulley, id: "Lift/Pulley" },
                { ...plate, id: "Lift/Frame" }
            ]
        } as AssemblyScene;
        const focus = focusOn(scene, "mechanisms", String, "Lift/Stage")!;
        expect([...focus.shown]).toEqual(["Lift/Pulley", "Lift/Frame"]);
        expect(focus.tints!.get("Lift/Frame")!.isFaint).toBe(true);
        expect(focus.tints!.get("Lift/Pulley")!.isFaint).toBe(false);
        const played = playFocus(scene, focus, { Pivot: 45 });
        expect(played?.stops).toEqual([
            { Pivot: 45, "Lift/Stage": 0 },
            { Pivot: 45, "Lift/Stage": 10 }
        ]);
    });

    it("keeps what's around it faint without its colors", () => {
        const tints = new Map([
            ["Cord", { color: "orange", isFaint: false }],
            ["Stage", { color: "teal", isFaint: true }]
        ]);
        const focus = { shown: new Set<string>(), tints };
        expect(tintsOf(focus, true, String)).toBe(tints);
        expect([...tintsOf(focus, false, String)!]).toEqual([
            ["Stage", { color: "gray", isFaint: true }]
        ]);
        const sequence = { name: "Score" } as SceneSequence;
        expect(tintsOf({ ...focus, sequence }, false, String)).toBeUndefined();
    });

    it("slides through what it plays, and says where that is", () => {
        const stops = [
            { Pivot: 0, Lift: 5 },
            { Pivot: 90, Lift: 5 },
            { Pivot: 90, Lift: 15 }
        ];
        expect(amountsAt(stops, 0.75)).toEqual({ Pivot: 90, Lift: 10 });
        for (const part of [0, 0.3, 0.5, 0.75, 1]) {
            expect(partOf(stops, amountsAt(stops, part))).toBeCloseTo(part);
            expect(eased(uneased(part))).toBeCloseTo(part);
        }
        // Somewhere it never goes, it's at the nearest
        expect(partOf(stops, { Pivot: 45, Lift: 6 })).toBeCloseTo(0.25);
    });

    it("has a slider only for what plays", () => {
        show([], undefined, rigged);
        expect(screen.queryByRole("slider")).toBeNull();
        openView("Mechanisms");
        const slider = screen.getByRole("slider");
        // Nothing moves until it's played
        const [play] = within(
            slider.closest<HTMLElement>(".mantine-Paper-root")!
        ).getAllByRole("button");
        fireEvent.mouseEnter(play);
        expect(screen.getByText("Play")).toBeDefined();
        fireEvent.click(play);
        expect(screen.getByText("Pause")).toBeDefined();
        fireEvent.keyDown(slider, { key: "End" });
        expect(slider.getAttribute("aria-valuenow")).toBe("1");
    });

    it("keeps a phone's list open as a view opens, until something in it is picked", () => {
        holdPhone();
        show([], undefined, rigged);
        openView("Mechanisms");
        expect(screen.getByRole("heading", { name: "Views" })).toBeDefined();
        expect(screen.queryByText("Detail")).toBeNull();
        fireEvent.click(screen.getByText("Stage"));
        expect(screen.queryByRole("heading", { name: "Views" })).toBeNull();
        expect(screen.getByRole("slider")).toBeDefined();
    });

    it("opens the list of the view a link names, whichever was open before", () => {
        sessionStorage.setItem(
            "assembly-viewer-tab",
            JSON.stringify("comments")
        );
        renderWithProviders(
            <AssemblyViewer
                scene={
                    {
                        name: "Robot",
                        units: "in",
                        poses: ["start"],
                        assemblies: [],
                        folders: [],
                        ...rigged
                    } as unknown as AssemblyScene
                }
                file="robot.assembly.json"
                documents={[]}
                onOpen={vi.fn()}
                place={{ view: "rigging" }}
            />
        );
        expect(screen.getByText("Pivot")).toBeDefined();
    });

    describe("a continuous elevator", () => {
        const [, , pulley, , cord] = rigged.parts;
        const range: [number, number] = [0, 10];
        /** The carriage is on the stage, which a cord from the plate goes over on its way to it. */
        const lifted = {
            ...rigged,
            poses: ["start"],
            motion: {
                movers: [
                    { id: "Stage", ...slide, range },
                    { id: "Carriage", ...slide, range: [0, 5] }
                ],
                joints: [
                    { mover: 0, origin: [0, 0, 0], axis: [0, 0, 1] },
                    { mover: 1, parent: 0, origin: [0, 0, 0], axis: [0, 0, 1] }
                ],
                linkages: [],
                poses: { start: {} }
            },
            parts: [
                { ...pulley, id: "Pulley", place: held(0, 100) },
                { ...pulley, id: "Clamp", place: held(1, 0) },
                {
                    ...cord,
                    place: {
                        rope: [held(undefined, 0), held(0, 100), held(1, 0)],
                        path: { wheels: [], diameter: 3 }
                    },
                    run: {
                        type: "cable",
                        around: ["Pulley", "Pulley", "Clamp"]
                    }
                }
            ]
        } as unknown as AssemblyScene & Required<Pick<AssemblyScene, "motion">>;
        const [lift] = liftsIn(lifted);

        const near = (carriage: number, stage: number) => ({
            Carriage: expect.closeTo(carriage) as number,
            Stage: expect.closeTo(stage) as number
        });

        it("goes up from the inside out as any of it is dragged, and down the other way", () => {
            const mechanism = new Mechanism(lifted.motion);
            expect(lift.map(({ id }) => id)).toEqual(["Carriage", "Stage"]);
            const go = (from: Moved, height: number) => {
                const { position } = mechanism.moveTo(from);
                expect(mechanism.heightsIn(lift, position)).toEqual([0, 15]);
                return mechanism.raised(lift, height, position);
            };
            expect(go({}, 3)).toEqual(near(3, 0));
            expect(go({ Carriage: 3 }, 9)).toEqual(near(5, 4));
            expect(go({ Carriage: 5, Stage: 4 }, 2)).toEqual(near(2, 0));
            // A pose can have them out of order
            expect(go({ Carriage: 2, Stage: 4 }, 5)).toEqual(near(2, 3));
        });

        it("isn't one where the cord never leaves what would be its first stage", () => {
            const [stage, clamp, rope] = lifted.parts;
            const place = {
                rope: [held(0, 100), held(1, 0)],
                path: { wheels: [], diameter: 3 }
            } as never;
            const parts = [stage, clamp, { ...rope, place }];
            expect(liftsIn({ ...lifted, parts })).toEqual([]);
        });

        it("plays in order, and its slider is where that is", () => {
            const up = { Stage: 10, Carriage: 5 };
            const down = { Stage: 0, Carriage: 0 };
            expect(playRigging(lifted, {})?.stops).toEqual([down, up]);
            expect(amountsAt([down, up], 0.2, [lift])).toEqual(near(3, 0));
            expect(amountsAt([up, down], 0.2, [lift])).toEqual(near(5, 7));
            for (const part of [0, 0.2, 0.5, 1]) {
                const at = amountsAt([down, up], part, [lift]);
                expect(partOf([down, up], at, [lift])).toBeCloseTo(part);
            }
            // Stages that pass each other go at once
            const passed: Moved[] = [{ Carriage: 5 }, { Stage: 5 }];
            expect(amountsAt(passed, 0.4, [lift])).toEqual(near(3, 2));
            expect(
                partOf(passed, { Stage: 2, Carriage: 3 }, [lift])
            ).toBeCloseTo(0.4);
        });

        describe("in real time", () => {
            const driveOf = (mover: string, far: number, turns = 200) => ({
                mover,
                range: [0, far] as [number, number],
                motors: [
                    {
                        spec: {
                            stallTorque: 7.09,
                            stallAmps: 366,
                            freeRpm: 6000
                        },
                        turns
                    }
                ],
                loads: Array.from({ length: 36 }, () => 50),
                inertias: Array.from({ length: 36 }, () => 5)
            });
            const drives = [driveOf("Stage", 10), driveOf("Carriage", 5)];
            const down = { Stage: 0, Carriage: 0 };
            const up = { Stage: 10, Carriage: 5 };

            it("goes through its stages without stopping between", () => {
                const both = realTimeOf({ ...lifted, drives }, [down, up])!;
                const one = realTimeOf({ ...lifted, drives }, [
                    down,
                    { Stage: 10, Carriage: 0 }
                ])!;
                const last = both.there.at(-1)!;
                expect(last.part).toBeCloseTo(1);
                // 15 in at no more than 3.14 m/s
                expect(last.seconds).toBeGreaterThan(0.12);
                expect(last.seconds).toBeLessThan(1);
                expect(last.seconds).toBeLessThan(
                    1.5 * one.there.at(-1)!.seconds
                );
            });

            it("plays by it, or as usual where it isn't known", () => {
                const real = realTimeOf({ ...lifted, drives }, [down, up])!;
                const playing = { stops: [down, up], seconds: 2, real };
                const pace = paceOf(playing, "real", false);
                expect(pace.seconds).toBe(real.there.at(-1)!.seconds);
                for (const share of [0, 0.3, 1]) {
                    expect(pace.shareAt(pace.partAt(share))).toBeCloseTo(share);
                }
                expect(paceOf(playing, 0.5, false).seconds).toBe(4);
                const unknown = { ...playing, real: "unknown" as const };
                expect(paceOf(unknown, "real", false).seconds).toBe(2);
            });

            it("isn't known without all its motors, or where they're geared apart", () => {
                const known = (some: typeof drives) =>
                    realTimeOf({ ...lifted, drives: some }, [down, up]);
                expect(known(drives.slice(1))).toBeUndefined();
                const [stage, carriage] = drives;
                const more = [...carriage.motors, ...carriage.motors];
                expect(
                    known([stage, { ...carriage, motors: more }])
                ).toBeUndefined();
                // Nothing holds it up
                const loads = stage.loads.map(() => 1e6);
                expect(known([{ ...stage, loads }, carriage])).toBeUndefined();
            });

            it("is picked in a phone's view options, where there's room", async () => {
                holdPhone();
                show([], undefined, lifted);
                openView("Mechanisms");
                fireEvent.click(screen.getByText("Stage"));
                expect(screen.queryByRole("button", { name: "1×" })).toBeNull();
                const options = screen.getAllByRole("button").find((button) => {
                    fireEvent.mouseEnter(button);
                    const isThis = screen.queryByText("View options") !== null;
                    fireEvent.mouseLeave(button);
                    return isThis;
                })!;
                fireEvent.click(options);
                const real = await screen.findByRole<HTMLInputElement>(
                    "radio",
                    { name: "Real time" }
                );
                // Nothing says what drives this one
                expect(real.disabled).toBe(true);
                expect(screen.getByText(/needs to know/)).toBeDefined();
            });

            it("is a speed to pick where it's known", async () => {
                show([], undefined, { ...lifted, drives });
                openView("Mechanisms");
                fireEvent.click(screen.getByRole("button", { name: "1×" }));
                fireEvent.click(
                    await screen.findByRole("menuitemradio", {
                        name: "Real time"
                    })
                );
                expect(
                    screen.getByRole("button", { name: /^0\.\d\d s$/ })
                ).toBeDefined();
                fireEvent.click(
                    screen.getByRole("button", { name: "Rigging" })
                );
                expect(
                    screen.getByRole("button", { name: /^0\.\d\d s$/ })
                ).toBeDefined();
            });
        });

        it("highlights each stage by itself, and plays them together", () => {
            show([], undefined, lifted);
            openView("Mechanisms");
            expect(screen.getByText("15.00 in")).toBeDefined();
            expect(screen.getByText("10.00 in")).toBeDefined();
            expect(screen.getAllByText(/usually need magnets/)).toHaveLength(1);
            const highlighted = (stage: string) => {
                const focus = focusOn(lifted, "mechanisms", String, stage)!;
                expect(playFocus(lifted, focus, {})?.stops).toEqual([
                    { Stage: 0, Carriage: 0 },
                    { Stage: 10, Carriage: 5 }
                ]);
                return [...focus.tints!].flatMap(([id, { isFaint }]) =>
                    isFaint ? [] : [id]
                );
            };
            const stage = highlighted("Stage");
            const carriage = highlighted("Carriage");
            expect(stage).toEqual(["Pulley"]);
            expect(carriage).toEqual(["Clamp"]);
        });
    });

    it("isn't offered where there's no cord", () => {
        show([]);
        expect(screen.queryByRole("button", { name: "Views" })).toBeNull();
    });
});

describe("what a motor turns", () => {
    const part = (id: string, spin?: object) => ({
        id,
        entry: id,
        category: "cots",
        model: 0,
        placed: { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] },
        spin
    });
    const spin = { train: 0, origin: [0, 0, 0], axis: [0, 0, 1] };
    const slide = { type: "slide", units: "in", range: [-0.25, 0.35] };
    const chain = {
        wheels: [
            { center: [0, 0], radius: 20, teeth: 20 },
            { center: [100, 0], radius: 20, teeth: 20 }
        ],
        slides: { mover: 0, by: [0, 25.4] }
    };
    const geared = {
        trains: [
            { motor: "Motor", motorTurns: 1 },
            {
                motor: "Motor",
                motorTurns: 1,
                mover: { index: 1, turns: (-60 * Math.PI) / 180 }
            }
        ],
        motion: {
            movers: [
                { id: "Idler", ...slide },
                { id: "Arm", type: "turn", units: "in" }
            ],
            joints: [
                { mover: 0, origin: [0, 0, 0], axis: [0, 1, 0] },
                { mover: 1, origin: [0, 0, 0], axis: [1, 0, 0] }
            ],
            linkages: [],
            poses: { start: {} }
        },
        parts: [
            part("Motor"),
            part("Arm"),
            part("Gear", { ...spin, turns: -0.02 }),
            part("Idler", { ...spin, turns: 0.5 }),
            { ...part("Chain"), run: { type: "chain", loop: chain } }
        ]
    } as unknown as Pick<AssemblyScene, "motion" | "parts" | "trains">;

    it("says how a gear is geared, and how far an idler slides", () => {
        show([], undefined, geared);
        fireEvent.click(row("Gear"));
        expect(screen.getByText("Geared 50:1 from its motor")).toBeDefined();
        fireEvent.click(row("Gear"));
        fireEvent.click(row("Idler"));
        expect(screen.getByText("Slides 0.60 in")).toBeDefined();
        expect(screen.queryByText(/Geared/)).toBeNull();
        fireEvent.click(row("Idler"));
        fireEvent.click(row("Arm"));
        expect(screen.getByText("Geared 60:1 from its motor")).toBeDefined();
    });

    it("plays nothing until a view is open", () => {
        show([], undefined, geared);
        expect(screen.queryByRole("slider")).toBeNull();
        fireEvent.click(row("Idler"));
        fireEvent.mouseEnter(screen.getByText("Slides 0.60 in"));
        expect(screen.queryByText("1×")).toBeNull();
        openView("All motion");
        expect(screen.getByRole("slider")).toBeDefined();
    });

    it("plays how far an idler slides in the view of it", () => {
        const place = {
            joint: 0,
            at: { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], origin: [0, 0, 0] }
        };
        const parts = geared.parts.map((each) =>
            each.id === "Idler" ? ({ ...each, place } as typeof each) : each
        );
        show([], undefined, { ...geared, parts });
        fireEvent.click(row("Idler"));
        const { nextElementSibling } = screen.getByText("Slides 0.60 in");
        fireEvent.click(nextElementSibling!);
        expect(screen.getByText(/Pick a movement/)).toBeDefined();
        expect(screen.getByRole("slider")).toBeDefined();
        expect(screen.queryByText("Slides 0.60 in")).toBeNull();
    });

    it("plays no longer than ten seconds, however many poses there are", () => {
        const { motion } = geared;
        const poses = Object.fromEntries(
            Array.from({ length: 30 }, (_, i) => [`Pose ${i}`, { Arm: i }])
        );
        const scene = { ...geared, motion: { ...motion, poses } };
        expect(playRunning(scene as unknown as AssemblyScene)?.seconds).toBe(
            10
        );
    });

    it("leaves a tensioner where it is as the rest runs", () => {
        const stops = playRunning(geared as AssemblyScene)?.stops;
        expect(stops?.map((stop) => Object.keys(stop))).toEqual([
            ["Arm"],
            ["Arm"]
        ]);
    });

    it("draws a part simply in low detail, and still hits its own triangles", async () => {
        const simplifier = (await loadSimplifier())!;
        const cylinder = new CylinderGeometry(0.02, 0.02, 0.1, 200, 20);
        const floats = (name: string) =>
            Float32Array.from(cylinder.getAttribute(name).array);
        const primitive = {
            color: [1, 0, 0],
            positions: floats("position"),
            normals: floats("normal"),
            indices: Uint32Array.from(cylinder.index!.array)
        };
        // A hole's edge, in 200 pieces that come one after another, then one apart from it
        const around = (i: number) => {
            const angle = (i / 200) * 2 * Math.PI;
            return [0.02 * Math.cos(angle), 0.05, 0.02 * Math.sin(angle)];
        };
        const circle = Array.from({ length: 200 }, (_, i) => [
            ...around(i),
            ...around((i + 1) % 200)
        ]).flat();
        const mesh = {
            primitives: [primitive, { ...primitive, color: [0, 0, 1, 0.5] }],
            edges: Float32Array.from([...circle, 0, 0, 0, 1, 0, 0]),
            metallic: 0
        };
        const { children } = buildSimplePart(mesh, simplifier);
        const [solid, clear] = children as SimpleMesh[];
        const whole = primitive.indices.length / 3;
        expect(solid.geometry.index!.count / 3).toBeLessThan(whole / 10);
        expect(clear.material.transparent).toBe(true);
        const edges = (children[2] as LineSegments).geometry;
        const pieces = edges.getAttribute("position");
        expect(pieces.count / 2).toBeLessThan(40);
        expect(pieces.count / 2).toBeGreaterThan(12);
        expect(Array.from(pieces.array.slice(-6))).toEqual([0, 0, 0, 1, 0, 0]);

        const ray = new Raycaster(new Vector3(1, 0, 0), new Vector3(-1, 0, 0));
        const [hit] = ray.intersectObject(solid.clone());
        expect(hit.point.x).toBeCloseTo(0.02, 5);
        expect(hit.object).toBeInstanceOf(SimpleMesh);
        expect(hit.faceIndex).toBeLessThan(whole);
        const [behind] = ray.intersectObject(clear);
        expect(behind.faceIndex).toBe(hit.faceIndex! + whole);
    });

    it("fades a part's edges only once it's drawn small", () => {
        const edges = new EdgesGeometry(new BoxGeometry(0.1, 0.1, 0.1));
        expect(edgeOpacity(edges, 0.1 / 20)).toBe(1);
        expect(edgeOpacity(edges, 0.1 / 2)).toBeLessThan(0.5);
    });

    it("draws less when it can't keep up, and doesn't go back to what was too much", () => {
        const picker = new DetailPicker("medium");
        let now = 0;
        const draw = (frames: number, took: number) => {
            for (let i = 0; i < frames; i++) picker.sees((now += took));
        };
        draw(40, 50);
        expect(picker.detail).toBe("low");
        draw(200, 16);
        expect(picker.detail).toBe("low");

        const quick = new DetailPicker("medium");
        for (let i = 0; i < 40; i++) quick.sees((now += 16));
        expect(quick.detail).toBe("high");
    });
});

describe("the plate review", () => {
    const placed = { start: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] };
    const plate = (id: string, entry: string, model: number) =>
        ({ id, entry, category: "plate", model, placed }) as ScenePart;
    const scene = {
        name: "Robot",
        units: "in",
        poses: ["start"],
        models: [0.3, 0.1].map((width) => ({
            name: "0.25 in aluminum plate",
            bounds: [
                [0, 0, 0],
                [width, 0.1, 0.00635]
            ]
        })),
        parts: [
            plate("Gusset", "Gusset", 1),
            plate("Arm/Side#1", "Arm/Side", 0),
            plate("Arm/Side#2", "Arm/Side", 0)
        ],
        assemblies: [],
        folders: []
    } as unknown as AssemblyScene;

    function Reviewed(props: {
        scene?: AssemblyScene;
        comments?: CommentStore;
    }) {
        return (
            <AssemblyViewer
                scene={props.scene ?? scene}
                file="robot.assembly.json"
                documents={[]}
                onOpen={vi.fn()}
                comments={props.comments}
            />
        );
    }
    const prompt = "What should change?";

    it("draws a plate that a motor turns without what turns it", () => {
        const spin = { train: 0, turns: 1, origin: [0, 0, 0], axis: [0, 0, 1] };
        const part = { ...scene.parts[1], spin, run: {}, place: {} };
        const [plate] = platesOf(scene);
        const alone = plateAlone(
            { ...scene, trains: [{}] },
            plate,
            part as unknown as ScenePart,
            "start"
        );
        expect(Object.keys(alone.parts[0]).sort()).toEqual([
            "category",
            "entry",
            "id",
            "model",
            "placed"
        ]);
    });

    it("goes through each different plate from the keyboard, commenting on all its copies", () => {
        const add = vi.fn(() => Promise.resolve());
        renderWithProviders(
            <Reviewed
                comments={{
                    comments: [],
                    add,
                    reply: vi.fn(),
                    pictureUrl: () => "",
                    canPropose: true
                }}
            />
        );
        fireEvent.click(rail("Plate review"));
        const review = within(screen.getByRole("tabpanel"));
        expect(review.getByText("Arm · 0.250 in · 2 copies")).toBeDefined();
        fireEvent.click(review.getByText("Side"));
        expect(review.getByText("1 of 2")).toBeDefined();

        const input = review.getByPlaceholderText(prompt);
        fireEvent.change(input, { target: { value: "Pocket it" } });
        fireEvent.keyDown(input, { key: "ArrowRight" });
        expect(review.getByText("1 of 2")).toBeDefined();
        fireEvent.keyDown(input, { key: "Enter" });
        expect(add).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({
                text: "Pocket it",
                type: "change",
                parts: ["Arm/Side"]
            })
        );
        expect(input).toHaveProperty("value", "");

        fireEvent.keyDown(input, { key: "Enter" });
        expect(review.getByText("2 of 2")).toBeDefined();
        fireEvent.keyDown(input, { key: "ArrowLeft" });
        expect(review.getByText("1 of 2")).toBeDefined();
        fireEvent.keyDown(input, { key: "Backspace" });
        expect(review.queryByPlaceholderText(prompt)).toBeNull();
        expect(review.getByText("Gusset")).toBeDefined();
        expect(add).toHaveBeenCalledOnce();
    });

    it("puts pocketed plates first, and leaves out the rest on the next visit too", () => {
        const lightened = {
            ...scene,
            models: scene.models.map((model, i) => ({
                ...model,
                plate: {
                    thickness: 6.35,
                    normal: [0, 0, 1],
                    area: 1000,
                    cutAway: i === 0 ? 0.4 : 0.05
                }
            }))
        } as AssemblyScene;
        const open = () => {
            renderWithProviders(<Reviewed scene={lightened} />);
            fireEvent.click(rail("Plate review"));
            return within(screen.getByRole("tabpanel"));
        };
        const review = open();
        const names = review.getAllByText(/^(Side|Gusset)$/);
        expect(names.map((name) => name.textContent)).toEqual([
            "Side",
            "Gusset"
        ]);
        fireEvent.click(review.getByLabelText("Hide unpocketed"));
        expect(review.queryByText("Gusset")).toBeNull();
        cleanup();

        const again = open();
        expect(again.queryByText("Gusset")).toBeNull();
        fireEvent.click(again.getByText("Side"));
        expect(again.getByText("1 of 1")).toBeDefined();
    });

    it("keeps what's written when it's left, or when it can't be saved", async () => {
        vi.spyOn(console, "error").mockImplementation(() => undefined);
        const add = vi.fn(() => Promise.reject(new Error("offline")));
        renderWithProviders(
            <Reviewed
                comments={{
                    comments: [],
                    add,
                    reply: vi.fn(),
                    pictureUrl: () => "",
                    canPropose: true
                }}
            />
        );
        fireEvent.click(rail("Plate review"));
        const review = within(screen.getByRole("tabpanel"));
        fireEvent.click(review.getByText("Side"));
        const write = () => review.getByPlaceholderText(prompt);
        fireEvent.change(write(), { target: { value: "Pocket it" } });
        fireEvent.keyDown(write(), { key: "Escape" });
        fireEvent.click(review.getByText("Side"));
        expect(write()).toHaveProperty("value", "Pocket it");

        // Sent, and on to the next before it fails
        fireEvent.keyDown(write(), { key: "Enter" });
        fireEvent.keyDown(write(), { key: "Enter" });
        await waitFor(() => expect(console.error).toHaveBeenCalled());
        expect(write()).toHaveProperty("value", "");
        fireEvent.keyDown(write(), { key: "ArrowLeft" });
        expect(write()).toHaveProperty("value", "Pocket it");
    });
});
