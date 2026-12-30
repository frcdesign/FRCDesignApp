import { SignInIcon } from "@phosphor-icons/react";
import { AppTitle } from "../../components/app-title";
import { openAppModal } from "../../components/open-app-modal";
import { IconSize } from "../../lib/style-constants";
import { m } from "../../paraglide/messages";
import { useAccessData } from "../auth/access-level";
import { startSignIn } from "../auth/sign-in";
import { SignInForm } from "./components/sign-in-form";

/** What a sign-in button does where an account will do: asks how, or goes to Onshape where that's the only way. */
export function useSignIn(): () => void {
    const { canSignInByEmail } = useAccessData();
    return canSignInByEmail ? openSignIn : startSignIn;
}

function openSignIn(): void {
    openAppModal({
        title: (
            <AppTitle
                title={m.accountSignInTitle()}
                icon={<SignInIcon size={IconSize.MEDIUM} />}
            />
        ),
        size: 400,
        children: <SignInForm />
    });
}
