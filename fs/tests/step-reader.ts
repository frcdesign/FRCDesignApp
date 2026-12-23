/**
 * STEP files read with OpenCascade (opencascade.js), the kernel most CAD programs' STEP readers are, or are like: what
 * another program makes of a file brepkit wrote. Its 50 MB of WebAssembly takes a few seconds to load.
 */

import type { OpenCascadeInstance, TDF_Label } from "opencascade.js";
import type { Vec3 } from "../src/eval/vectors.ts";

let loading: Promise<OpenCascadeInstance> | undefined;

export function loadStepReader(): Promise<OpenCascadeInstance> {
    // Its standard output is what it reports of each file it reads
    loading ??= import("opencascade.js/dist/node.js").then(({ default: init }) => init({ module: { print: () => {} } }));
    return loading;
}

export interface StepShape {
    /** In the file's units */
    bounds: [Vec3, Vec3];
    volume: number;
    isValid: boolean;
}

export async function readStep(bytes: Uint8Array): Promise<StepShape> {
    const oc = await loadStepReader();
    oc.FS.writeFile("/read.step", bytes);
    const reader = new oc.STEPControl_Reader_1();
    reader.ReadFile("/read.step");
    reader.TransferRoots(new oc.Message_ProgressRange_1());
    const shape = reader.OneShape();
    oc.FS.unlink("/read.step");
    const box = new oc.Bnd_Box_1();
    oc.BRepBndLib.AddOptimal(shape, box, false, false);
    const [lo, hi] = [box.CornerMin(), box.CornerMax()];
    const props = new oc.GProp_GProps_1();
    oc.BRepGProp.VolumeProperties_1(shape, props, false, false, false);
    return {
        bounds: [
            [lo.X(), lo.Y(), lo.Z()],
            [hi.X(), hi.Y(), hi.Z()]
        ],
        volume: props.Mass(),
        isValid: new oc.BRepCheck_Analyzer(shape, true, false).IsValid_2()
    };
}

export interface StepPart {
    name: string;
    /** `#rrggbb`, if it has one */
    color?: string;
    /** The colors of the faces with their own */
    faceColors: string[];
}

/** A STEP file's parts, with the names and colors a CAD program shows. */
export async function readStepParts(bytes: Uint8Array): Promise<StepPart[]> {
    const oc = await loadStepReader();
    oc.FS.writeFile("/read.step", bytes);
    const document = new oc.Handle_TDocStd_Document_2(new oc.TDocStd_Document(new oc.TCollection_ExtendedString_2("XmlOcaf", false)));
    const reader = new oc.STEPCAFControl_Reader_1();
    reader.SetNameMode(true);
    reader.SetColorMode(true);
    reader.ReadFile("/read.step");
    reader.Transfer_1(document, new oc.Message_ProgressRange_1());
    oc.FS.unlink("/read.step");
    const main = document.get().Main();
    const shapes = oc.XCAFDoc_DocumentTool.ShapeTool(main).get();
    const colors = oc.XCAFDoc_DocumentTool.ColorTool(main).get();
    const colorOf = (label: TDF_Label): string | undefined => {
        const color = new oc.Quantity_Color_1();
        // The typings give enums' members as {}: each is its enum's value
        for (const type of [oc.XCAFDoc_ColorType.XCAFDoc_ColorSurf, oc.XCAFDoc_ColorType.XCAFDoc_ColorGen]) {
            if (colors.GetColor_4(label, type as never, color)) return `#${oc.Quantity_Color.ColorToHex(color, false).ToCString().toLowerCase()}`;
        }
        return undefined;
    };
    const labels = new oc.TDF_LabelSequence_1();
    shapes.GetFreeShapes(labels);
    return Array.from({ length: labels.Length() }, (_, i) => {
        const label = labels.Value(i + 1);
        const attribute = new oc.Handle_TDF_Attribute_1();
        label.FindAttribute_1(oc.TDataStd_Name.GetID(), attribute);
        const text = (attribute.get() as InstanceType<OpenCascadeInstance["TDataStd_Name"]>).Get();
        const faces = new oc.TDF_LabelSequence_1();
        oc.XCAFDoc_ShapeTool.GetSubShapes(label, faces);
        return {
            name: decodeUtf8(new oc.TCollection_AsciiString_13(text, 0 as never).ToCString()),
            color: colorOf(label),
            faceColors: Array.from({ length: faces.Length() }, (_, k) => colorOf(faces.Value(k + 1))).filter((color) => color !== undefined)
        };
    });
}

/** OpenCascade's strings are UTF-8, which it returns a character to a byte. */
function decodeUtf8(text: string): string {
    return new TextDecoder().decode(Uint8Array.from(text, (character) => character.charCodeAt(0)));
}
