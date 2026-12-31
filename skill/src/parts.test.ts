import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
    vi
} from "vitest";
import { loadGeometryKernel } from "../../fs/src/eval/geometry-node.ts";
import { partLibrary } from "../part-library.ts";
import { byPartNumber, find } from "./find.ts";
import { chosen, getPart } from "./get.ts";
import { findPart, type PartLibrary, recordOf } from "./library.ts";
import { format } from "./format.ts";
import { command, type Installed } from "./main.ts";
import { options } from "./options.ts";

// Building parts takes a CI machine far longer, as in the fs project
vi.setConfig({ testTimeout: 60_000 });

let library: PartLibrary;

beforeAll(async () => {
    library = await partLibrary(resolve(import.meta.dirname, "../.."), "test");
}, 180_000);

const FRC = { program: "FRC", limit: 10 } as const;

describe("find", () => {
    it("takes a discontinued part's number with or without its mark", () => {
        const [plain, marked] = ["am-4625", "am-4625 (Discontinued)"].map(
            (number) => byPartNumber(library, number)
        );
        expect(plain.part).toBe("pulleys/pulley");
        expect(marked).toEqual(plain);
    });

    it("puts a part's vendors under one result", () => {
        const [first] = find(library, "1/2 hex flanged bearing", FRC).results;
        expect(first.name).toMatch(/^1\/2 in Hex Flanged Bearing/);
        expect(first.offers.map((offer) => offer.partNumber)).toEqual(
            expect.arrayContaining(["WCP-0783", "am-2986"])
        );
    });

    it("puts a preferred vendor first, and leaves nobody out", () => {
        const search = (prefer?: string) =>
            find(library, "60T 20DP gear", { ...FRC, prefer });
        for (const [prefer, vendor] of [
            ["WCP", "West Coast Products"],
            ["REV", "REV Robotics"]
        ]) {
            const { total, results } = search(prefer);
            expect(results[0].offers[0].vendor).toBe(vendor);
            expect(total).toBe(search().total);
        }
    });

    it("reads a thread size whole", () => {
        const { results } = find(library, "10-32 button screw", {
            ...FRC,
            limit: Infinity
        });
        expect(results.length).toBeGreaterThan(0);
        for (const { name } of results) expect(name).toContain("#10-32");
    });

    it("finds a pitch written with or without its space", () => {
        const { results } = find(library, "60T 20DP gear", FRC);
        const vendors = results.flatMap((each) =>
            each.offers.map((offer) => offer.vendor)
        );
        expect(vendors).toEqual(
            expect.arrayContaining(["West Coast Products", "REV Robotics"])
        );
    });

    it("keeps to one program", () => {
        const parts = (program: "FRC" | "FTC") =>
            find(library, "M3 nut", { program, limit: 100 }).results.map(
                (each) => each.part
            );
        expect(parts("FRC")).toEqual([]);
        expect(new Set(parts("FTC"))).toEqual(new Set(["ftcFasteners/nut"]));
    });

    it("names the words nothing matches, and the parts the rest do", () => {
        expect(find(library, "37T HTD pulley", FRC)).toMatchObject({
            total: 0,
            unmatched: ["37T"],
            without: expect.arrayContaining(["customPulleys/customPulley"])
        });
    });
});

describe("block parts", () => {
    beforeAll(loadGeometryKernel);

    it("finds a swerve module by its name and a motor it takes, the detailed one first", () => {
        const { results } = find(library, "MK4i Kraken swerve module", FRC);
        expect(results.slice(0, 2)).toMatchObject([
            { part: "swerves/mk4i" },
            { part: "blockSwerves/sdsMk4i", offers: [{ choices: {} }] }
        ]);
    });

    it("gives a motor's published mass, and none for a solid swerve", () => {
        const motor = findPart(library, "blockMotors/blockMotor");
        expect(
            getPart(library, motor, { motor: "KRAKEN_X60" }).info
        ).toMatchObject({ massGrams: 544.3, massFrom: "vendor" });
        const swerve = findPart(library, "blockSwerves/sdsMk4i");
        expect(getPart(library, swerve, {}).info).not.toHaveProperty(
            "massGrams"
        );
    });
});

