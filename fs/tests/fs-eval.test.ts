// Tests of the FeatureScript evaluator's semantics (fs/src/eval)
import { expect, it } from "vitest";
import { toDisplay, toPython } from "../src/eval/index.ts";
import { sharedEvaluator } from "../src/eval/testing.ts";
import { expectApprox, expectFSError } from "./eval-helpers.ts";

const HEADER = 'FeatureScript 2960;\nimport(path : "onshape/std/common.fs", version : "2960.0");\n';

function run(source: string, expression: string) {
    const evaluator = sharedEvaluator();
    const module = evaluator.source(HEADER + source);
    return evaluator.eval(expression, module);
}

it("values are copied", () => {
    const source = `
    export function f()
    {
        var a = [1, 2];
        var b = a;
        b[0] = 5;
        var m = { "x" : { "y" : 1 } };
        var n = m;
        n.x.y = 2;
        return [a[0], b[0], m.x.y, n.x.y];
    }
    `;
    expect(toPython(run(source, "f()"))).toEqual([1, 5, 1, 2]);
});

it("maps drop undefined and iterate in key order", () => {
    const source = `
    export function f()
    {
        var m = { "b" : 1, "a" : 2, "c" : undefined };
        m.b = undefined;
        m["d"] = 3;
        var keys = [];
        for (var key, value in m)
        {
            keys = append(keys, key);
        }
        return [size(m), keys];
    }
    `;
    expect(toPython(run(source, "f()"))).toEqual([2, ["a", "d"]]);
});

it("overloads choose the most specific", () => {
    const source = `
    export function describe(value) { return "anything"; }
    export function describe(value is number) { return "number"; }
    export function describe(value is ValueWithUnits) { return "value with units"; }
    export function describe(value is map) { return "map"; }
    `;
    expect(run(source, 'describe("x")')).toBe("anything");
    expect(run(source, "describe(1)")).toBe("number");
    expect(run(source, "describe(1 * inch)")).toBe("value with units");
    expect(run(source, "describe({})")).toBe("map");
});

it("operators choose by each call's types", () => {
    // Which overload is chosen is kept by the arguments' types, so the same operator on other types chooses again
    const source = `
    export type Pair typecheck function(value) { return value is map; };
    export operator+(a is Pair, b is Pair) returns Pair { return { "sum" : a.sum + b.sum } as Pair; }
    `;
    expect(toDisplay(run(source, "1 * inch + 1 * inch"))).toBe(toDisplay(run(source, "2 * inch")));
    expect(run(source, '(({ "sum" : 1 } as Pair) + ({ "sum" : 2 } as Pair)).sum')).toBe(3);
    expect(run(source, "1 + 2")).toBe(3);
    expectFSError(() => run(source, '({ "sum" : 1 } as Pair) + 1'), "Can't evaluate");
});

it("equality", () => {
    // Arrays and maps by their items, ignoring type tags, and numbers whether whole or not
    expect(run("", '{ "a" : [1, 2.0], "b" : { "c" : "d" } } == { "b" : { "c" : "d" }, "a" : [1.0, 2] }')).toBe(true);
    expect(run("", '{ "a" : [1, 2] } == { "a" : [1, 3] }')).toBe(false);
    expect(run("", '{ "a" : 1 } == { "a" : 1, "b" : 2 }')).toBe(false);
    expect(run("", '({ "a" : "b" } as LookupTablePath) == { "a" : "b" }')).toBe(true);
    expect(run("", "[1, 2] == [1, 2, 3]")).toBe(false);
    // Never equal to another kind of value
    expect(run("", "{} == undefined")).toBe(false);
    expect(run("", "[] == {}")).toBe(false);
    expect(run("", '[1] == "1"')).toBe(false);
});

it("the ternary is left-associative, as in Onshape", () => {
    expect(run("", "true ? false : true ? 1 : 2")).toBe(2);
    expect(run("", "true ? false : (true ? 1 : 2)")).toBe(false);
    expect(run("", "true ? false ? 1 : 2 : 3")).toBe(2);
});

it("units", () => {
    expectApprox(toPython(run("", "3 * inch + 2 * millimeter"), "millimeter"), 78.2);
    expectApprox(run("", "(2 * inch) / inch"), 2);
    expect(toDisplay(run("", "sqrt(4 * meter ^ 2)"))).toBe("2 meter");
    expectFSError(() => run("", "1 * inch + 1 * degree"), "precondition");
});

