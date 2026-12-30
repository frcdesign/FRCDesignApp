import { Button } from "@mantine/core";
import { type ReactNode } from "react";
import { m } from "../../../paraglide/messages";
import { useNeedsIdentity } from "../../auth/access-level";
import { useSignIn } from "../use-sign-in";

export function SignInButton(): ReactNode {
    const needsIdentity = useNeedsIdentity();
    const signIn = useSignIn();
    if (!needsIdentity) return null;
    return (
        <Button variant="outline" size="sm" my="auto" onClick={signIn}>
            {m.asterSignInButton()}
        </Button>
    );
}
