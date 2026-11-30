import { describe, expect, it } from "vitest";
import { checkProxyCall, documentOf, type ProxyGrant } from "./rules";

const PANEL = "a".repeat(24);
const SCRIPTS = "b".repeat(24);
const OTHER = "c".repeat(24);
const W = "1".repeat(24);
const E = "2".repeat(24);

const grant: ProxyGrant = {
    userId: "user",
    preview: "pr-7",
    documentId: PANEL,
    featureScriptDocumentId: SCRIPTS
};

function allowed(
    method: string,
    path: string,
    extra: Partial<ProxyGrant> = {}
): boolean {
    return checkProxyCall({ method, path }, { ...grant, ...extra }).allowed;
}

describe("the proxy's rules", () => {
    it("allows reads anywhere", () => {
        expect(
            allowed("GET", `/api/v17/documents/d/${OTHER}/w/${W}/elements`)
        ).toBe(true);
        expect(allowed("GET", "/api/v17/users/sessioninfo")).toBe(true);
        expect(allowed("GET", `/api/v17/documents/${OTHER}/acl`)).toBe(true);
    });

    it("allows writes to the panel's document and the FeatureScript document alone", () => {
        const insert = `/assemblies/d/${PANEL}/w/${W}/e/${E}/instances`;
        expect(allowed("POST", insert)).toBe(true);
        expect(
            allowed("POST", `/featurestudios/d/${SCRIPTS}/w/${W}/e/${E}`)
        ).toBe(true);
        expect(
            allowed("POST", `/featurestudios/d/${OTHER}/w/${W}/e/${E}`)
        ).toBe(false);
        expect(allowed("POST", `/api/v6/documents/d/${OTHER}/versions`)).toBe(
            false
        );
        expect(allowed("POST", insert, { documentId: undefined })).toBe(false);
    });

    it("allows computing anywhere unless it stores into the document", () => {
        const evaluate = `/partstudios/d/${OTHER}/v/${W}/e/${E}/featurescript`;
        expect(allowed("POST", evaluate)).toBe(true);
        const translate = `/partstudios/d/${OTHER}/w/${W}/e/${E}/translations`;
        expect(allowed("POST", translate)).toBe(true);
        expect(
            checkProxyCall(
                { method: "POST", path: translate, storesInDocument: true },
                grant
            ).allowed
        ).toBe(false);
    });

    it("never deletes a document, tab or workspace, even the panel's", () => {
        expect(allowed("DELETE", `/documents/${PANEL}`)).toBe(false);
        expect(allowed("DELETE", `/elements/d/${PANEL}/w/${W}/e/${E}`)).toBe(
            false
        );
        expect(allowed("DELETE", `/documents/d/${PANEL}/workspaces/${W}`)).toBe(
            false
        );
        expect(
            allowed(
                "DELETE",
                `/assemblies/d/${PANEL}/w/${W}/e/${E}/instance/nodeid/x`
            )
        ).toBe(true);
    });

    it("refuses sharing, permissions, teams and account writes", () => {
        expect(allowed("POST", `/documents/${PANEL}/share`)).toBe(false);
        expect(allowed("POST", `/documents/${PANEL}/acl`)).toBe(false);
        expect(allowed("POST", "/teams/x/members")).toBe(false);
        expect(allowed("POST", "/webhooks")).toBe(false);
        expect(allowed("POST", "/documents")).toBe(false);
        expect(
            allowed("POST", `/documents/${PANEL}/workspaces/${W}/copy`)
        ).toBe(false);
    });

    it("keeps the demo document read-only, even opened in the panel", () => {
        const path = `/documents/d/${PANEL}/versions`;
        expect(checkProxyCall({ method: "POST", path }, grant, PANEL)).toEqual({
            allowed: false,
            reason: "The demo document is read-only"
        });
        expect(
            checkProxyCall({ method: "GET", path }, grant, PANEL).allowed
        ).toBe(true);
    });

    it("limits the seed's grant to reading the seed's documents", () => {
        const seed: Partial<ProxyGrant> = {
            documentId: undefined,
            featureScriptDocumentId: undefined,
            readDocumentIds: [OTHER]
        };
        expect(
            allowed("GET", `/documents/d/${OTHER}/w/${W}/elements`, seed)
        ).toBe(true);
        expect(
            allowed("GET", `/documents/d/${PANEL}/w/${W}/elements`, seed)
        ).toBe(false);
        expect(allowed("GET", "/users/sessioninfo", seed)).toBe(true);
    });

    it("finds the document in either path shape", () => {
        expect(documentOf(`/api/v17/documents/${PANEL}?x=1`)).toBe(PANEL);
        expect(documentOf(`/partstudios/d/${PANEL}/w/${W}`)).toBe(PANEL);
        expect(documentOf("/users/sessioninfo")).toBeUndefined();
    });
});
