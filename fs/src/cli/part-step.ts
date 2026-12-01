/**
 * A built part as a STEP file: its parts (solids), each named as its `NAME` property and colored as its appearance (a
 * face with its own, like a nylock's insert, keeps it), in millimeters, written with OpenCascade's XDE. Mate connectors
 * and cosmetic threads aren't STEP geometry, so they're left out (the metadata `fs render` writes beside it lists them).
 */

import { occ, toPlain, type GeometryModel } from "../eval/geometry.ts";
import { colorOf, type Color } from "./part-mesh.ts";

/** The STEP file's bytes. */
export function stepFile(model: GeometryModel): Uint8Array {
    const oc = occ();
    const parts = model.parts();
    if (!parts.length) throw new Error("It made no parts");
    const document = new oc.Handle_TDocStd_Document_2(new oc.TDocStd_Document(new oc.TCollection_ExtendedString_2("XmlOcaf", false)));
    // The model is in meters, as Onshape's is; the file is in millimeters
    oc.XCAFDoc_DocumentTool.SetLengthUnit_1(document, 1);
    const main = document.get().Main();
    const shapes = oc.XCAFDoc_DocumentTool.ShapeTool(main).get();
    const colors = oc.XCAFDoc_DocumentTool.ColorTool(main).get();
    // The typings give enums' members as {}: each is its enum's value
    const surface = oc.XCAFDoc_ColorType.XCAFDoc_ColorSurf as never;
    // Appearances are sRGB, as a page's colors are
    const quantity = (color: Color) => new oc.Quantity_Color_3(color[0], color[1], color[2], oc.Quantity_TypeOfColor.Quantity_TOC_sRGB as never);
    for (const body of parts) {
        const label = shapes.AddShape(body.shape!, false, true);
        const name = body.properties.get("NAME");
        if (name !== undefined) oc.TDataStd_Name.Set_1(label, new oc.TCollection_ExtendedString_2(String(toPlain(name)), true));
        const color = colorOf(body.properties.get("APPEARANCE"));
        if (color !== undefined) colors.SetColor_2(label, quantity(color), surface);
        for (const tid of body.faces) {
            const faceColor = colorOf(model.faceProperties.get(tid)?.get("APPEARANCE"));
            if (faceColor === undefined || faceColor.join() === color?.join()) continue;
            const face = shapes.AddSubShape_1(label, model.entities.get(tid)!.shape);
            if (!face.IsNull()) colors.SetColor_2(face, quantity(faceColor), surface);
        }
    }
    oc.Interface_Static.SetCVal("write.step.unit", "MM");
    const writer = new oc.STEPCAFControl_Writer_1();
    writer.SetNameMode(true);
    writer.SetColorMode(true);
    // No "multi" file name: a name, even an empty one, writes each part to a file of its own, referenced from this one
    if (!writer.Transfer_1(document, oc.STEPControl_StepModelType.STEPControl_AsIs as never, null as never, new oc.Message_ProgressRange_1())) {
        throw new Error("OpenCascade couldn't write it as STEP");
    }
    const path = "/part.step";
    if (writer.Write(path) !== oc.IFSelect_ReturnStatus.IFSelect_RetDone) throw new Error("OpenCascade couldn't write its STEP file");
    const text = new TextDecoder().decode(oc.FS.readFile(path));
    oc.FS.unlink(path);
    writer.delete();
    // OpenCascade stamps the header with the time; a fixed one makes a render's bytes depend on its inputs alone
    return new TextEncoder().encode(text.replace(/^(FILE_NAME\('[^']*',)'[^']*'/m, "$1'1970-01-01T00:00:00'"));
}
