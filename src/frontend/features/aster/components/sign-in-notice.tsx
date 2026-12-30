import { Button } from "@mantine/core";
import { SignInIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { type ReactNode } from "react";
import { PageNotice, SectionNotice } from "../../../components/app-notice";
import { IconSize } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useSignIn } from "../../accounts/use-sign-in";

interface SignInNoticeProps {
    /** What signing in is for. */
    title: string;
    /** Whether it stands in for the whole page. @default false */
    isPage?: boolean;
}

export function SignInNotice(props: SignInNoticeProps): ReactNode {
    const { title, isPage = false } = props;
    const signIn = useSignIn();
    const Notice = isPage ? PageNotice : SectionNotice;
    return (
        <Notice
            icon={<UsersThreeIcon size={IconSize.SECTION} />}
            title={title}
            action={
                <Button leftSection={<SignInIcon />} onClick={signIn}>
                    {m.asterSignInButton()}
                </Button>
            }
        />
    );
}
