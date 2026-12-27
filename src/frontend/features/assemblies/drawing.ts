import type { CommentView } from "../../../../skill/src/assembly/comment.ts";

export type Point = [number, number];

/** Something drawn on a screenshot, in its pixels as it was on screen. */
export type Shape = {
    color: string;
    /** How big its lines and text are, less where it was drawn zoomed in. 1 without. */
    size?: number;
} & (
    | { kind: "pen"; points: Point[] }
    | { kind: "line" | "arrow" | "box" | "circle"; from: Point; to: Point }
    | { kind: "text"; at: Point; text: string }
);
export type Tool = Shape["kind"];

/** The model as it was when someone took a picture of it. */
export interface Screenshot {
    picture: HTMLCanvasElement;
    /** How big it was on screen, in pixels. */
    width: number;
    height: number;
    view: CommentView;
    pose: string;
    /** How far it was dragged from that pose. */
    moved?: Readonly<Record<string, number>>;
    /** The part seen at a point. */
    partAt: (x: number, y: number) => string | undefined;
}

/** Read against metal and plastic, light or dark. */
export const DRAWING_COLORS = ["#e03131", "#f08c00", "#2f9e44", "#1971c2"];
export const TEXT_SIZE = 24;
const LINE_WIDTH = 4;
const HEAD = 18;
/** How far apart the points tried for parts are, in pixels. */
const STEP = 4;

/** Draws shapes, with a context whose units are the screenshot's pixels. */
export function paint(
    context: CanvasRenderingContext2D,
    shapes: readonly Shape[]
): void {
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const shape of shapes) {
        const { size = 1 } = shape;
        context.strokeStyle = shape.color;
        context.fillStyle = shape.color;
        context.lineWidth = LINE_WIDTH * size;
        context.beginPath();
        switch (shape.kind) {
            case "pen":
                for (const [x, y] of shape.points) context.lineTo(x, y);
                context.stroke();
                break;
            case "line":
                context.moveTo(...shape.from);
                context.lineTo(...shape.to);
                context.stroke();
                break;
            case "arrow": {
                const [x, y] = shape.to;
                const angle = Math.atan2(y - shape.from[1], x - shape.from[0]);
                context.moveTo(...shape.from);
                context.lineTo(x, y);
                for (const side of [-0.5, 0.5]) {
                    context.moveTo(x, y);
                    context.lineTo(
                        x - HEAD * size * Math.cos(angle + side),
                        y - HEAD * size * Math.sin(angle + side)
                    );
                }
                context.stroke();
                break;
            }
            case "box": {
                const [left, top, right, bottom] = boundsOf(shape);
                context.strokeRect(left, top, right - left, bottom - top);
                break;
            }
            case "circle": {
                const [left, top, right, bottom] = boundsOf(shape);
                context.ellipse(
                    (left + right) / 2,
                    (top + bottom) / 2,
                    (right - left) / 2,
                    (bottom - top) / 2,
                    0,
                    0,
                    Math.PI * 2
                );
                context.stroke();
                break;
            }
            case "text":
                context.font = `600 ${TEXT_SIZE * size}px system-ui, sans-serif`;
                context.textBaseline = "middle";
                context.strokeStyle = "white";
                context.strokeText(shape.text, ...shape.at);
                context.fillText(shape.text, ...shape.at);
                break;
        }
    }
}

/** Draws a screenshot and what's on it over a canvas of the picture's own size. */
export function paintOver(
    canvas: HTMLCanvasElement,
    { picture, width }: Screenshot,
    shapes: readonly Shape[]
): void {
    canvas.width = picture.width;
    canvas.height = picture.height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(picture, 0, 0);
    const scale = picture.width / width;
    context.scale(scale, scale);
    paint(context, shapes);
}

