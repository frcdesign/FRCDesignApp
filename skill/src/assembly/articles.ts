/** Ways to build parts of a robot, with real ones that did. A leaf: the app, the viewer and the command read it. */
import margie from "../../../articles/citrus-2022.json" with { type: "json" };
import tumbler from "../../../articles/citrus-2023.json" with { type: "json" };
import subZero from "../../../articles/chill-out-2025.json" with { type: "json" };
import spectre from "../../../articles/2910-2025.json" with { type: "json" };
import architecture from "../../../articles/architecture.json" with { type: "json" };
import armPivot from "../../../articles/arm-pivot.json" with { type: "json" };
import beltsAndChain from "../../../articles/belts-and-chain.json" with { type: "json" };
import elevator from "../../../articles/elevator.json" with { type: "json" };
import fits from "../../../articles/fits.json" with { type: "json" };
import frames from "../../../articles/frames.json" with { type: "json" };
import gearbox from "../../../articles/gearbox.json" with { type: "json" };
import intake from "../../../articles/intake.json" with { type: "json" };
import manufacturing from "../../../articles/manufacturing.json" with { type: "json" };
import materials from "../../../articles/materials.json" with { type: "json" };
import pivotHubs from "../../../articles/pivot-hubs.json" with { type: "json" };
import plates from "../../../articles/plates.json" with { type: "json" };
import prints from "../../../articles/prints.json" with { type: "json" };
import servicing from "../../../articles/servicing.json" with { type: "json" };
import shafts from "../../../articles/shafts.json" with { type: "json" };
import wheels from "../../../articles/wheels.json" with { type: "json" };
import type { Vec3 } from "./frames.ts";
import type { ArticlePart, CheckId } from "./report.ts";
import type { TopicId } from "./topics.ts";
import type { ViewId } from "./view-ids.ts";

/** A topic, or a library robot. */
export type ArticleId =
    | TopicId
    | "2910-2025"
    | "chill-out-2025"
    | "citrus-2022"
    | "citrus-2023";

/** Models drawn for an article, in `articles/models/`. They're no robots, so no list has them. */
export const LESSON_IDS: readonly string[] = [
    "plate-lessons",
    "shaft-lessons",
    "block-lessons",
    "frame-lessons",
    "drive-lessons",
    "pivot-lessons"
];

/** `articles/ID.json`, or one published in the app since. */
export interface Article {
    /** One published in the app is shown in place of the file's once its number is higher. */
    version: number;
    title: string;
    /** What it's about, and the choice in it. */
    intro: string;
    sections: ArticleSection[];
    /** Where others go deeper. */
    links: ArticleLink[];
}

/** Text can hold `[words](url)`. */
export interface ArticleSection {
    /** In urls, and named by checks, so one is never renamed. */
    id: string;
    title: string;
    /** In paragraphs. A finding quotes the first. */
    text: string[];
    /** What there is to choose from. */
    ways?: ArticleWay[];
    points?: string[];
    /** Shown in a frame for each verdict. */
    rules?: ArticleRule[];
    examples?: ArticleExample[];
}

export const VERDICTS = ["do", "dont", "maybe"] as const;

export type Verdict = (typeof VERDICTS)[number];

/** Its frame says "Do" or "Don't", so its text doesn't. */
export interface ArticleRule {
    verdict: Verdict;
    text: string;
}

export interface ArticleWay {
    title: string;
    goodFor: string;
    costs: string;
}

/** What one robot did, apart from what's true of any. */
export interface ArticleExample {
    title: string;
    text: string;
    /** Whether to copy it. Those with one that come after each other are side by side. */
    verdict?: Verdict;
    /** An example or library robot to draw, with one assembly's parts picked out, or a view of it. */
    model?: {
        robot: string;
        file?: string;
        parts?: string[];
        view?: ViewId;
        /** The pose it's drawn in, by its name. Its first one without. */
        pose?: string;
    };
    /** What's drawn around its parts. With this or `held`, the rest of the assembly isn't, so none shows its parts alone. */
    around?: string[];
    /** What's drawn with them see-through, such as a plate in front of them. */
    faint?: string[];
    /** What its parts are for, such as a battery, which can be hidden to see them alone. */
    held?: { name: string; parts: string[] };
    /** The one movement it plays, by its id, or `all`. It holds still without, as most should. */
    moves?: string;
    /** Which side it's seen from, in its assembly's axes: `[0, -1, 0]` is its front. Chosen for it without. */
    from?: Vec3;
    links?: ArticleLink[];
}