it("predicates and preconditions", () => {
    const source = `
    export predicate isSmall(value)
    {
        value is number;
        value < 10;
    }
    export function half(value is number) returns number
    precondition value % 2 == 0;
    {
        return value / 2;
    }
    `;
    expect(run(source, "isSmall(3)")).toBe(true);
    expect(run(source, "isSmall(30)")).toBe(false);
    expect(run(source, 'isSmall("x")')).toBe(false);
    expect(run(source, "half(4)")).toBe(2);
    expectFSError(() => run(source, "half(3)"), "precondition of half");
});

it("types and casts", () => {
    const source = `
    export type Even typecheck isEven;
    export predicate isEven(value)
    {
        value is number;
        value % 2 == 0;
    }
    `;
    expect(run(source, "4 as Even is Even")).toBe(true);
    expect(run(source, "4 is Even")).toBe(false);
    expectFSError(() => run(source, "3 as Even"), "typecheck");
});

it("errors and try", () => {
    const source = `
    export function f(fail is boolean)
    {
        if (fail)
            throw regenError("It failed.", ["x"]);
        return "fine";
    }
    export function caught()
    {
        try
        {
            f(true);
        }
        catch (error)
        {
            return error.customMessage;
        }
    }
    `;
    expect(run(source, "caught()")).toBe("It failed.");
    expect(run(source, "try(f(true))")).toBeUndefined();
    expectFSError(() => run(source, "f(true)"), "It failed.");
});

it("closures, boxes, and switch", () => {
    const source = `
    export function counter()
    {
        var count = new box(0);
        const add = function(n) { count[] += n; };
        add(2);
        add(3);
        return count[];
    }
    export function name(value is number)
    {
        return switch (value) { 1 : "one", 2 : "two" };
    }
    `;
    expect(run(source, "counter()")).toBe(5);
    expect(run(source, "name(2)")).toBe("two");
    expect(run(source, "name(3)")).toBeUndefined();
    expect(toPython(run("", "mapArray([1, 2], x => x * 10)"))).toEqual([10, 20]);
});

it("enums sort by ordinal", () => {
    const source = `
    export enum Size { SMALL, LARGE }
    export function first()
    {
        for (var key, value in { Size.LARGE : 1, Size.SMALL : 2 })
            return key;
    }
    `;
    expect(toDisplay(run(source, "first()"))).toBe("SMALL");
});

it("enums are maps of their members", () => {
    const source = `
    export enum Size { SMALL, LARGE }
    export function names()
    {
        var found = [];
        for (var member in Size)
            found = append(found, member.key);
        return found;
    }
    `;
    expect(toPython(run(source, "names()"))).toEqual(["LARGE", "SMALL"]);
    expect(toDisplay(run(source, "values(Size)[1]"))).toBe("SMALL");
    expect(toDisplay(run(source, "Size.LARGE"))).toBe("LARGE");
    expect(run(source, "Size.LARGE is Size")).toBe(true);
});

it("enum values cast to enums with their name", () => {
    const source = `
    export enum Size { SMALL, LARGE }
    export enum Fit { SMALL, LOOSE }
    `;
    expect(run(source, "(Size.SMALL as Fit) == Fit.SMALL")).toBe(true);
    expectFSError(() => run(source, "Size.LARGE as Fit"), "isn't a Fit");
});

it("unavailable builtins say so", () => {
    expectFSError(
        () => run("", "evDistance(newContext(), { side0 : vector(0, 0, 0) * meter, side1 : vector(1, 0, 0) * meter })"),
        "@evDistance isn't available"
    );
});

it("integer ranges are whole numbers", () => {
    // So their values index arrays and name things exactly, as std's examples have them
    expect(toPython(run("", "range(0, 49)"))).toEqual(Array.from({ length: 50 }, (_, i) => i));
    expect(toPython(run("", "range(0, 10, 6)"))).toEqual([0, 2, 4, 6, 8, 10]);
    expect(toPython(run("", "range(0, 4.5, 4)"))).toEqual([0, 1.5, 3, 4.5]);
});
