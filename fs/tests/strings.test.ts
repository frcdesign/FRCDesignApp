/** Tests for the strings features show: reading them, their strings files, and their wording. */

import { expect, it } from "vitest";

import { stringsFiles, unknownWriteupMessages } from "../src/cli/strings.ts";
import { Project } from "../src/lsp/project.ts";
import { wordingProblems } from "../src/lsp/wording.ts";
import { MemoryFiles } from "../src/util/files.ts";

const FEATURE = `FeatureScript 1;
import(path : "shared.fs", version : "");
export enum Placement
{
    annotation { "Name" : "Edge" }
    EDGE,
    annotation { "Name" : "Up to face" }
    FACE
}

const TRY_AGAIN = " Try again.";

annotation { "Feature Type Name" : "Widget", "Feature Type Description" : "Makes " ~ "widgets.<br><br>By us." }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition
    {
        annotation { "Name" : "Placement" }
        definition.placement is Placement;
        annotation { "Group Name" : "Size", "Collapsed By Default" : false }
        {
            annotation { "Name" : "Depth", "Description" : "How deep it goes." }
            isLength(definition.depth, LENGTH_BOUNDS);
            annotation { "Name" : "Set by logic", "UIHint" : UIHint.ALWAYS_HIDDEN }
            definition.hidden is boolean;
        }
        annotation { "Name" : "Holes", "Item name" : "hole", "Item label template" : "#size hole" }
        definition.holes is array;
        for (var hole in definition.holes)
        {
            annotation { "Name" : "Diameter" }
            isLength(hole.size, LENGTH_BOUNDS);
        }
        locationPredicate(definition, "widget");
    }
    {
        checkEdges(context, definition, "edges", "Select edges.");
        const name = definition.stock.name;
        if (definition.depth < 0)
        {
            throw regenError("The " ~ name ~ " is too " ~ (definition.long ? "long" : "short") ~ "." ~ TRY_AGAIN, ["depth"]);
        }
        reportFeatureWarning(context, id, definition.long ? "Careful." : flatMessage("widget"));
        reportFeatureInfo(context, id, "Move it " ~ toString(definition.boltCount) ~ " along" ~ (definition.long ? ", twice" : "") ~ ".");
        const failure = { "message" : "Failed to cut the groove." };
        throw regenError(failure.message);
    });
`;

const SHARED = `FeatureScript 1;
export predicate locationPredicate(definition is map, name is string)
{
    annotation { "Name" : "Point to place " ~ name }
    definition.location is Query;
}

export predicate unusedPredicate(definition is map)
{
    annotation { "Name" : "Unused" }
    definition.unused is Query;
}

export function checkEdges(context is Context, definition is map, parameter is string, message is string)
{
    verifyNonemptyQuery(context, definition, parameter, message);
    println("Nothing a user sees, this.");
    throw regenError(ErrorStringEnum.CANNOT_BE_EMPTY);
}

export function flatMessage(name is string) returns string
{
    return "Ends of " ~ name ~ " must be flat.";
}

export function unused()
{
    throw regenError("Never shown.");
}
`;

function projectOf(files: Record<string, string>, partDirs: string[] = []): { files: MemoryFiles; project: Project } {
    const memory = new MemoryFiles(Object.fromEntries(Object.entries(files).map(([path, text]) => [`/code/${path}`, text])), "/");
    return { files: memory, project: new Project(memory, "/", "/code", "/fs-studios.json", null, [], partDirs) };
}

it("a feature's strings file lists what it shows, and only that", () => {
    const { files, project } = projectOf({ "widget.fs": FEATURE, "shared.fs": SHARED });
    const [strings, ...others] = stringsFiles(project, project.modules());
    expect(others).toEqual([]);
    expect(strings!.path).toBe("/code/widget.strings.txt");
    expect(strings!.changed).toBe(true);
    expect(strings!.text).toBe(`Generated from widget.fs by \`fs gen\` -- DO NOT EDIT

Widget
======
Makes widgets.
By us.

Dialog
    Placement: Edge | Up to face
    [Size]
        Depth
            "How deep it goes."
    Holes
        Each item: hole, #size hole
        Diameter
    Point to place widget

Messages
    error:   Select edges.
    error:   The <name> is too <long|short>. Try again.
    warning: Careful.
    warning: Ends of widget must be flat.
    info:    Move it <bolt count> along[, twice].
    message: Failed to cut the groove.

Messages from shared.fs
    error:   CANNOT_BE_EMPTY  (Onshape's)
`);

    files.write(strings!.path, strings!.text.replaceAll("\n", "\r\n"));
    expect(stringsFiles(project, project.modules())[0]!.changed).toBe(false);
});

