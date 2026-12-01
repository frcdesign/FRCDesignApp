import { afterEach, describe, expect, it } from "vitest";
import { ApiError } from "../api-error";
import { OAuthApi } from "./client";
import { refuseReadOnlyWrite, setReadOnlyDocument } from "./read-only";

const DEMO = "d".repeat(24);
const OTHER = "e".repeat(24);
const ELEMENT = `/d/${DEMO}/w/${"1".repeat(24)}/e/${"2".repeat(24)}`;

afterEach(() => setReadOnlyDocument(() => undefined));

describe("the demo document's guard", () => {
    it("lets reads of the demo document through, read-only POSTs included", () => {
        setReadOnlyDocument(() => DEMO);
        expect(() =>
            refuseReadOnlyWrite("GET", `/partstudios${ELEMENT}/features`)
        ).not.toThrow();
        expect(() =>
            refuseReadOnlyWrite("POST", `/partstudios${ELEMENT}/featurescript`)
        ).not.toThrow();
        expect(() =>
            refuseReadOnlyWrite("POST", `/partstudios${ELEMENT}/translations`)
        ).not.toThrow();
    });

    it("refuses anything that would change it, as a handled error", () => {
        setReadOnlyDocument(() => DEMO);
        for (const [method, path] of [
            ["POST", `/assemblies${ELEMENT}/features`],
            ["POST", `/partstudios${ELEMENT}/features`],
            ["POST", `/assemblies${ELEMENT}/transformedinstances`],
            ["POST", `/documents/d/${DEMO}/versions`],
            ["DELETE", `/assemblies${ELEMENT}/features/featureid/f1`]
        ]) {
            expect(() => refuseReadOnlyWrite(method, path)).toThrow(ApiError);
        }
    });

    it("leaves every other document, and everything when unset", () => {
        setReadOnlyDocument(() => DEMO);
        expect(() =>
            refuseReadOnlyWrite(
                "POST",
                `/assemblies/d/${OTHER}/w/x/e/y/features`
            )
        ).not.toThrow();
        setReadOnlyDocument(() => undefined);
        expect(() =>
            refuseReadOnlyWrite("POST", `/assemblies${ELEMENT}/features`)
        ).not.toThrow();
    });

    it("stops the call before it reaches Onshape", async () => {
        setReadOnlyDocument(() => DEMO);
        let sent = 0;
        class CountingApi extends OAuthApi {
            protected override _request(): Promise<Response> {
                sent++;
                return Promise.resolve(new Response("{}"));
            }
        }
        const api = new CountingApi("token", () => Promise.resolve("token"));
        await expect(
            api.post(`/assemblies${ELEMENT}/features`)
        ).rejects.toThrow("The demo document is read-only");
        await api.get(`/assemblies${ELEMENT}`);
        expect(sent).toBe(1);
    });
});