export interface ArticleLink {
    title: string;
    url: string;
}

/** Those built in. An article takes the place of its topic's guide. */
export const ARTICLES: Partial<Record<ArticleId, Article>> = {
    architecture: architecture as Article,
    "arm-pivot": armPivot as Article,
    elevator: elevator as Article,
    "belts-and-chain": beltsAndChain as Article,
    gearbox: gearbox as Article,
    intake: intake as Article,
    "pivot-hubs": pivotHubs as Article,
    wheels: wheels as Article,
    manufacturing,
    frames: frames as Article,
    plates: plates as Article,
    prints,
    fits,
    servicing,
    shafts: shafts as Article,
    materials,
    "chill-out-2025": subZero as Article,
    "2910-2025": spectre as Article,
    "citrus-2023": tumbler as Article,
    "citrus-2022": margie
};

/** What each check of ours is about. */
const FOR_CHECK: Partial<Record<CheckId, ArticlePart>> = {
    "arm-drive": "arm-pivot#ways",
    "arm-encoder": "arm-pivot#sensing",
    "bearing-fit": "fits#bearings",
    "bearing-retention": "shafts#bearings",
    "bushing-speed": "shafts#bearings",
    "chain-run": "belts-and-chain#slack",
    "crush-block": "frames#crushing",
    "custom-tube": "frames#tube",
    "energy-chain": "servicing#wires",
    "hole-size": "fits#holes",
    lookalike: "servicing#wrong-way",
    "loose-part": "servicing#joining",
    "loose-plug": "frames#joints",
    "motor-load": "arm-pivot#holding",
    "on-the-way": "architecture#check",
    "plate-dips": "plates#outline",
    "plate-flimsy": "plates#solid",
    "plate-pockets": "plates#ribs",
    "plate-rib": "plates#ribs",
    "plate-round": "plates#outline",
    "plate-size": "plates#outline",
    "print-bore": "prints#shafts",
    "print-gearbox": "prints#what",
    "print-teeth": "prints#shafts",
    "rope-length": "elevator#tension",
    "screw-alone": "servicing#joining",
    "screw-overhang": "shafts#bearings",
    "shaft-overhang": "shafts#bearings",
    "shaft-slide": "shafts#ends",
    "shaft-strength": "arm-pivot#across",
    "shaft-support": "shafts#bearings",
    stage: "architecture#check",
    "sharp-corner": "manufacturing#plates",
    "small-pocket": "manufacturing#plates",
    "strip-thread": "frames#threads",
    "tapped-plate": "servicing#joining",
    "tensioner-place": "belts-and-chain#slack",
    "thin-jackshaft": "arm-pivot#across",
    "tool-access": "servicing#reach",
    "tube-length": "frames#joints",
    "tube-plug": "frames#joints",
    "uneven-pair": "manufacturing#repeat",
    "uneven-shaft": "manufacturing#repeat",
    "uneven-sides": "manufacturing#repeat",
    "wire-room": "servicing#wires",
    "wrong-way": "servicing#wrong-way"
};

export interface Excerpt {
    topic: ArticleId;
    article: Article;
    section: ArticleSection;
}

export function articleFor(check: CheckId): ArticlePart | undefined {
    return FOR_CHECK[check];
}

/** None for a part that an older report names and we no longer have. */
export function excerptOf(part: ArticlePart): Excerpt | undefined {
    const [topic, id] = part.split("#") as [ArticleId, string];
    const article = ARTICLES[topic];
    const section = article?.sections.find((each) => each.id === id);
    return article && section && { topic, article, section };
}

export function articlePath(topic: string, section?: string): string {
    return `/aster/articles/${topic}${section ? `#${section}` : ""}`;
}
