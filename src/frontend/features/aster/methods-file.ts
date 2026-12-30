import type {
    MethodIn,
    MethodsFile
} from "@backend/features/aster/methods-contract";
import { ApiErrorKind } from "@backend/lib/api-error";
import { AppError } from "../../lib/errors";
import { m } from "../../paraglide/messages";

/** The methods in a file. The server checks each as it does one that's typed. */
export function readMethodsFile(text: string): MethodIn[] {
    let read: Partial<MethodsFile> | null;
    try {
        read = JSON.parse(text) as Partial<MethodsFile> | null;
    } catch {
        read = null;
    }
    if (!Array.isArray(read?.methods) || read.methods.length === 0) {
        throw new AppError({
            kind: ApiErrorKind.HANDLED,
            message: m.asterMethodsFileInvalid()
        });
    }
    return read.methods;
}
