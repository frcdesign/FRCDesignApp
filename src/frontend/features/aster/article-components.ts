import type {
    ArticleLabel,
    ArticleSection
} from "../../../../skill/src/assembly/articles.ts";

/** A part that articles name, shown on a card where one does. */
export interface ArticleComponent {
    /** Its part in `articles/models/component-lessons`, which its picture is drawn from. */
    id: string;
    title: string;
    text: string;
    /** What articles call it, in lowercase, without an "s". */
    names: string[];
}

const component = (
    id: string,
    text: string,
    names: string[] = [id.toLowerCase()],
    title = id
): ArticleComponent => ({ id, title, text, names });

export const ARTICLE_COMPONENTS: readonly ArticleComponent[] = [
    component(
        "Bearing",
        "Lets a shaft turn with little drag, on balls between an inner and an outer ring. A flange stops it from going through its hole."
    ),
    component(
        "Bushing",
        "A plain sleeve that a shaft slides in, with no balls. Smaller and cheaper than a bearing, for slow turning."
    ),
    component(
        "E Clip",
        "Snaps into a groove from the side of a shaft, so nothing slides past.",
        ["e-clip"],
        "E-clip"
    ),
    component(
        "Snap Ring",
        "Goes over the end of a shaft and springs into a groove, so nothing slides past.",
        ["snap ring", "retaining ring"]
    ),
    component(
        "Shaft Collar",
        "Clamps anywhere along a shaft, so nothing slides past. Needs no groove.",
        ["shaft collar", "clamping collar", "collar"]
    ),
    component(
        "Hub",
        "Fits a shaft, with a flange to bolt a plate, gear or sprocket to, so they turn together.",
        ["motionx hub", "hub"]
    ),
    component(
        "Spacer",
        "A short tube on a shaft or screw that keeps two parts a set distance apart."
    ),
    component(
        "Standoff",
        "A bar with a thread in each end that holds two plates a set distance apart."
    ),
    component(
        "Bearing Hat",
        "A small plate screwed over a bearing, so the bearing can't come out of its hole.",
        ["bearing hat", "bearing retainer", "retention plate"]
    ),
    component(
        "Bearing Block",
        "Holds the bearings that roll along a tube, to guide an elevator's stages."
    ),
    component(
        "Rivet",
        "Joins thin parts from one side, with no nut. Has to be drilled out to come off."
    ),
    component(
        "Rivet Nut",
        "Squeezes into a hole in a thin plate or tube, to give it a strong thread.",
        ["rivet nut", "rivnut"]
    ),
    component(
        "Heat Set Insert",
        "A metal thread melted into a print with a soldering iron.",
        ["heat-set insert", "heat set insert"],
        "Heat-set insert"
    ),
    component(
        "Lock Nut",
        "A nut with a nylon ring that grips the screw, so shaking doesn't loosen it.",
        ["lock nut", "nylock nut", "nylock"]
    ),
    component(
        "Square Nut",
        "Slides into a slot in a print. Its flat sides can't turn as easily as a hex nut's."
    ),
    component(
        "Washer",
        "Spreads a screw's load, or covers a hole that its head would go through."
    ),
    component(
        "Shoulder Screw",
        "A screw with a smooth, exact shank below the head, for something to turn on.",
        ["shoulder screw", "shoulder bolt"]
    ),
    component(
        "Cam Follower",
        "A small roller bearing already on a screw, to roll along a tube or a slot."
    ),
    component(
        "Gusset",
        "A flat plate across a joint that holds two tubes together at an angle."
    ),
    component(
        "Tube Plug",
        "Fits inside the end of a tube, to give screws something to thread into."
    ),
    component(
        "Tube Nut",
        "A long threaded plug for the end of a round tube, so a screw can hold it.",
        ["tube nut"]
    ),
    component(
        "Crush Block",
        "Fills a tube where a bolt goes through, so tightening doesn't squash it."
    ),
    component(
        "Compliant Wheel",
        "A soft wheel that squashes against a game piece, to grip shapes that vary.",
        ["compliant wheel", "flex wheel"]
    ),
    component(
        "Pulley",
        "A wheel with teeth for a timing belt. Flanges on its sides keep the belt on."
    ),
    component(
        "Sprocket",
        "A wheel with teeth that fit between a chain's links."
    ),
    component(
        "Turnbuckle",
        "Joins two ends of a chain, and gets shorter as it's turned to take up slack."
    ),
    component(
        "Hex Shaft",
        "A six-sided shaft, usually 1/2 in across, that turns whatever has the same hole."
    ),
    component(
        "HXL",
        "A hollow aluminum hex shaft, 1-1/8 in across. Much harder to bend or twist than 1/2 in hex.",
        ["hxl"]
    ),
    component(
        "MAXSpline",
        "REV's hollow aluminum shaft, 1-3/8 in across, with splines for its hubs and gears.",
        ["maxspline"]
    ),
    component(
        "Constant Force Spring",
        "A rolled strip of steel that pulls about as hard however far it's out."
    ),
    component(
        "Encoder",
        "Measures how far a shaft has turned, or which way it's facing."
    )
];