describe("options", () => {
    it("offers only what's made with the choices so far", () => {
        const bearing = findPart(library, "bearings/bearing");
        const { settled, open } = options(bearing, {
            bore: "HEX",
            size: "IN_1_2"
        });
        expect(settled.dimensions).toBe("OD_1_125_X_0_313");
        const vendors = open.find((each) => each.input === "vendor");
        expect(vendors?.options).toHaveProperty("WCP");
    });

    it("refuses choices never made together", () => {
        const bearing = findPart(library, "bearings/bearing");
        expect(() => options(bearing, { bore: "HEX", size: "MM_35" })).toThrow(
            "isn't made with"
        );
    });
});

describe("get", () => {
    beforeAll(loadGeometryKernel);

    it("builds a part in millimeters, with its connectors", () => {
        const { info, step, stem } = getPart(
            library,
            findPart(library, "bearings/bearing"),
            byPartNumber(library, "wcp-0783").choices
        );
        expect(info).toMatchObject({
            partNumber: "WCP-0783",
            massFrom: "model",
            defaulted: [],
            sizeMm: [31.115, 31.115, 7.9502]
        });
        expect(
            info.connectors.map(({ roles, originMm }) => [roles, originMm])
        ).toEqual([
            [["main"], [0, 0, 0]],
            [["top"], [0, 0, 1.6002]],
            [["bottom"], [0, 0, -6.35]]
        ]);
        expect(step).toContain("SI_UNIT(.MILLI.,.METRE.)");
        expect(stem).toMatch(/^wcp-0783-[0-9a-f]{6}$/);
    });

    it("gives the vendor's mass where the model is simplified", () => {
        const { info } = getPart(
            library,
            findPart(library, "elevatorBlocks/elevatorBlock"),
            byPartNumber(library, "WCP-0897").choices
        );
        expect(info).toMatchObject({ massGrams: 88, massFrom: "vendor" });
    });

    it("says which choices nobody made", () => {
        const pulley = findPart(library, "customPulleys/customPulley");
        const { combination, defaulted } = chosen(pulley, { teeth: "36" });
        expect(combination.teeth).toBe("36");
        expect(defaulted).toContain("beltType");
        expect(defaulted).not.toContain("teeth");
    });

    it("refuses a choice that would be ignored", () => {
        const pulley = findPart(library, "customPulleys/customPulley");
        expect(() => chosen(pulley, { hexWidth: "0.5 in" })).toThrow(
            "hexWidth=0.5 in has no effect"
        );
    });

    it("gets the configuration each offer names", () => {
        for (const [id, entry] of Object.entries(library.parts)) {
            const part = findPart(library, id);
            const step = Math.ceil(entry.records.length / 5);
            for (let at = 0; at < entry.records.length; at += step) {
                const record = entry.records[at];
                const { combination } = chosen(part, record.values);
                expect(recordOf(entry.records, combination)).toBe(record);
            }
        }
    });
});

it("refuses an unknown command, option or part", async () => {
    const run = (...argv: string[]) =>
        command(argv, {
            library,
            viewerPage: () => "",
            loadKernel: loadGeometryKernel
        });
    await expect(run("make")).rejects.toThrow("Usage:");
    await expect(run("find", "nut", "--nope")).rejects.toThrow("--nope");
    await expect(run("get", "CIM motor")).rejects.toThrow(
        "neither a part nor a part number"
    );
});

it("prints JSON that reads back the same", () => {
    const value = { a: [1, 2, 3], b: { c: "x".repeat(200), d: [{ e: null }] } };
    expect(JSON.parse(format(value))).toEqual(value);
    expect(format(value)).toContain('"a": [1,2,3]');
});

