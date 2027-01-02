/** Ways to build parts of a robot, with real ones that did. A leaf: the app, the viewer and the command read it. */
import { ARTICLE_FILES } from "./articles.gen.ts";
import type { Vec3 } from "./frames.ts";
import type { ArticlePart, CheckId } from "./report.ts";
import type { TopicId } from "./topics.ts";
import type { ViewId } from "./view-ids.ts";

/** A topic, or a library robot. */
export type ArticleId =
    | TopicId
    | "2056-2025"
    | "2910-2025"
    | "chill-out-2025"
    | "citrus-2022"
    | "citrus-2023"
    | "hawaiian-kids-2026";

/** Models drawn for an article, in `articles/models/`. They're no robots, so no list has them. */
export const LESSON_IDS: readonly string[] = [
    "plate-lessons",
    "shaft-lessons",
    "block-lessons",
    "frame-lessons",
    "drive-lessons",
    "pivot-lessons",
    "intake-lessons",
    "component-lessons",
    "way-lessons",
    "reefscape-lessons",
    "climb-lessons"
];

/** `articles/ID.json`, or one published in the app since. */
export interface Article {
    /** One published in the app is shown in place of the file's once its number is higher. */
    version: number;
    title: string;
    /** What it's about, and the choice in it. */
    intro: string;
    /** What its thumbnail is of, in place of its first example. */
    picture?: ArticlePicture;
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
    /** More paragraphs, short enough to stand alone. */
    points?: string[];
    alerts?: ArticleAlert[];
    examples?: ArticleExample[];
}

export const VERDICTS = ["do", "dont", "maybe"] as const;

export type Verdict = (typeof VERDICTS)[number];

export const ALERT_SEVERITIES = ["info", "warning", "error"] as const;

export const DRAWINGS = ["plate"] as const;

/** What few would guess, and that costs them something. Its title says what. */
export interface ArticleAlert {
    severity: (typeof ALERT_SEVERITIES)[number];
    title: string;
    text: string;
}

export interface ArticleWay {
    title: string;
    /** What it is, where its title doesn't say. */
    text?: string;
    /** Its pros. Left out, as its cons are, where there's nothing real to say. */
    goodFor?: string;
    costs?: string;
    /** Robots built this way. */
    examples?: ArticleExample[];
}

/** What one robot did, apart from what's true of any. */
export interface ArticleExample {
    /** What it shows, such as `Polycarbonate intake plates`. */
    title: string;
    /** Whose it is, under the title: a team and year as `FRC 1678, 2023`, or an example robot's name. */
    source?: string;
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
    /** A drawing of ours to play, in place of a model: a plate, a step at a time. */
    drawing?: (typeof DRAWINGS)[number];
    /** What sorts of parts are picked out, each in its own color with its name beside it. */
    labels?: ArticleLabel[];
    /** What's drawn around its parts. With this or `held`, the rest of the assembly isn't, so none shows its parts alone. */
    around?: string[];
    /** What's drawn with them see-through, such as a plate in front of them. */
    faint?: string[];
    /** Whether the rest of its mechanism is see-through too. It's drawn as it is without, where it's not in the way. */
    isAlone?: boolean;
    /** How near a ghost is to what's drawn as it is, in millimeters, or `all` for the whole assembly. 4 in without. */
    ghostsWithin?: number | "all";
    /** What its parts are for, such as a battery, which can be hidden to see them alone. Several are drawn one at a time, such as game pieces. */
    held?: ArticleHeld | ArticleHeld[];
    /** The one movement it plays, by its id, or `all`. It holds still without, as most should. */
    moves?: string;
    /** Which side it's seen from, in its assembly's axes: `[0, -1, 0]` is its front. Chosen for it without. */
    from?: Vec3;
    links?: ArticleLink[];
}

/** An example that's only seen. */
export type ArticlePicture = Pick<
    ArticleExample,
    "around" | "faint" | "held" | "from"
> & {
    model: NonNullable<ArticleExample["model"]>;
    /** Whether its parts are picked out in color, as on the page. */
    isHighlighted?: boolean;
};

export interface ArticleLabel {
    name: string;
    /** What else its example's words call them, without an "s". */
    names?: string[];
    /** Of the model's own `parts`. */
    parts: string[];
}

export interface ArticleHeld {
    name: string;
    parts: string[];
}

export interface ArticleLink {
    title: string;
    url: string;
}

/** Those built in. An article takes the place of its topic's guide. */
export const ARTICLES = ARTICLE_FILES as unknown as Partial<
    Record<ArticleId, Article>
>;

/** What each check of ours is about. */
const FOR_CHECK: Partial<Record<CheckId, ArticlePart>> = {
    "arm-drive": "arm-pivot#ways",
    "arm-encoder": "arm-pivot#sensing",
    balance: "architecture#check",
    "bearing-fit": "fits#bearings",
    "bearing-retention": "shafts#bearings",
    "bushing-speed": "shafts#bushings",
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
    "piece-path": "architecture#check",
    "piece-squeeze": "wheels#squeeze",
    "plate-dips": "plates#outline",
    "plate-flimsy": "plates#solid",
    "plate-pockets": "plates#ribs",
    "plate-rib": "plates#ribs",
    "plate-round": "plates#outline",
    "plate-size": "plates#outline",
    "plate-tube": "plates#outline",
    "print-bore": "prints#shafts",
    "print-gearbox": "prints#what",
    "print-teeth": "prints#shafts",
    "rope-length": "elevator#tension",
    "screw-alone": "servicing#joining",
    "screw-overhang": "shafts#support",
    "slide-overlap": "elevator#even",
    "unused-travel": "elevator#even",
    "shaft-overhang": "shafts#support",
    "shaft-slide": "shafts#ends",
    "shaft-strength": "arm-pivot#across",
    "shaft-support": "shafts#support",
    stage: "architecture#check",
    "sharp-corner": "plates#cutting",
    "small-pocket": "plates#cutting",
    "strip-thread": "frames#threads",
    "tapped-plate": "servicing#joining",
    "tensioner-place": "belts-and-chain#slack",
    "thin-jackshaft": "arm-pivot#across",
    "tool-access": "servicing#reach",
    "tube-length": "frames#joints",
    "tube-plug": "frames#joints",
    "uneven-pair": "plates#repeat",
    "uneven-shaft": "plates#repeat",
    "uneven-sides": "plates#repeat",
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

/** What comes before an article's sections, as a comment on it names it. */
export const INTRO_ID = "intro";

/** What of an article can be commented on, as files are of a robot. */
/** The page that lists the articles, which is commented on as its introduction. */
export const FRONT_PAGE = "wiki";

export function commentableIn(
    topic: string,
    { sections }: Pick<Article, "sections">
): { file: string }[] {
    return [INTRO_ID, ...sections.map(({ id }) => id)].map((id) => ({
        file: `${topic}#${id}`
    }));
}

export function articlePath(topic: string, section?: string): string {
    return `/aster/articles/${topic}${section ? `#${section}` : ""}`;
}