const BY_NAME = new Map(
    ARTICLE_COMPONENTS.flatMap((each) =>
        each.names.map((name) => [name, each] as const)
    )
);

const NAMED = naming([...BY_NAME.keys()]);

/** Finds any of some names, one or many of what they name. */
function naming(names: string[]): RegExp {
    const any = names
        // The longest first, since a rivet nut is no rivet
        .sort((a, b) => b.length - a.length)
        .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|");
    return new RegExp(`(?<![\\w-])(${any})(?:e?s)?(?![\\w-])`, "gi");
}

const LINK_OR_CODE = /\[[^\]]+\]\([^)]+\)|`[^`]+`/g;

export interface Mention {
    component: ArticleComponent;
    start: number;
    end: number;
}

/** Words for what an example's label picks out. */
export interface LabelMention {
    label: ArticleLabel;
    start: number;
    end: number;
}

/** Those that name an example's labels too, each time. They come before a component's card. */
export function withLabels(
    text: string,
    mentions: Mention[],
    labels: ArticleLabel[]
): (Mention | LabelMention)[] {
    const byName = new Map(
        labels.flatMap((label) =>
            [label.name.replace(/s$/, ""), ...(label.names ?? [])].map(
                (name) => [name.toLowerCase(), label] as const
            )
        )
    );
    if (!byName.size) return mentions;
    const plain = blankLinks(text);
    const found = [...plain.matchAll(naming([...byName.keys()]))].map(
        ({ 0: words, 1: name, index }): LabelMention => ({
            label: byName.get(name.toLowerCase())!,
            start: index,
            end: index + words.length
        })
    );
    const left = mentions.filter(({ start, end }) =>
        found.every((each) => end <= each.start || start >= each.end)
    );
    return [...left, ...found].sort((a, b) => a.start - b.start);
}

function blankLinks(text: string): string {
    return text.replace(LINK_OR_CODE, (link) => " ".repeat(link.length));
}

/** Where a section first names each component, by the text that does. A link stays only a link. */
export function mentionsIn(section: ArticleSection): Map<string, Mention[]> {
    const {
        text,
        points = [],
        alerts = [],
        ways = [],
        examples = []
    } = section;
    const texts = [
        ...text,
        ...ways.flatMap(
            ({ title, text = "", goodFor = "", costs = "", examples = [] }) => [
                title,
                text,
                goodFor,
                costs,
                ...examples.map(({ text }) => text)
            ]
        ),
        ...points,
        ...alerts.map(({ text }) => text),
        ...examples.map(({ text }) => text)
    ];
    const seen = new Set<ArticleComponent>();
    const mentions = new Map<string, Mention[]>();
    for (const each of texts) {
        const plain = blankLinks(each);
        const found: Mention[] = [];
        for (const { 0: words, 1: name, index } of plain.matchAll(NAMED)) {
            const component = BY_NAME.get(name.toLowerCase())!;
            if (seen.has(component)) continue;
            seen.add(component);
            found.push({ component, start: index, end: index + words.length });
        }
        if (found.length) mentions.set(each, found);
    }
    return mentions;
}