it("a writeup's messages are ones its feature shows", () => {
    const { project } = projectOf({
        "widget.fs": FEATURE,
        "shared.fs": SHARED,
        "widget.md": `# Widget

| Message | When |
| --- | --- |
| Select edges. / Careful. | always |
| The \`<stock>\` is too long. Try again. | \`depth\` is negative |
| std's \`CANNOT_BE_EMPTY\` | never |
| Select an edge. | reworded |

| Part | Name |
| --- | --- |
| Not a message. | a part |
`
    });
    expect(unknownWriteupMessages(project, project.modules())).toEqual([
        { path: "/code/widget.md", line: 8, message: "Select an edge." }
    ]);
});

it("a part set's messages aren't listed or checked, but its labels are", () => {
    const { project } = projectOf(
        {
            "parts/widget.fs": FEATURE.replace('"Depth"', '"Depth Of Hole"').replace('"Select edges."', '"Select edges"'),
            "shared.fs": SHARED,
            "parts/widget.md": "# Widget\n\n| Message | When |\n| --- | --- |\n| Select an edge. | reworded |\n"
        },
        ["/code/parts"]
    );
    const [strings] = stringsFiles(project, project.modules());
    expect(strings!.text).toContain("Placement: Edge | Up to face");
    expect(strings!.text).not.toContain("Messages");
    expect(unknownWriteupMessages(project, project.modules())).toEqual([]);
    const module = project.modules().find((each) => each.path === "/code/parts/widget.fs")!;
    expect(wordingProblems(project, module).map((problem) => problem.code)).toEqual(["wording-case"]);
});

function codes(body: string, precondition = ""): string[] {
    const { project } = projectOf({
        "a.fs": `FeatureScript 1;
annotation { "Feature Type Name" : "Widget" }
export const widget = defineFeature(function(context is Context, id is Id, definition is map)
    precondition { ${precondition} }
    { ${body} });
`
    });
    return wordingProblems(project, project.modules()[0]!).map((problem) => problem.code.replace("wording-", ""));
}

it("wording: messages", () => {
    const message = (text: string): string[] => codes(`throw regenError(${text});`);
    expect(message('"Wall thickness is too large, decrease the value."')).toEqual([]);
    expect(message('"Select a Robot pulley from FRCDesign\'s Auto Assembly."')).toEqual([]);
    expect(message('"Select an edge"')).toEqual(["period"]);
    expect(message('"Select an edge" ~ (a ? "." : ", or a face")')).toEqual(["period"]);
    expect(message('"The wall is too thick."')).toEqual([]);
    // A value after a sentence's end needs no period, though one within a sentence does
    expect(message('"The wall fits." ~ note')).toEqual([]);
    expect(message('"The wall is " ~ note')).toEqual(["period"]);
    expect(message('"Select an edge, face, or point. Then, a plane."')).toEqual(["commas"]);
    expect(message('"Select an edge, or a face. Then, a plane."')).toEqual([]);
    expect(message('"Check the Wall thickness."')).toEqual(["case"]);
    expect(message('"Check Opposite direction."')).toEqual([]);
    expect(message('"Please select an edge."')).toEqual(["filler"]);
    expect(message('"Wall must be thicker than than the rib."')).toEqual(["repeated-word"]);
    expect(message('"Bore is on the axis, so it has no angle."')).toEqual(["clause"]);
    expect(message(`"${"long ".repeat(30)}message."`)).toEqual(["repeated-word", "length"]);
    expect(message("ErrorStringEnum.CANNOT_BE_EMPTY")).toEqual([]);
});

it("wording: labels and descriptions", () => {
    const parameter = (name: string, description?: string): string[] =>
        codes("", `annotation { "Name" : "${name}"${description ? `, "Description" : "${description}"` : ""} } definition.a is boolean;`);
    expect(parameter("Hex Lite shaft")).toEqual([]);
    expect(parameter("UltraHex")).toEqual([]);
    expect(parameter("Wall Thickness")).toEqual(["case"]);
    expect(parameter("Snap on", "Use a snap on design.")).toEqual(["restates"]);
    expect(parameter("Holes to modify", "A face of each hole to tap.")).toEqual([]);
    expect(parameter("Extend shaft", "Whether to make room for a spacer.")).toEqual(["filler"]);
});
