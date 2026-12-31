/** Ways to build parts of a robot, with real ones that did. A leaf: the app, the viewer and the command read it. */
import type { ArticlePart, CheckId } from "./report.ts";
import type { TopicId } from "./topics.ts";
import type { ViewId } from "./view-ids.ts";

export interface Article {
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
    examples?: ArticleExample[];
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
    /** A library robot's method, which has the picture and the parts to pick out. */
    method?: { robot: string; id: string };
    /** An example or library robot to open, with one assembly's parts picked out, and its picture in `public/articles`. */
    model?: {
        robot: string;
        file?: string;
        parts?: string[];
        view?: ViewId;
        picture?: string;
    };
    links?: ArticleLink[];
}

export interface ArticleLink {
    title: string;
    url: string;
}

/** Whoever has an article. It takes the place of its topic's guide. */
export const ARTICLES: Partial<Record<TopicId, Article>> = {
    "arm-pivot": {
        title: "Driving an arm",
        intro: "An arm is a long lever, so a small force at its end is a large twist at its pivot. Most of the work is getting that twist from the motors to the arm without anything bending, slipping or winding up.",
        sections: [
            {
                id: "ways",
                title: "Ways to drive it",
                text: [
                    "Put the biggest reduction last, right at the arm. Everything before it then carries less, and its slop matters less."
                ],
                ways: [
                    {
                        title: "Chain to a sprocket on the arm",
                        goodFor:
                            "A big last reduction, with the motors and gearbox lower down",
                        costs: "Slack, which moves the whole arm. Leave a way to take it up"
                    },
                    {
                        title: "Gears at the pivot, the last one on the arm",
                        goodFor: "Little slop, and nothing to tension",
                        costs: "The gearbox and motors sit up at the pivot, and its spacing has to be right"
                    },
                    {
                        title: "A gearbox on each side",
                        goodFor: "A wide or heavy arm",
                        costs: "Two of every part, and the sides still need a shaft between them"
                    },
                    {
                        title: "One gearbox, with a large tube across to both sides",
                        goodFor: "A wide arm with room for only one gearbox",
                        costs: "The tube has to be stiff, and its hubs and bearings are bigger"
                    }
                ],
                examples: [
                    {
                        title: "FRC 1678, 2023: a gearbox and chain on each side",
                        text: "Each side has one Falcon 500, a planetary, a pair of gears and a #35 chain from 12 teeth to 54. A hex shaft ties the sides together.",
                        method: {
                            robot: "citrus-2023",
                            id: "arm-driven-at-both-sides-on"
                        },
                        links: [
                            {
                                title: "1678's CAD release",
                                url: "https://www.chiefdelphi.com/t/1678-citrus-circuits-2023-cad-and-code-release/437632"
                            }
                        ]
                    },
                    {
                        title: "FRC 2910, 2025: motors low on the frame",
                        text: "Three Kraken X60s on one low gearbox turn the arm through #35 chain, for 120.83:1 in all. The big sprocket is held by four 1/4-20 screws through both of the arm's plates. They say two motors would have worked, and that the third would have gone first if they needed the weight. Three more beside them extend the arm, through a sprocket that spins on its pivot. That keeps their weight low, but turning the arm also moves its extension, so the code has to allow for it.",
                        model: {
                            robot: "2910-2025",
                            file: "Pivot.assembly.json",
                            parts: [
                                "Pivot Kraken 1",
                                "Pivot Kraken 2",
                                "Pivot Kraken 3",
                                "Pivot Chain"
                            ]
                        },
                        links: [
                            {
                                title: "2910's CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2025/500310"
                            }
                        ]
                    },
                    {
                        title: "FRC 6328, 2023: one low gearbox, tube across",
                        text: "Two NEOs in the belly pan turn a MAXSpline tube that goes across the robot, with chain from it up to the arm. It ties both sides together and leaves the middle of the robot open.",
                        links: [
                            {
                                title: "6328's build thread",
                                url: "https://www.chiefdelphi.com/t/frc-6328-mechanical-advantage-2023-build-thread/420691"
                            },
                            {
                                title: "FRCDesign.org's writeup",
                                url: "https://www.frcdesign.org/mechanism-examples/pivots/6328_2023_pivot/"
                            }
                        ]
                    }
                ]
            },
            {
                id: "across",
                title: "Getting the load across",
                text: [
                    "A shaft winds up like a spring before it moves the arm. How far depends on its length, and most of all on how wide it is: twice as wide is 16 times as stiff.",
                    "So a long 1/2 in hex shaft can be strong enough and still let one end of the arm lag the other."
                ],
                ways: [
                    {
                        title: "HXL or another large tube",
                        goodFor:
                            "A long way across. HXL with 1/16 in walls is about 9 times as hard to twist as 1/2 in hex",
                        costs: "Bigger bearings and hubs, and bigger holes in the plates"
                    },
                    {
                        title: "A shorter way",
                        goodFor:
                            "Any shaft. Half the length winds up half as much",
                        costs: "What it joins has to move closer together"
                    },
                    {
                        title: "More of the reduction after the shaft",
                        goodFor:
                            "A shaft you can't make bigger. It carries less twist",
                        costs: "The last gear or sprocket gets bigger"
                    },
                    {
                        title: "A steel shaft",
                        goodFor:
                            "Keeping the same parts. Steel is about three times as stiff as aluminum",
                        costs: "About three times the weight"
                    }
                ],
                points: [
                    "At the arm, bolt the last gear or sprocket to its plate, or clamp both to one large tube. A thin shaft between them winds up too.",
                    "Put gears and sprockets between their shaft's bearings. Hung out past them, they bend the shaft."
                ],
                examples: [
                    {
                        title: "FRC 2910, 2023: one shaft between two gearboxes",
                        text: "The second stage's shaft runs across the robot and joins the two gearboxes, so that neither side can get ahead and twist the arm.",
                        links: [
                            {
                                title: "2910's 2023 CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2023/436653"
                            },
                            {
                                title: "FRCDesign.org's writeup",
                                url: "https://www.frcdesign.org/mechanism-examples/pivots/2910_2023_pivot/"
                            }
                        ]
                    }
                ]
            },
            {
                id: "pivot",
                title: "What it turns on",
                text: [
                    "Let the pivot hold the arm up, and something else turn it. An axle that stays still can be large and stiff, as no gear or sprocket has to fit on it."
                ],
                points: [
                    "Put the pivot's bearings as far apart as there's room for. The further the arm hangs out past them, the more each has to take.",
                    "Keep the pivot low, and near the frame. Everything on the arm gets lower and closer with it.",
                    "Clamp a pivot tube and its spacers with one long bolt down the middle. The tube takes the load, the bolt only squeezes, and one nut lets the arm off.",
                    "Bushings suit a pivot: it's slow and heavily loaded, and they're smaller and lighter than ball bearings."
                ],
                examples: [
                    {
                        title: "FRC 2910, 2025: an arm that comes off with one bolt",
                        text: "The axle stays still, with a plug in each end, and one bolt holds it. They brought a complete spare arm, and could swap it in under 10 minutes.",
                        model: {
                            robot: "2910-2025",
                            file: "Pivot.assembly.json",
                            parts: [
                                "Pivot Axle Screw",
                                "Left Pivot Axle Plug",
                                "Right Pivot Axle Plug"
                            ]
                        },
                        links: [
                            {
                                title: "2910's CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2025/500310"
                            }
                        ]
                    },
                    {
                        title: "FRC 1778, 2025: a large tube to turn on",
                        text: "The pivot is a wide tube, sanded down to fit its bearings. They chose it wide because that's where a tube gets its strength for its weight.",
                        model: {
                            robot: "chill-out-2025",
                            file: "Elevator.assembly.json",
                            parts: [
                                "Carriage/Pivot Tube",
                                "Arm/Pivot Bearing",
                                "Arm/Pivot Bearing 2",
                                "Arm/54t Sprocket"
                            ]
                        },
                        links: [
                            {
                                title: "1778's CAD release",
                                url: "https://www.chiefdelphi.com/t/1778-2025-cad-code-release/501460"
                            }
                        ]
                    }
                ]
            },
            {
                id: "holding",
                title: "Holding it up",
                text: [
                    "A motor that holds an arm still turns all of its power into heat. The harder it has to push, the sooner it gets too hot to work."
                ],
                ways: [
                    {
                        title: "Gear it down more",
                        goodFor: "An arm that's fast enough already",
                        costs: "Speed, and it's harder to push back when it's hit"
                    },
                    {
                        title: "Add a spring or counterweight",
                        goodFor:
                            "Keeping its speed, as it cancels most of the arm's weight",
                        costs: "Room, which is often hard to find. A counterweight is also more for the arm to swing"
                    },
                    {
                        title: "Make its end lighter",
                        goodFor:
                            "Speed and holding both. Weight at the end counts the most",
                        costs: "Usually the most redesign"
                    },
                    {
                        title: "Another motor",
                        goodFor: "Speed and holding both",
                        costs: "Weight, room, and power the rest of the robot may need"
                    }
                ],
                points: [
                    "On an arm that extends, put the end's motor back near the pivot. It weighs the same, but it's on a shorter lever."
                ],
                examples: [
                    {
                        title: "FRC 1678, 2023: the wrist's motor, 19 in back",
                        text: "The wrist's motor is at the bottom end of the arm's innermost tubes, with a chain out to the wrist.",
                        method: {
                            robot: "citrus-2023",
                            id: "wrist-motor-at-the-far-end"
                        },
                        links: [
                            {
                                title: "1678's CAD release",
                                url: "https://www.chiefdelphi.com/t/1678-citrus-circuits-2023-cad-and-code-release/437632"
                            }
                        ]
                    }
                ]
            },
            {
                id: "ratio",
                title: "Choosing a ratio",
                text: [
                    "Start from how long the move should take, not from a ratio. Too little gearing can't lift the arm, too much is slow, and there's a range between them where the time hardly changes."
                ],
                points: [
                    "In that range, more gearing means cooler motors, and less gearing means an arm that gives when it's hit.",
                    "Try it with everything on the arm, and with a game piece in it.",
                    "For an arm that's modeled in Aster, your AI agent can work out the time and current of each ratio with `assembly ratio`."
                ],
                examples: [
                    {
                        title: "FRC 2910, 2025: a rule for sizing",
                        text: "They aim for under 20 A a motor, and 0.25 to 0.5 seconds for each joint's move. Climbing can take 40 to 50 A, as it happens once. By their numbers, the pivot takes 0.32 seconds for 90 degrees at 14 A.",
                        links: [
                            {
                                title: "2910's CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2025/500310"
                            }
                        ]
                    }
                ]
            },
            {
                id: "slack",
                title: "Taking up slack",
                text: [
                    "Slack in the last chain moves the end of the arm the most. Each 1/16 in of it at a 6 in sprocket is over 1/2 in at the end of a 30 in arm."
                ],
                ways: [
                    {
                        title: "An idler that slides in slots",
                        goodFor: "A long chain",
                        costs: "Only its screws hold it, so check them. It has to stay straight as it's tightened"
                    },
                    {
                        title: "A tensioner that's part of the chain",
                        goodFor: "A joint that turns less than once",
                        costs: "It can't go around a sprocket, so it needs a straight stretch for its whole travel"
                    },
                    {
                        title: "Moving one of the sprockets",
                        goodFor: "Any chain, with nothing added to it",
                        costs: "The whole shaft has to move, with whatever turns it"
                    },
                    {
                        title: "Sprockets spaced for a whole number of links",
                        goodFor: "A short chain, with no parts at all",
                        costs: "Nothing takes up its wear, and the plates have to be cut accurately"
                    }
                ],
                examples: [
                    {
                        title: "FRC 1678, 2023: spaced for 72 links",
                        text: "The arm's last chain has no tensioner. Its shafts are 6.854 in apart, which fits 72 links exactly.",
                        method: {
                            robot: "citrus-2023",
                            id: "arm-chain-with-no-tensioner-spaced"
                        },
                        links: [
                            {
                                title: "1678's CAD release",
                                url: "https://www.chiefdelphi.com/t/1678-citrus-circuits-2023-cad-and-code-release/437632"
                            }
                        ]
                    },
                    {
                        title: "FRC 1678, 2023: two bearings as an idler",
                        text: "Two flanged bearings on one standoff press on the wrist's long chain, and slide along slots in both plates.",
                        method: {
                            robot: "citrus-2023",
                            id: "two-flanged-bearings-as-an-idler"
                        },
                        links: [
                            {
                                title: "1678's CAD release",
                                url: "https://www.chiefdelphi.com/t/1678-citrus-circuits-2023-cad-and-code-release/437632"
                            }
                        ]
                    },
                    {
                        title: "FRC 2910, 2023 and 2025: a shaft that swings",
                        text: "The shaft with the chain's small sprocket is on plates that swing around the shaft before it. That tightens the chain and leaves the gears' spacing alone.",
                        model: {
                            robot: "2910-2025",
                            file: "Pivot.assembly.json",
                            parts: [
                                "Left Outer Swing Plate",
                                "Left Inner Swing Plate",
                                "Left Swing Block",
                                "Left Chain Tension Block",
                                "Right Outer Swing Plate",
                                "Right Inner Swing Plate",
                                "Right Swing Block",
                                "Right Chain Tension Block"
                            ]
                        },
                        links: [
                            {
                                title: "2910's 2023 CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2023/436653"
                            },
                            {
                                title: "2910's 2025 CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2025/500310"
                            },
                            {
                                title: "FRCDesign.org's writeup",
                                url: "https://www.frcdesign.org/mechanism-examples/pivots/2910_2023_pivot/"
                            }
                        ]
                    },
                    {
                        title: "FRC 1778, 2025: an idler on a cam",
                        text: "A 16 tooth idler presses on the arm's #25 chain, which runs from 12 teeth to 54. Turning its cam moves it.",
                        model: {
                            robot: "chill-out-2025",
                            file: "Elevator.assembly.json",
                            parts: [
                                "Arm Chain",
                                "Carriage/Chain Cam",
                                "Carriage/Chain Idler"
                            ]
                        },
                        links: [
                            {
                                title: "1778's CAD release",
                                url: "https://www.chiefdelphi.com/t/1778-2025-cad-code-release/501460"
                            }
                        ]
                    }
                ]
            },
            {
                id: "sensing",
                title: "Knowing where it is",
                text: [
                    "Measure the arm itself, or a shaft that turns less than once as it moves. An encoder back at the motor can't see slack, and one that turns more than once reads the same in two places."
                ],
                ways: [
                    {
                        title: "An absolute encoder",
                        goodFor: "Knowing where it is as soon as it's on",
                        costs: "A sensor to mount, wire and set up"
                    },
                    {
                        title: "A hard stop to start from",
                        goodFor: "Fewer parts",
                        costs: "Somebody has to set it before every match"
                    }
                ],
                points: [
                    "Give it solid stops at each end of its travel either way, on the robot's structure rather than on something soft."
                ],
                examples: [
                    {
                        title: "FRC 2910, 2025: set against its stops",
                        text: "One would have been hard to fit beside the still axle, and without them a spare arm needs nothing new in the code. Every joint is held against its stop before each match, and a button on the frame sets them all.",
                        model: {
                            robot: "2910-2025",
                            file: "Drivetrain.assembly.json",
                            parts: ["Homing Button"]
                        },
                        links: [
                            {
                                title: "2910's CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2025/500310"
                            }
                        ]
                    },
                    {
                        title: "FRC 1778, 2025: an encoder geared down",
                        text: "It's geared 2.22:1, so one turn of it covers 800 degrees of the arm. The arm moves 580, so no two places read the same. They read it only at the start of a match.",
                        model: {
                            robot: "chill-out-2025",
                            file: "Elevator.assembly.json",
                            parts: [
                                "Carriage/Arm Encoder",
                                "Carriage/60t Encoder Pulley",
                                "Carriage/24t Encoder Pulley",
                                "Carriage/Encoder Belt"
                            ]
                        },
                        links: [
                            {
                                title: "1778's CAD release",
                                url: "https://www.chiefdelphi.com/t/1778-2025-cad-code-release/501460"
                            }
                        ]
                    }
                ]
            }
        ],
        links: [
            {
                title: "FRCDesign.org: Pivots, with CAD of four more",
                url: "https://www.frcdesign.org/mechanism-examples/pivots/"
            },
            {
                title: "FRCDesign.org: Bearings, bushings and axles",
                url: "https://www.frcdesign.org/design-handbook/power-transmission/motion-components/"
            }
        ]
    },
    elevator: {
        title: "Rigging an elevator",
        intro: "An elevator's rigging is how one motor lifts every stage. There are two ways to route it, cascade and continuous, and either works with rope, belt or chain.",
        sections: [
            {
                id: "ways",
                title: "Cascade or continuous",
                text: [
                    "In a cascade, each stage pulls up the next, so they all move at once. In a continuous one, a single line goes back and forth through every stage. The lightest goes first, so the carriage usually rises before the stages do.",
                    "With two stages that move, a cascade's motor pulls the first one with twice the load, but only half as far. The work is the same either way, so what differs is the gearing and the parts.",
                    "Both work well. An elevator has to be stiff enough all the way up whichever you pick, so a cascade's extra stiffness on the way counts for less, and continuous is generally preferred a bit more."
                ],
                ways: [
                    {
                        title: "Cascade",
                        goodFor:
                            "Stiffness partway up, as its stages overlap more. Its height also says where every stage is",
                        costs: "Its stages go up with the carriage, which raises the center of gravity. It needs a line for each stage, and the first carries the most"
                    },
                    {
                        title: "Continuous",
                        goodFor:
                            "A lower center of gravity until it's all the way up, if its stages stay down. It's usually easier to fit, and to pass a game piece through",
                        costs: "A longer line around more pulleys. Friction can make a stage go up early"
                    }
                ],
                examples: [
                    {
                        title: "Our Thrifty Bot elevator: cascade, chain then rope",
                        text: "A chain on each side lifts the second stage. Rope goes over that stage's pulleys, from a clamp on the base to the carriage, so the carriage rises twice as fast.",
                        model: {
                            robot: "thrifty-elevator",
                            view: "rigging",
                            picture: "thrifty-elevator-rigging.webp"
                        },
                        links: [
                            {
                                title: "Thrifty Bot's elevator release",
                                url: "https://www.chiefdelphi.com/t/thrifty-elevator-release/417249"
                            }
                        ]
                    },
                    {
                        title: "FRC 1678, 2023: continuous, rope",
                        text: "On each side, one cord goes over a pulley on the outer tube and around two on the middle one, then under the inner one. For each inch of cord wound in, the arm goes out an inch.",
                        method: {
                            robot: "citrus-2023",
                            id: "three-nested-stages-from-plain-2x1"
                        },
                        links: [
                            {
                                title: "1678's CAD release",
                                url: "https://www.chiefdelphi.com/t/1678-citrus-circuits-2023-cad-and-code-release/437632"
                            }
                        ]
                    },
                    {
                        title: "FRC 1778, 2025: continuous, belt",
                        text: "A 15 mm wide belt on each side, about 13.5 ft long, goes through both stages. Both of its ends are on the carriage, so the motors pull it down as well as up.",
                        method: {
                            robot: "chill-out-2025",
                            id: "two-belts-clamped-at-the-carriage"
                        },
                        links: [
                            {
                                title: "1778's CAD release",
                                url: "https://www.chiefdelphi.com/t/1778-2025-cad-code-release/501460"
                            }
                        ]
                    }
                ]
            },
            {
                id: "line",
                title: "Rope, belt or chain",
                text: [
                    "Any of them is strong enough if it's sized for the load. They differ in how tightly they turn, what pulls them, and how they're held at the ends."
                ],
                ways: [
                    {
                        title: "Rope, such as Dyneema",
                        goodFor:
                            "Small pulleys that can face any way, and very little weight",
                        costs: "A spool, or something else to pull it. It only pulls one way"
                    },
                    {
                        title: "Belt",
                        goodFor:
                            "A continuous elevator that's driven up and down by one pulley",
                        costs: "Bigger pulleys, all facing the same way, and a clamp that fits its teeth"
                    },
                    {
                        title: "Chain",
                        goodFor:
                            "A cascade's first stage, which carries the most. Its attachments bolt straight on",
                        costs: "Weight, and a way to take up slack"
                    }
                ],
                points: [
                    "Use rope that's made to carry a load, such as Dyneema or another UHMWPE. It hardly stretches, where nylon cord does."
                ],
                examples: [
                    {
                        title: "FRC 2910, 2025: chain, then rope",
                        text: "Their arm extends as a cascade, with two #25 chains for the first stage and 3 mm rope for the second: one rope pulls it out and one pulls it in.",
                        model: {
                            robot: "2910-2025",
                            file: "Arm.assembly.json",
                            parts: [
                                "Extend String",
                                "Retract String",
                                "Outer Stage/Left Extension Chain",
                                "Outer Stage/Right Extension Chain"
                            ]
                        },
                        links: [
                            {
                                title: "2910's CAD and tech binder",
                                url: "https://www.chiefdelphi.com/t/2910-cad-and-tech-binder-release-2025/500310"
                            }
                        ]
                    }
                ]
            },
            {
                id: "down",
                title: "Bringing it back down",
                text: [
                    "A rope only pulls, so something else has to bring the elevator down. A closed loop of chain or belt pulls both ways by itself."
                ],
                ways: [
                    {
                        title: "Its own weight",
                        goodFor: "The fewest parts",
                        costs: "Nothing pulls it down if it jams, and then the rope goes slack. It can't lift the robot, either"
                    },
                    {
                        title: "A second rope the other way",
                        goodFor:
                            "Going down as fast as up, and an arm that extends at an angle",
                        costs: "Another rope to route and tighten. It has to let out as the other winds in"
                    }
                ]
            },
            {
                id: "even",
                title: "Keeping it straight",
                text: [
                    "A stage that's pulled on one side only tips, and jams in its bearings. Pull both sides, and join them so that neither gets ahead."
                ],
                points: [
                    "One shaft across turns both sides together. Make it wide enough that it doesn't wind up: see [Getting the load across](/aster/articles/arm-pivot#across).",
                    "A motor on each side works too, with their controllers set to follow each other.",
                    "Space each stage's bearings well apart, up and down. The further what it carries hangs out, the more that matters.",
                    "Brace the uprights. Straight back can be enough if everything else is stiff, and diagonals out to the frame's corners help hold it at the sides."
                ],
                examples: [
                    {
                        title: "FRC 1778, 2025: what they'd change",
                        text: "Theirs wobbled. They'd run its braces to the frame's corners, to hold it up at the sides as well.",
                        model: {
                            robot: "chill-out-2025",
                            file: "Elevator.assembly.json",
                            parts: [
                                "Base/Left A Frame Tube",
                                "Base/Right A Frame Tube"
                            ]
                        },
                        links: [
                            {
                                title: "1778's CAD release",
                                url: "https://www.chiefdelphi.com/t/1778-2025-cad-code-release/501460"
                            }
                        ]
                    }
                ]
            },
            {
                id: "holding",
                title: "Holding it up",
                text: [
                    "A motor that holds an elevator still turns all of its power into heat. The harder it has to push, the sooner it gets too hot to work."
                ],
                ways: [
                    {
                        title: "Gear it down more, or use a smaller spool or pulley",
                        goodFor: "An elevator that's fast enough already",
                        costs: "Speed"
                    },
                    {
                        title: "Add constant force springs",
                        goodFor:
                            "Keeping its speed. They pull the same all the way up, so they cancel out its weight",
                        costs: "Room, which is usually hard to find"
                    },
                    {
                        title: "Make what it carries lighter",
                        goodFor: "Speed and holding both",
                        costs: "Usually the most redesign"
                    }
                ],
                points: [
                    "Springs that pull a little less than the elevator weighs still let it come down by itself."
                ]
            },
            {
                id: "tension",
                title: "Tightening it",
                text: [
                    "A rope or belt keeps its length, so every pulley's place has to add up to that length at every height. If the numbers don't, it goes slack somewhere, or stops the elevator."
                ],
                points: [
                    "Put a tensioner on every line, where a tool gets to it with the elevator down.",
                    "Tighten both sides the same, or one carries most of the load.",
                    "Tie a rope off around something round, or in a clamp or cam. A tight bend or a knot is where it breaks."
                ],
                examples: [
                    {
                        title: "FRC 1778, 2025: a clamp that moves",
                        text: "In their CAD, a cam moves the clamp at the upper end of each belt. That looks like how they tighten it.",
                        model: {
                            robot: "chill-out-2025",
                            file: "Elevator.assembly.json",
                            parts: [
                                "Carriage/Left Belt Cam",
                                "Carriage/Right Belt Cam",
                                "Carriage/Left Belt Cam Slider",
                                "Carriage/Right Belt Cam Slider"
                            ]
                        }
                    },
                    {
                        title: "Our Thrifty Bot elevator: a cam at each end",
                        text: "Each rope ends in a cam on the carriage. Turning the cam takes up the slack.",
                        model: { robot: "thrifty-elevator", view: "rigging" },
                        links: [
                            {
                                title: "Thrifty Bot's elevator release",
                                url: "https://www.chiefdelphi.com/t/thrifty-elevator-release/417249"
                            }
                        ]
                    }
                ]
            }
        ],
        links: [
            {
                title: "FRCDesign.org: Cascade elevators, with CAD",
                url: "https://www.frcdesign.org/mechanism-examples/elevator/cascade/"
            },
            {
                title: "FRCDesign.org: Continuous elevators, with CAD",
                url: "https://www.frcdesign.org/mechanism-examples/elevator/continuous/"
            }
        ]
    }
};

/** What each check of ours is about. */
const FOR_CHECK: Partial<Record<CheckId, ArticlePart>> = {
    "arm-drive": "arm-pivot#ways",
    "arm-encoder": "arm-pivot#sensing",
    "motor-load": "arm-pivot#holding",
    "rope-length": "elevator#tension",
    "shaft-strength": "arm-pivot#across",
    "tensioner-place": "arm-pivot#slack",
    "thin-jackshaft": "arm-pivot#across"
};

export interface Excerpt {
    topic: TopicId;
    article: Article;
    section: ArticleSection;
}

export function articleFor(check: CheckId): ArticlePart | undefined {
    return FOR_CHECK[check];
}

/** None for a part that an older report names and we no longer have. */
export function excerptOf(part: ArticlePart): Excerpt | undefined {
    const [topic, id] = part.split("#") as [TopicId, string];
    const article = ARTICLES[topic];
    const section = article?.sections.find((each) => each.id === id);
    return article && section && { topic, article, section };
}

export function articlePath(topic: TopicId, section?: string): string {
    return `/aster/articles/${topic}${section ? `#${section}` : ""}`;
}
