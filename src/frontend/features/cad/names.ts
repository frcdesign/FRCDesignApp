import { CadHost } from "@backend/features/cad/contract";
import { m } from "../../paraglide/messages";

export function getCadName(host: CadHost): string {
    switch (host) {
        case CadHost.SOLIDWORKS:
            return m.cadSolidworks();
        case CadHost.FUSION:
            return m.cadFusion();
    }
}
