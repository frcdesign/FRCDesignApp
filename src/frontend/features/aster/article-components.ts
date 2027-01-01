import type {
    ArticleLabel,
    ArticleSection
} from "../../../../skill/src/assembly/articles.ts";

/** A part that articles name, shown on a card where one does. */
export interface ArticleComponent {
    /** Its part in `articles/models/component-lessons`, unless `parts` lists others. */
    id: string;
    parts?: string[];
    title: string;
    text: string;
    /** What articles call it, in lowercase, without an "s". */
    names: string[];
}

const component = (
    id: string,
    text: string,
    names: string[] = [id.toLowerCase()],
    title = id,
    parts?: string[]
): ArticleComponent => ({ id, parts, title, text, names });

/** For somebody new to FRC, so each says what it is first. */
export const ARTICLE_COMPONENTS: readonly ArticleComponent[] = [
    component(
        "Screw",
        "Clamps parts together, through a hole into a nut or a threaded part. Also called a bolt. FRC robots mostly use two sizes: #10-32 (about 3/16 in thick, 32 threads per inch) for most joints, and 1/4-20 (1/4 in thick, 20 threads per inch) where the load is high.",
        ["screw", "bolt", "#10-32", "10-32", "1/4-20"],
        undefined,
        ["Screw", "Small Screw"]
    ),
    component(
        "Nut",
        "Threads onto the end of a screw, to clamp what's between them. Use lock nuts on a robot, as shaking loosens plain ones.",
        ["nut", "hex nut"]
    ),
    component(
        "Lock Nut",
        "A nut with a nylon ring inside that grips the screw. Vibration would shake a plain nut off, so robots use these nearly everywhere.",
        ["lock nut", "locknut", "nylock nut", "nylock"],
        "Lock nut"
    ),
    component(
        "Square Nut",
        "A nut that slides into a slot in a 3D print. Its flat sides can't turn as easily as a hex nut's."
    ),
    component(
        "Washer",
        "A flat ring under a screw's head or a nut. Spreads the load, or covers a hole that the head would go through."
    ),
    component(
        "Shoulder Screw",
        "A screw with a smooth, exact shank below the head, for something to turn on.",
        ["shoulder screw", "shoulder bolt"]
    ),
    component(
        "Rivet",
        "A pin that joins thin parts from one side, with no nut. Has to be drilled out to come off."
    ),
    component(
        "Rivet Nut",
        "A threaded sleeve that squeezes into a hole in a thin plate or tube, so a screw has something to thread into.",
        ["rivet nut", "rivnut"]
    ),
    component(
        "Heat Set Insert",
        "A metal thread that's melted into a 3D print with a soldering iron, so a screw can hold in plastic.",
        ["heat-set insert", "heat set insert"],
        "Heat-set insert"
    ),
    component(
        "Tap",
        "A tool that cuts threads into a hole, so a screw can go straight into the part. Turned by hand or with a drill, in a hole a little smaller than the screw.",
        ["tap", "tapped hole"]
    ),
    component(
        "Reamer",
        "A tool that shaves a drilled hole to an exact, round size. Drill a little small first, then ream it, for a hole that a bearing or a pin presses into.",
        ["reamer", "ream"]
    ),
    component(
        "Shim",
        "A thin ring that fills a small gap, so parts on a shaft don't slide. Thinner than a washer, and sold by exact thickness."
    ),
    component(
        "Standoff",
        "A bar with a thread in each end that holds two plates a set distance apart."
    ),
    component(
        "Spacer",
        "A short tube on a shaft or screw that keeps two parts a set distance apart."
    ),
    component(
        "Bearing",
        "Two rings with balls between them, so a shaft can turn with very little drag. Sits in a hole in a plate or tube.",
        ["bearing", "ball bearing"]
    ),
    component(
        "Bushing",
        "A plain sleeve that a shaft slides in, with no balls. Smaller and cheaper than a bearing, for things that turn slowly."
    ),
    component(
        "Flange",
        "A wider rim at one end of a part. On a bearing, the flange stops the bearing from going through its hole. On a pulley, flanges keep the belt on.",
        undefined,
        undefined,
        ["Bearing"]
    ),
    component(
        "Bearing Hat",
        "A small plate screwed over a bearing, so the bearing can't come out of its hole.",
        ["bearing hat", "bearing retainer", "retention plate"],
        "Bearing hat"
    ),
    component(
        "Bearing Block",
        "A block with bearings that roll along a tube, to guide an elevator's stages.",
        undefined,
        "Bearing block"
    ),
    component(
        "Cam Follower",
        "A small roller bearing already on a screw, to roll along a tube or in a slot.",
        undefined,
        "Cam follower"
    ),
    component(
        "Shaft",
        "A bar that wheels, gears or an arm turn with, or turn on. Most FRC shafts are hex, so that parts can't slip around them.",
        ["shaft", "axle"]
    ),
    component(
        "Hex Shaft",
        "A six-sided shaft, usually 1/2 in across. Whatever has a hex hole slides on and turns with the shaft.",
        ["hex shaft", "1/2 in hex"],
        "Hex shaft"
    ),
    component(
        "Rounded Hex",
        "A 1/2 in hex shaft with its corners rounded off, so it also fits round bearings. Often called Thunderhex.",
        ["rounded hex", "thunderhex"],
        "Rounded hex shaft"
    ),
    component(
        "HXL",
        "WCP's hollow aluminum hex shaft, 1-1/8 in across. Much harder to bend or twist than 1/2 in hex."
    ),
    component(
        "MAXSpline",
        "REV's hollow aluminum shaft, 1-3/8 in across, with ridges along it that hubs and gears grip."
    ),
    component(
        "Shaft Collar",
        "A ring that clamps anywhere along a shaft, so nothing slides past. Needs no groove.",
        ["shaft collar", "clamping collar", "collar"],
        "Shaft collar"
    ),
    component(
        "E Clip",
        "A flat clip that snaps into a groove from the side of a shaft, so nothing slides past.",
        ["e-clip"],
        "E-clip"
    ),
    component(
        "Snap Ring",
        "A springy ring that goes over the end of a shaft and into a groove, so nothing slides past.",
        ["snap ring", "retaining ring"],
        "Snap ring"
    ),
    component(
        "Hub",
        "Joins a wheel, sprocket or arm to a shaft, usually with a ring of screws.",
        ["motionx hub", "hub"]
    ),
    component(
        "Tube",
        "Box tube: square or rectangular aluminum with a hollow middle. What most frames, elevators and arms are made of, usually 2 by 1 in or 1 by 1 in.",
        ["tube", "box tube", "2x1", "1x1", "2×1", "1×1"]
    ),
    component(
        "Pipe",
        "Aluminum tube with a round outside. Big ones make stiff, light axles for an arm. Often called pipe.",
        ["pipe", "round tube"],
        "Round tube"
    ),
    component(
        "Plate",
        "A flat sheet cut to shape, usually from 1/8 or 1/4 in aluminum or polycarbonate. Holds shafts, motors and tubes in place.",
        ["plate", "side plate"]
    ),
    component(
        "Gusset",
        "A flat plate across a joint that holds two tubes together at an angle."
    ),
    component(
        "Nut Strip",
        "A square bar with threaded holes along it, to join plates at a corner or fill the end of a tube.",
        ["nut strip"],
        "Nut strip"
    ),
    component(
        "Tube Plug",
        "A block that fits inside the end of a tube, to give screws something to thread into.",
        undefined,
        "Tube plug"
    ),
    component(
        "Tube Nut",
        "A long threaded plug for the end of a round tube, so a screw can hold the tube.",
        undefined,
        "Tube nut"
    ),
    component(
        "Crush Block",
        "A block inside a tube where a bolt goes through, so tightening doesn't squash the tube.",
        undefined,
        "Crush block"
    ),
    component(
        "Motor",
        "Turns electricity into motion. FRC motors spin at about 6,000 turns a minute with little force, so gears, belts or chain slow them down. This one is a Kraken X60.",
        ["motor"],
        undefined,
        ["Kraken X60"]
    ),
    component(
        "Kraken X60",
        "A brushless motor sold by WCP, with its speed controller built in. The most common strong motor on current robots.",
        ["kraken x60", "kraken"]
    ),
    component(
        "Kraken X44",
        "A smaller, lighter brushless motor sold by WCP, with its speed controller built in."
    ),
    component(
        "Falcon 500",
        "A brushless motor from VEX and CTRE, with its speed controller built in. No longer sold, and replaced by the Kraken X60.",
        ["falcon 500", "falcon"]
    ),
    component(
        "NEO",
        "A brushless motor sold by REV. Needs a separate speed controller.",
        ["neo"]
    ),
    component(
        "Planetary",
        "A gearbox with small gears that circle a middle one, so a motor and a big reduction fit in one narrow stack. This one is REV's MAXPlanetary.",
        ["planetary", "planetary gearbox", "maxplanetary", "planetaries"],
        "Planetary gearbox"
    ),
    component(
        "Gear",
        "A wheel with teeth that turns another gear directly. A small one turning a big one makes it slower and stronger."
    ),
    component(
        "Gear Rack",
        "A straight bar of gear teeth. A gear rolls along it, to turn spinning into sliding.",
        ["gear rack", "rack", "curved rack"],
        "Gear rack"
    ),
    component(
        "Chain",
        "Joined links that go around two sprockets, like on a bicycle, to turn one from the other. #25 is the usual size in FRC, and #35 is heavier.",
        ["chain", "roller chain", "#25 chain", "#35 chain"],
        undefined,
        ["Chain Small", "Chain Large", "Chain"]
    ),
    component(
        "Sprocket",
        "A wheel with teeth that fit between a chain's links."
    ),
    component(
        "Belt",
        "A toothed rubber loop that goes around two pulleys, to turn one from the other. Quieter and lighter than chain.",
        ["belt", "timing belt"],
        undefined,
        ["Belt Small", "Belt Large", "Belt"]
    ),
    component(
        "Pulley",
        "A wheel with teeth for a belt. Rims at its sides keep the belt on."
    ),
    component(
        "Belt Idler",
        "A wheel that turns freely, to guide a belt or chain or hold it tight.",
        ["idler", "idler pulley"],
        "Idler"
    ),
    component(
        "Turnbuckle",
        "Joins two ends of a chain, and gets shorter as it's turned to take up slack."
    ),
    component(
        "Roller",
        "A tube that turns to pull a game piece in, usually covered in something that grips."
    ),
    component(
        "Compliant Wheel",
        "A soft wheel that squashes against a game piece, to grip shapes that vary.",
        ["compliant wheel", "flex wheel"],
        "Compliant wheel"
    ),
    component(
        "Stealth Wheel",
        "A solid wheel with a soft, grippy tread, sold by AndyMark.",
        undefined,
        "Stealth wheel"
    ),
    component(
        "Colson Wheel",
        "A solid, hard-wearing rubber wheel, sold by WCP and others.",
        ["colson wheel", "colson"],
        "Colson wheel"
    ),
    component(
        "Star Wheel",
        "A soft wheel with fingers in place of a rim, to grab odd shapes. Sold by WCP.",
        ["star wheel"],
        "Star wheel"
    ),
    component(
        "Omni Wheel",
        "A wheel with small rollers around its rim, so whatever touches it can also slide sideways.",
        ["omni wheel", "omni"],
        "Omni wheel"
    ),
    component(
        "Mecanum Wheel",
        "A wheel with rollers set at 45 degrees around its rim, so it also pushes sideways as it turns.",
        ["mecanum wheel", "mecanum"],
        "Mecanum wheel",
        ["Mecanum Hub", "Mecanum Rollers"]
    ),
    component(
        "Flywheel",
        "A heavy wheel that keeps its speed, so a shooter doesn't slow down as each ball goes through."
    ),
    component(
        "Constant Force Spring",
        "A rolled strip of steel that pulls about as hard however far it's out. Often holds up an elevator's weight.",
        undefined,
        "Constant force spring"
    ),
    component(
        "Gas Spring",
        "A sealed tube of gas with a rod that always pushes out, as on a car's trunk. Also called a gas shock.",
        ["gas spring", "gas shock"],
        "Gas spring",
        ["Gas Spring", "Gas Spring Rod"]
    ),
    component(
        "Encoder",
        "A sensor that measures how far a shaft has turned, or which way it's facing."
    ),
    component(
        "Beam Break",
        "Two sensors that face each other, one sending light to the other. A game piece between them blocks the light.",
        ["beam break", "break beam", "beam break sensor"],
        "Beam break sensor",
        ["Beam Break", "Beam Break Receiver"]
    ),
    component(
        "Limelight",
        "A camera that finds the field's markers, so the robot knows where it is."
    ),
    component(
        "Battery",
        "The 12 V battery that runs the whole robot, about 13 lb. Usually kept low, as it's the heaviest single part."
    ),
    component(
        "RoboRIO",
        "The robot's main computer, which runs the team's code.",
        ["roborio"],
        "roboRIO"
    ),
    component(
        "Swerve Module",
        "One corner of a swerve drive: a wheel with a motor to spin it and another to steer it, so the robot can drive in any direction.",
        ["swerve module", "swerve"],
        "Swerve module"
    ),
    component(
        "Coral",
        "2025's game piece: a white PVC pipe, 11-7/8 in long and 4-1/2 in wide.",
        ["coral", "pvc pipe", "white pvc pipe", "white pipe", "hard pipe"]
    ),
    component(
        "Algae",
        "2025's other game piece: a soft rubber ball, about 16 in wide."
    ),
    component(
        "Note",
        "2024's game piece: an orange foam ring, 14 in wide and 2 in thick.",
        ["2024 note", "2024's note"]
    ),
    component("Cube", "2023's inflated purple cube, about 9-1/2 in wide."),
    component(
        "Cone",
        "2023's yellow rubber cone, about 13 in tall on a square base."
    ),
    component("Cargo", "2022's game piece: a red or blue ball, 9-1/2 in wide."),
    component("Fuel", "2026's game piece: a yellow foam ball, 5.91 in wide."),
    component(
        "Power Cell",
        "The game piece of 2020 and 2021: a yellow foam ball, 7 in wide.",
        undefined,
        "Power cell"
    )
];

/** Phrases that hold a part's name but mean something else. */
const NOT_PARTS = ["energy chain", "bolts to", "bolts straight", "screws to"];

const BY_NAME = new Map(
    ARTICLE_COMPONENTS.flatMap((each) =>
        each.names.map((name) => [name, each] as const)
    )
);

const NAMED = naming([...BY_NAME.keys(), ...NOT_PARTS]);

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
    return mentionsInTexts(texts);
}

/** Where some texts, read one after the other, first name each component. */
export function mentionsInTexts(
    texts: readonly string[]
): Map<string, Mention[]> {
    const seen = new Set<ArticleComponent>();
    const mentions = new Map<string, Mention[]>();
    for (const each of texts) {
        const plain = blankLinks(each);
        const found: Mention[] = [];
        for (const { 0: words, 1: name, index } of plain.matchAll(NAMED)) {
            const component = BY_NAME.get(name.toLowerCase());
            if (!component || seen.has(component)) continue;
            seen.add(component);
            found.push({ component, start: index, end: index + words.length });
        }
        if (found.length) mentions.set(each, found);
    }
    return mentions;
}