/** The parts behind what's drawn: what an arrow or a line points at, and what's mostly within the rest. */
export function partsUnder(
    shapes: readonly Shape[],
    screenshot: Screenshot
): string[] {
    const { width, height, partAt } = screenshot;
    const seen: { id: string; x: number; y: number }[] = [];
    const totals = new Map<string, number>();
    for (let x = STEP / 2; x < width; x += STEP) {
        for (let y = STEP / 2; y < height; y += STEP) {
            const id = partAt(x, y);
            if (id === undefined) continue;
            seen.push({ id, x, y });
            totals.set(id, (totals.get(id) ?? 0) + 1);
        }
    }

    const within = (isIn: (x: number, y: number) => boolean) => {
        const counts = new Map<string, number>();
        for (const { id, x, y } of seen) {
            if (isIn(x, y)) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        const ids = [...counts.keys()].sort(
            (a, b) => counts.get(b)! - counts.get(a)!
        );
        // What's behind the parts someone circles reaches far past the circle
        const mostly = ids.filter(
            (id) => counts.get(id)! * 2 > totals.get(id)!
        );
        return mostly.length ? mostly : ids.slice(0, 1);
    };
    const at = (...points: Point[]) =>
        points.flatMap((point) => partAt(...point) ?? []).slice(0, 1);

    return [
        ...new Set(
            shapes.flatMap((shape) => {
                switch (shape.kind) {
                    case "pen": {
                        const { points } = shape;
                        return isClosed(points)
                            ? within((x, y) => isInside(points, x, y))
                            : at(points.at(-1)!, points[0]);
                    }
                    case "line":
                        return [...at(shape.from), ...at(shape.to)];
                    case "arrow":
                        return at(shape.to);
                    case "box": {
                        const [left, top, right, bottom] = boundsOf(shape);
                        return within(
                            (x, y) =>
                                x > left && x < right && y > top && y < bottom
                        );
                    }
                    case "circle": {
                        const [left, top, right, bottom] = boundsOf(shape);
                        const across = (right - left) / 2;
                        const down = (bottom - top) / 2;
                        return within(
                            (x, y) =>
                                Math.hypot(
                                    (x - left - across) / across,
                                    (y - top - down) / down
                                ) < 1
                        );
                    }
                    case "text":
                        return [];
                }
            })
        )
    ];
}

function boundsOf({ from, to }: { from: Point; to: Point }) {
    return [
        Math.min(from[0], to[0]),
        Math.min(from[1], to[1]),
        Math.max(from[0], to[0]),
        Math.max(from[1], to[1])
    ];
}

/** Whether a line goes around something, near enough. */
function isClosed(points: Point[]): boolean {
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const across = Math.hypot(
        Math.max(...xs) - Math.min(...xs),
        Math.max(...ys) - Math.min(...ys)
    );
    const [first, last] = [points[0], points.at(-1)!];
    return Math.hypot(first[0] - last[0], first[1] - last[1]) < across * 0.4;
}

/** Whether a point is within a line, its ends joined. */
function isInside(points: Point[], x: number, y: number): boolean {
    let isIn = false;
    points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        const isAcross = ay > y !== by > y;
        if (isAcross && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
            isIn = !isIn;
        }
    });
    return isIn;
}

/** How a picture is zoomed: how much, and where its corner is then, in pixels of the frame it's seen through. */
export interface Zoom {
    scale: number;
    x: number;
    y: number;
}

export const NOT_ZOOMED: Zoom = { scale: 1, x: 0, y: 0 };
const MOST_ZOOM = 16;

/** Zooms by a factor, keeping what's at a point of the frame there. */
export function zoomAt(
    { scale, x, y }: Zoom,
    factor: number,
    at: Point,
    frame: Point
): Zoom {
    const next = Math.min(MOST_ZOOM, Math.max(1, scale * factor));
    const by = next / scale;
    return inFrame(
        {
            scale: next,
            x: at[0] - (at[0] - x) * by,
            y: at[1] - (at[1] - y) * by
        },
        frame
    );
}

export function panBy(zoom: Zoom, [dx, dy]: Point, frame: Point): Zoom {
    return inFrame({ ...zoom, x: zoom.x + dx, y: zoom.y + dy }, frame);
}

/** Moved as little as it takes to leave no gap beside the picture. */
function inFrame({ scale, x, y }: Zoom, [width, height]: Point): Zoom {
    const within = (at: number, size: number) =>
        Math.min(0, Math.max(size * (1 - scale), at));
    return { scale, x: within(x, width), y: within(y, height) };
}
