/**
 * Runs in the sandbox ahead of a check, and makes what its `check` is given from what `scripts.ts` knows. What a check can
 * read is public: references/checks.md lists it, and docs/architecture/assemblies.md says how to change it.
 */
globalThis.start = (module, facts, retired, isQuery = false) => {
    const noted = new Set();

    const ask = (name, ...args) => {
        const { answer, error } = JSON.parse(
            globalThis.askHost(name, JSON.stringify(args))
        );
        if (error !== undefined) throw new TypeError(error);
        return answer;
    };

    /** Refuses a field that isn't there, since a misspelled one would only make a check find nothing. */
    const strict = (kind, target) =>
        new Proxy(target, {
            get(fields, key) {
                const isThere = key in fields;
                const instead =
                    typeof key === "string"
                        ? retired[`${kind}.${key}`]
                        : undefined;
                if (isThere && instead) noted.add(`${kind}.${key}`);
                if (isThere || typeof key === "symbol" || key === "toJSON") {
                    return fields[key];
                }
                throw new TypeError(
                    `${kind} has no ${key}. ${instead ?? `It has ${Object.keys(fields).join(", ")}`}`
                );
            }
        });

    /** A field worked out the first time it's read. */
    const lazy = (target, key, make) =>
        Object.defineProperty(target, key, {
            enumerable: true,
            configurable: true,
            get() {
                const value = make();
                Object.defineProperty(target, key, { value, enumerable: true });
                return value;
            }
        });

    const known = new WeakMap();
    const poses = new Map();

    const knownPart = (part) => {
        const place = known.get(part);
        if (place) return place;
        throw new TypeError(
            "That isn't a part. Give one from parts, shafts, bearings or fasteners"
        );
    };

    const numbersOf = (some) => some.map((part) => knownPart(part).i);

    const inPose = (pose) => {
        if (poses.has(pose)) return poses.get(pose);
        if (!facts.poses.includes(pose)) {
            throw new TypeError(
                `There's no pose ${pose}. There are: ${facts.poses.join(", ")}`
            );
        }
        const all = [];
        poses.set(pose, all);
        let placed;
        const place = (i) => (placed ??= ask("places", pose))[i];
        const at = (numbers) => numbers.map((i) => all[i]);
        facts.parts.forEach((fact, i) => {
            const { seat, joined, holds, nuts, bearings, ...rest } = fact;
            const part = {};
            for (const [key, value] of Object.entries(rest)) {
                part[key] = value ?? undefined;
            }
            lazy(part, "at", () => strict("at", place(i).at));
            lazy(part, "boxMm", () => place(i).boxMm);
            lazy(part, "middleMm", () => place(i).middleMm);
            lazy(part, "holes", () =>
                ask("holes", i, pose).map((hole) => strict("hole", hole))
            );
            lazy(part, "seat", () => all[seat]);
            lazy(part, "joined", () => at(facts.groups[joined]));
            lazy(part, "holds", () => at(holds));
            lazy(part, "nuts", () => at(nuts));
            lazy(part, "bearings", () =>
                bearings.map(([bearing, alongMm]) =>
                    strict("bearing", { part: all[bearing], alongMm })
                )
            );
            // A query's answer names a part, rather than holding all it's joined to
            Object.defineProperty(part, "toJSON", { value: () => part.id });
            const made = strict("part", part);
            known.set(made, { i, pose });
            all.push(made);
        });
        return all;
    };

    const parts = inPose("start");
    const sortedOut = (kind) => parts.filter((_, i) => facts[kind].includes(i));

    /** Without its nulls, which are what it doesn't have. */
    const given = (kind, fields) =>
        strict(
            kind,
            Object.fromEntries(
                Object.entries(fields).map(([key, value]) => [
                    key,
                    value ?? undefined
                ])
            )
        );
    const partsAt = (numbers) => numbers.map((i) => parts[i]);
    const inEachPose = (values) => values && strict("a pose's value", values);

    /** What only a query is given, so that a team's checks don't come to need it. */
    const forQuery = isQuery && {
        touching(part, byMm = 0.05) {
            const { i, pose } = knownPart(part);
            const all = inPose(pose);
            return ask("touching", i, pose, byMm).map((n) => all[n]);
        }
    };
    const ending = module.default.check(
        strict("check's input", {
            ...forQuery,
            name: facts.name,
            kind: facts.kind ?? undefined,
            units: facts.units,
            poses: facts.poses,
            frameMm: facts.frameMm ?? undefined,
            standsOnMm: facts.standsOnMm ?? undefined,
            parts,
            shafts: sortedOut("shafts"),
            bearings: sortedOut("bearings"),
            fasteners: sortedOut("fasteners"),
            runs: facts.runs.map((run) =>
                given("run", {
                    ...run,
                    around: partsAt(run.around),
                    teeth: run.teeth.map((teeth) => teeth ?? undefined),
                    tensioner: partsAt(run.tensioner)[0],
                    fixedTo: partsAt(run.fixedTo)
                })
            ),
            springs: facts.springs.map((spring) =>
                given("spring", {
                    ...spring,
                    on: partsAt(spring.on),
                    lengthMm: inEachPose(spring.lengthMm),
                    forceN: inEachPose(spring.forceN)
                })
            ),
            joints: facts.joints.map((joint) =>
                given("joint", {
                    ...joint,
                    amounts: inEachPose(joint.amounts),
                    carries: joint.carries && partsAt(joint.carries),
                    motors: joint.motors.map((motor) =>
                        given("motor", { ...motor, part: parts[motor.part] })
                    )
                })
            ),
            meshes: facts.meshes.map((mesh) =>
                strict("mesh", { ...mesh, parts: partsAt(mesh.parts) })
            ),
            inPose,
            centerOfMass(pose = "start") {
                let massGrams = 0;
                const sum = [0, 0, 0];
                for (const part of inPose(pose)) {
                    const grams = part.massGrams ?? 0;
                    massGrams += grams;
                    for (const axis of [0, 1, 2]) {
                        sum[axis] += grams * part.middleMm[axis];
                    }
                }
                if (!massGrams) return undefined;
                return strict("centerOfMass", {
                    atMm: sum.map((value) => value / massGrams),
                    massGrams
                });
            },
            hits(part, others, byMm = [0, 0, 0]) {
                const { i, pose } = knownPart(part);
                const numbers = numbersOf(others);
                const all = inPose(pose);
                return ask("hits", i, pose, numbers, byMm).map((n) => all[n]);
            },
            canSlide(part, way, stops) {
                const { i, pose } = knownPart(part);
                const numbers = numbersOf(stops);
                return ask("canSlide", i, pose, way, numbers);
            },
            length: (mm) => ask("length", mm),
            listed: (some) => ask("listed", numbersOf(some)),
            report(finding) {
                const ids = numbersOf(finding.parts ?? []);
                ask("report", { ...finding, parts: ids });
            }
        })
    );
    if (typeof ending?.then === "function") {
        throw new TypeError("check can't be async");
    }
    if (isQuery) return JSON.stringify(ending) ?? "null";
    return JSON.stringify([...noted]);
};
