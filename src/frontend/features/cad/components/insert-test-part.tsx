import { Menu } from "@mantine/core";
import { WrenchIcon } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import { type ReactNode } from "react";
import {
    CAD_TEST_PART,
    CadHost,
    toCadPartInfo
} from "@backend/features/cad/contract";
import type { PageMesh } from "../../../../../fs/src/cli/page-mesh.ts";
import { handleAppError } from "../../../lib/errors";
import {
    showErrorToast,
    showLoadingToast,
    showSuccessToast,
    showWarningToast
} from "../../../lib/notifications";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { insertIntoCad } from "../bridge";
import { type CadDecal, cadDecals, SolidworksMapping } from "../decals";
import { fetchText, fixable } from "../queries";

const TOAST_ID = "cad-test-part";

/** Every second round decal wraps the other way, to see which SOLIDWORKS gets right. */
function withBothWraps(decals: CadDecal[]): CadDecal[] {
    let round = 0;
    return decals.map((decal) =>
        "mapping" in decal &&
        decal.mapping === SolidworksMapping.CYLINDRICAL &&
        round++ % 2 === 1
            ? { ...decal, mapping: SolidworksMapping.SURFACE }
            : decal
    );
}

async function insertTestPart(host: CadHost) {
    const [step, metadata, mesh] = await Promise.all(
        [CAD_TEST_PART.step, CAD_TEST_PART.metadata, CAD_TEST_PART.mesh].map(
            fetchText
        )
    );
    const info = toCadPartInfo(JSON.parse(metadata));
    const name = info.name ?? "Test part";
    const { decalProblem } = await insertIntoCad(host, {
        // New each time, so the add-in never reuses one an older page placed
        fileKey: `test${Date.now().toString(36)}`,
        part: { ...info, name },
        step,
        decals: withBothWraps(cadDecals(host, JSON.parse(mesh) as PageMesh))
    });
    return { name, decalProblem };
}

interface InsertTestPartItemProps {
    host: CadHost;
}

/** Staging's menu in SOLIDWORKS and Fusion: a part to try the add-in with. */
export function InsertTestPartItem(props: InsertTestPartItemProps): ReactNode {
    const { host } = props;
    const name = m.cadTestPart();
    const mutation = useMutation({
        mutationFn: () => {
            showLoadingToast(m.insertInserting({ name }), TOAST_ID);
            return insertTestPart(host);
        },
        onSuccess: (inserted) => {
            const { decalProblem: problem } = inserted;
            if (problem === undefined) {
                showSuccessToast(m.insertSucceeded(inserted), TOAST_ID);
                return;
            }
            showWarningToast(
                m.cadTestPartProblem({ name: inserted.name, problem }),
                TOAST_ID,
                { autoClose: false }
            );
        },
        onError: (error) => {
            const message = fixable(error, host);
            if (message === undefined) {
                handleAppError(error, m.insertFailed({ name }), TOAST_ID);
                return;
            }
            showErrorToast(message, TOAST_ID);
        }
    });
    return (
        <Menu.Item
            leftSection={<WrenchIcon size={IconSize.MEDIUM} />}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
        >
            {m.cadInsertTestPart()}
        </Menu.Item>
    );
}
