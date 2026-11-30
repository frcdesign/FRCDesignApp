import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ElementType } from "@backend/lib/onshape/element-type";
import { setEmulatedElementType, useDeploymentDemo } from "./onshape-emulation";
import {
    useDemoReadOnly,
    useOnshapeLaunch,
    useTargetElement
} from "./onshape-params";

const DEMO = {
    documentId: "a".repeat(24),
    workspaceId: "b".repeat(24),
    partStudioId: "c".repeat(24),
    assemblyId: "d".repeat(24)
};

function withDemo(demo = true): void {
    useDeploymentDemo.setState({ demo: demo ? DEMO : undefined });
}

function useDemo() {
    return { target: useTargetElement(), readOnly: useDemoReadOnly() };
}

describe("demo document mode", () => {
    it("opens the app in the demo document's real tab, read-only", () => {
        setEmulatedElementType(ElementType.ASSEMBLY);
        const { result } = (withDemo(), renderHook(useDemo));
        expect(result.current.target).toEqual({
            documentId: DEMO.documentId,
            instanceType: "w",
            instanceId: DEMO.workspaceId,
            elementId: DEMO.assemblyId,
            elementType: ElementType.ASSEMBLY
        });
        expect(result.current.readOnly).toBe("The demo document is read-only");
    });

    it("writes freely when Onshape itself launched the app", () => {
        setEmulatedElementType(ElementType.ASSEMBLY);
        useOnshapeLaunch.setState({
            documentId: "f".repeat(24),
            instanceType: "w",
            instanceId: "1".repeat(24),
            elementId: "2".repeat(24),
            elementType: ElementType.ASSEMBLY
        });
        const { result } = (withDemo(), renderHook(useDemo));
        expect(result.current.target?.documentId).toBe("f".repeat(24));
        expect(result.current.readOnly).toBeUndefined();
    });

    it("is read-only when Onshape itself launched the app in the demo document", () => {
        useOnshapeLaunch.setState({
            documentId: DEMO.documentId,
            instanceType: "w",
            instanceId: DEMO.workspaceId,
            elementId: DEMO.partStudioId,
            elementType: ElementType.PART_STUDIO
        });
        const { result } = (withDemo(), renderHook(useDemo));
        expect(result.current.readOnly).toBe("The demo document is read-only");
    });

    it("is off where no demo document is offered", () => {
        setEmulatedElementType(ElementType.PART_STUDIO);
        const { result } = (withDemo(false), renderHook(useDemo));
        expect(result.current.target?.documentId).toBe("0".repeat(24));
        expect(result.current.readOnly).toBeUndefined();
    });
});
