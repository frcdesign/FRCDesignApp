import { m } from "../../paraglide/messages";
import type { Network } from "./connections";
import type { DeviceKind } from "./electrical";

export function networkName(network: Network): string {
    switch (network) {
        case "power":
            return m.connectionsPower();
        case "can":
            return m.connectionsCan();
        case "ethernet":
            return m.connectionsEthernet();
        case "other":
            return m.connectionsOther();
    }
}

export function deviceKindName(kind: DeviceKind): string {
    switch (kind) {
        case "power":
            return m.electricalPower();
        case "motors":
            return m.electricalMotors();
        case "control":
            return m.electricalControl();
        case "sensors":
            return m.electricalSensors();
        case "other":
            return m.electricalOther();
    }
}