describe("a hosted robot", () => {
    const APP = "http://localhost:1";
    let config: string;
    /** What the app takes: a key it has, by its hash. */
    let connected: Set<string>;
    let asked: [string, string, unknown][];

    const method = {
        title: "Sliding idler",
        works: "It can't tilt",
        change: "Easier to reach",
        robot: {
            id: "old",
            name: "Lockdown",
            team: { number: 254, program: "FRC" },
            season: 2024,
            cadUrl: "https://a.com"
        }
    };
    const readFromCad = {
        title: "Fixed spacing",
        works: "64 links",
        change: "It can't be moved",
        file: "Arm Drive.assembly.json",
        robot: { ...method.robot, builtBy: 9999 }
    };

    beforeEach(() => {
        config = mkdtempSync(join(tmpdir(), "frcdesign-"));
        vi.stubEnv("FRCDESIGN_CONFIG_DIR", config);
        connected = new Set();
        asked = [];
        const comments = [
            {
                id: "one",
                file: "Robot.assembly.json",
                status: "open",
                type: "change",
                parts: ["Arm/Plate"],
                hasPicture: true,
                messages: [{ by: "team", at: "2026-01-01", text: "Thicker" }]
            }
        ];
        const versions = [3, 2, 1].map((number) => ({
            number,
            at: "2026-01-01",
            note: `Note ${number}`,
            document: { file: "Robot.assembly.json", scene: `v${number}` }
        }));
        const compared = (query: URLSearchParams) => {
            const numbered = (name: string) =>
                versions.find(
                    ({ number }) => number === Number(query.get(name))
                );
            return { from: numbered("from"), to: numbered("to") };
        };
        vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
            const key = new Headers(init.headers)
                .get("authorization")!
                .replace("Bearer ", "");
            const hash = createHash("sha256").update(key).digest("hex");
            const path = url.replace(`${APP}/api/`, "");
            if (!connected.has(hash)) {
                return Promise.resolve(
                    Response.json({ message: "No" }, { status: 401 })
                );
            }
            asked.push([
                init.method!,
                path,
                init.body && JSON.parse(init.body as string)
            ]);
            return Promise.resolve(
                path.endsWith("/versions")
                    ? Response.json({ versions })
                    : path.includes("/compare")
                      ? Response.json(compared(new URL(url).searchParams))
                      : path.endsWith("/picture")
                        ? new Response("png")
                        : path.includes("/files/")
                          ? Response.json({
                                poses: ["start"],
                                assemblies: [],
                                // Each version's plate is another shape
                                models: [
                                    { name: path, shape: path, massGrams: 1 }
                                ],
                                parts: [
                                    {
                                        id: "Plate#1",
                                        entry: "Plate",
                                        model: 0,
                                        placed: {}
                                    }
                                ]
                            })
                          : path.includes("/methods")
                            ? Response.json({ methods: [method, readFromCad] })
                            : path.includes("/comments")
                              ? Response.json({ comments })
                              : Response.json({
                                    robots: [
                                        {
                                            id: "bot",
                                            askedAt: "2026-01-01",
                                            proposals: []
                                        }
                                    ],
                                    documents: [
                                        {
                                            file: "Robot.assembly.json",
                                            scene: "abc"
                                        }
                                    ]
                                })
            );
        });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        rmSync(config, { recursive: true });
    });

    const run = (...argv: string[]) =>
        command([...argv, "--app", APP], {
            library,
            viewerPage: () => "",
            loadKernel: () => undefined
        }) as Promise<Record<string, unknown>>;

    it("is reached once a person connects this computer's key, which never leaves it otherwise", async () => {
        await expect(run("robots")).rejects.toThrow(/login/);
        const first = await run("login");
        expect(first.signedIn).toBe(false);
        const url = new URL(first.url as string);
        const hash = url.searchParams.get("key")!;
        const saved = readFileSync(join(config, "keys.json"), "utf-8");
        const key = (JSON.parse(saved) as Record<string, string>)[APP];
        expect(JSON.stringify(first)).not.toContain(key);
        expect(
            hash.toUpperCase().startsWith((first.code as string).slice(0, 4))
        ).toBe(true);
        // Asked for again before then, it's the same one
        expect((await run("login")).url).toBe(first.url);

        // Hears of it without being told, and gives up in the end
        vi.useFakeTimers();
        onTestFinished(() => void vi.useRealTimers());
        const givesUp = run("login", "--wait", "--minutes", "1");
        await vi.advanceTimersByTimeAsync(61_000);
        expect(await givesUp).toMatchObject({ signedIn: false });
        const waiting = run("login", "--wait");
        await vi.advanceTimersByTimeAsync(10_000);
        connected.add(hash);
        await vi.advanceTimersByTimeAsync(3000);
        expect(await waiting).toEqual({ signedIn: true });
        vi.useRealTimers();
        expect(await run("login")).toEqual({ signedIn: true });
        await run("logout");
        expect(asked.at(-1)).toEqual(["DELETE", "agent/key", undefined]);
        await expect(run("robots")).rejects.toThrow(/login/);
    });

    it("gives what other teams did on a topic, and the topics without signing in", async () => {
        const topics = (await run("proven")) as unknown as object[];
        expect(topics).toContainEqual({
            topic: "chain-tension",
            title: "Tensioning chain"
        });
        expect(await run("assembly", "guide", "arm-drives")).toMatchObject({
            proven: expect.arrayContaining(["chain-tension"]) as unknown
        });
        await expect(run("proven", "chains")).rejects.toThrow(/chain-tension/);
        expect(await run("articles")).toContainEqual(
            expect.objectContaining({ article: "arm-pivot" })
        );
        expect(await run("articles", "arm-pivot")).toMatchObject({
            url: `${APP}/aster/articles/arm-pivot`
        });
        await expect(run("articles", "chains")).rejects.toThrow(/arm-pivot/);
        // The library robots' come with the plugin
        const built = await run("proven", "chain-tension");
        expect(built.teams).toMatch(/login/);
        expect(built.methods).toContainEqual(
            expect.objectContaining({
                team: 1678,
                readFromCadBy: "FRCDesignApp",
                model: expect.stringContaining(
                    `${APP}/aster/citrus-2022?assembly=Intake.assembly.json&parts=Frame%2FLeft+Chain`
                ),
                blueAlliance: "https://www.thebluealliance.com/team/1678/2022"
            })
        );

        const { url } = await run("login");
        connected.add(new URL(url as string).searchParams.get("key")!);
        const { methods } = await run("proven", "chain-tension");
        const ofLibrary = (built.methods as unknown[]).length;
        expect((methods as unknown[]).slice(ofLibrary)).toEqual([
            {
                title: "Sliding idler",
                works: "It can't tilt",
                change: "Easier to reach",
                team: 254,
                robot: "Lockdown",
                robotId: "old",
                model: `${APP}/aster/old`,
                season: 2024,
                cad: "https://a.com",
                blueAlliance: "https://www.thebluealliance.com/team/254/2024"
            },
            {
                title: "Fixed spacing",
                works: "64 links",
                change: "It can't be moved",
                team: 9999,
                readFromCadBy: 254,
                robot: "Lockdown",
                robotId: "old",
                assembly: "Arm Drive.assembly.json",
                model: `${APP}/aster/old?assembly=Arm+Drive.assembly.json`,
                season: 2024,
                cad: "https://a.com",
                blueAlliance: "https://www.thebluealliance.com/team/9999/2024"
            }
        ]);
    });

    it("gives its comments with their pictures, and takes answers", async () => {
        const { url } = await run("login");
        connected.add(new URL(url as string).searchParams.get("key")!);
        const { open, comments } = await run(
            "robot",
            "comments",
            "bot",
            "--out",
            config
        );
        expect(open).toBe(1);
        const [{ picture, parts }] = comments as {
            picture: string;
            parts: string[];
        }[];
        expect(parts).toEqual(["Arm/Plate"]);
        expect(readFileSync(picture, "utf-8")).toBe("png");

        await run("robot", "work-on", "bot", "one");
        expect(asked.at(-1)).toEqual([
            "POST",
            "agent/robots/bot/comments/one/working",
            { isAgain: false }
        ]);
        await run("robot", "work-on", "bot", "one", "--again");
        expect(asked.at(-1)?.[2]).toEqual({ isAgain: true });
        await run("robot", "reply", "bot", "one", "1/4 in now", "--resolve");
        expect(asked.at(-1)).toEqual([
            "POST",
            "agent/robots/bot/comments/one",
            { text: "1/4 in now", status: "resolved" }
        ]);
        await expect(
            run("robot", "reply", "bot", "one", "This", "--on", "Plat")
        ).rejects.toThrow("No part Plat");
        const both = ["--option", "Thicker", "--option", "Ribbed"];
        await run(
            "robot",
            "reply",
            "bot",
            "one",
            "Or",
            "--on",
            "Plate",
            ...both
        );
        expect(asked.at(-1)?.[2]).toEqual({
            text: "Or",
            parts: ["Plate"],
            options: ["Thicker", "Ribbed"]
        });
        await expect(
            run("robot", "comment", "bot", "Is this bent?", "--on", "Plat")
        ).rejects.toThrow("No part Plat");
        await run("robot", "comment", "bot", "Is this bent?", "--on", "Plate");
        expect(asked.at(-1)?.[2]).toEqual({
            file: "Robot.assembly.json",
            text: "Is this bent?",
            parts: ["Plate"]
        });
    });

    it("wakes an agent listening to it, and says what changed", async () => {
        const { url } = await run("login");
        connected.add(new URL(url as string).searchParams.get("key")!);
        const listen = ["robot", "listen", "bot", "--out", config];
        expect(await run(...listen)).toMatchObject({
            needReply: 1,
            beforeAnswering: expect.stringContaining("work-on"),
            comments: [{ id: "one", needsReply: true }],
            next: expect.stringContaining("--after 2026-01-01T")
        });
        const seen = ["--after", "2026-01-01", "--minutes", "0.01"];
        expect(await run(...listen, ...seen)).toMatchObject({ comments: [] });
        await expect(run("robot", "listen", "none")).rejects.toThrow(
            "No robot none"
        );

        expect(await run("robot", "diff", "bot")).toMatchObject({
            from: 2,
            to: 3,
            note: "Note 3",
            changes: [{ kind: "changed", name: "Plate", parts: 1 }]
        });
        expect(await run("robot", "diff", "bot", "--from", "1")).toMatchObject({
            from: 1,
            to: 3
        });
        await expect(
            run("robot", "diff", "bot", "--from", "first")
        ).rejects.toThrow("A version is a number");
    });
});

describe("the library's parts in Onshape", () => {
    const APP = "http://localhost:2";
    const pulley = {
        id: "pulley",
        elementId: "e1",
        microversionId: "m1",
        groupId: "pulleys",
        name: "HTD Pulley",
        vendors: ["AM"],
        isVisible: true,
        isGenerated: false,
        isConfigurable: true
    };
    const parameters = [
        {
            id: "teeth",
            name: "Tooth Count",
            type: "enum",
            default: "t18",
            options: [
                { id: "t18", name: "18T" },
                { id: "t24", name: "24T" }
            ],
            optionConditions: []
        },
        {
            id: "width",
            name: "Width",
            type: "quantity",
            default: "9 mm",
            quantityType: "LENGTH",
            defaultValue: 9,
            min: 1,
            max: 50,
            unit: "millimeter"
        },
        {
            id: "simple",
            name: "Simplified Model",
            type: "boolean",
            default: "false",
            condition: { type: "equal", id: "teeth", value: "t18" }
        }
    ];
    let folder: string;
    let isAllowed: boolean;
    let failing: number;
    let sent: [string, unknown][];

    beforeEach(() => {
        folder = mkdtempSync(join(tmpdir(), "frcdesign-"));
        vi.stubEnv("FRCDESIGN_CONFIG_DIR", join(folder, "config"));
        vi.useFakeTimers({ toFake: ["setTimeout"], shouldAdvanceTime: true });
        isAllowed = true;
        failing = 0;
        sent = [];
        let looks = 0;
        const answer = (path: string): Response => {
            if (path.startsWith("library-version/")) {
                return Response.json({ version: 7 });
            }
            if (path.startsWith("library-data/")) {
                const screw = {
                    ...pulley,
                    id: "screw",
                    name: "Screw",
                    isGenerated: true
                };
                const hidden = { ...pulley, id: "old", isVisible: false };
                return Response.json({
                    groups: { pulleys: { name: "Pulleys" } },
                    insertables: { old: hidden, pulley, screw }
                });
            }
            if (path.startsWith("configuration/")) {
                return Response.json({ parameters, records: [] });
            }
            if (!isAllowed) {
                return Response.json({ message: "No" }, { status: 401 });
            }
            const isStart = !path.includes("/tr");
            if (!isStart && failing-- > 0) {
                return Response.json({ message: "Oops" }, { status: 500 });
            }
            if (path.endsWith("/file")) return new Response("ISO-10303-21;");
            return Response.json(
                isStart
                    ? { translationId: "tr" }
                    : { state: looks++ ? "done" : "active" }
            );
        };
        vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
            const path = url.replace(`${APP}/api/`, "");
            if (path.startsWith("agent/")) {
                sent.push([path, init.body && JSON.parse(init.body as string)]);
            }
            return Promise.resolve(answer(path));
        });
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        rmSync(folder, { recursive: true });
    });

    const run = async (...words: string[]) => {
        const answer = command(
            ["library", ...words, "--app", APP, "--out", folder],
            { library } as Installed
        );
        const settled = answer.then(
            () => undefined,
            () => undefined
        );
        await Promise.race([settled, vi.advanceTimersByTimeAsync(60_000)]);
        return (await answer) as Record<string, unknown> & {
            files: { step: string };
        };
    };

    it("finds parts, and what's left to choose", async () => {
        expect(await run("find", "htd", "am")).toMatchObject({
            found: 2,
            parts: [
                { part: "pulley", isInPlugin: false, isHidden: false },
                { part: "old", isHidden: true }
            ]
        });
        expect(
            await run("options", "htd pulley", "tooth count=24t")
        ).toMatchObject({
            choices: { "Tooth Count": "24T" },
            defaulted: ["Width"],
            inputs: [{ options: ["18T", "24T"] }, { input: "Width" }]
        });
        await expect(run("options", "pulley", "teeth=30T")).rejects.toThrow(
            "Tooth Count=30T isn't one of 18T, 24T"
        );
        await expect(run("options", "pulley", "bore=1")).rejects.toThrow(
            "no input bore"
        );
        await expect(
            run("options", "pulley", "teeth=24T", "simple=yes")
        ).rejects.toThrow("Simplified Model isn't an input");
        expect((await run("options", "old")).part).toBe("old");
        expect(sent).toEqual([]);
    });

    it("downloads one in what's chosen, and never the same one twice", async () => {
        const first = await run("download", "pulley", "teeth=24T");
        expect(readFileSync(first.files.step, "utf8")).toBe("ISO-10303-21;");
        expect(first.onshapeCalls).toBe(5);
        expect(sent.map(([path]) => path)).toEqual([
            "agent/step-export/insertable/pulley",
            "agent/step-export/tr",
            "agent/step-export/tr",
            "agent/step-export/tr/file"
        ]);
        expect(sent[0][1]).toEqual({
            selection: { teeth: "t24", width: "9 mm", simple: "false" }
        });
        const again = await run("download", "pulley", "teeth=24T");
        expect(again).toMatchObject({ files: first.files, onshapeCalls: 0 });
        expect(sent).toHaveLength(4);
        await expect(run("download", "screw")).rejects.toThrow("find and get");
    });

    it("exports an assembly from its link, through a failed look", async () => {
        const id = "0123456789abcdef01234567";
        const link = `https://team.onshape.com/documents/${id}/w/${id}/e/${id}?renderMode=0`;
        failing = 1;
        const { files } = await run("export", link);
        expect(readFileSync(files.step, "utf8")).toBe("ISO-10303-21;");
        expect(sent[0]).toEqual([
            "agent/assembly-export",
            {
                documentId: id,
                instanceType: "w",
                instanceId: id,
                elementId: id
            }
        ]);
        failing = 100;
        await expect(run("export", link)).rejects.toThrow("Oops");
        await expect(
            run("export", `https://cad.onshape.com/documents/${id}`)
        ).rejects.toThrow("Give the link to an assembly's tab");
    });

    it("says how a person allows it", async () => {
        isAllowed = false;
        expect(await run("download", "pulley")).toMatchObject({
            allowed: false,
            url: expect.stringContaining(`${APP}/aster/connect?key=`) as string
        });
        setTimeout(() => (isAllowed = true), 10_000);
        expect(await run("download", "pulley", "--wait")).toMatchObject({
            onshapeCalls: 5
        });
        expect(sent.at(-1)![0]).toBe("agent/step-export/tr/file");
    });
});
