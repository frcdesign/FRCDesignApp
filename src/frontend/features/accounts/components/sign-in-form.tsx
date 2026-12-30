import { Button, Divider, TextInput } from "@mantine/core";
import { type ReactNode, type SubmitEvent, useState } from "react";
import {
    MAX_ACCOUNT_NAME_LENGTH,
    MAX_EMAIL_LENGTH,
    SIGN_IN_CODE_LENGTH
} from "@backend/features/accounts/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { startSignIn } from "../../auth/sign-in";
import {
    useEmailSignInMutation,
    useSaveAccountMutation,
    useSendCodeMutation
} from "../queries";

/** Onshape or an email address; then the code sent there, and a name the first time. */
export function SignInForm(): ReactNode {
    const modal = useAppModal();
    const [sentTo, setSentTo] = useState<string>();
    const [isNew, setIsNew] = useState(false);
    if (isNew) return <NameForm onDone={modal.close} />;
    if (sentTo === undefined) return <EmailForm onSent={setSentTo} />;
    return (
        <CodeForm
            email={sentTo}
            onBack={() => setSentTo(undefined)}
            onSignedIn={(name) => (name ? modal.close() : setIsNew(true))}
        />
    );
}

interface EmailFormProps {
    onSent: (email: string) => void;
}

function EmailForm(props: EmailFormProps): ReactNode {
    const { onSent } = props;
    const sendCode = useSendCodeMutation();
    const [email, setEmail] = useState("");
    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        const trimmed = email.trim();
        sendCode.mutate(
            { email: trimmed },
            { onSuccess: () => onSent(trimmed) }
        );
    };
    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <Button onClick={startSignIn}>
                    {m.accountSignInOnshape()}
                </Button>
                <Divider label={m.accountSignInOr()} />
                <TextInput
                    label={m.accountEmail()}
                    type="email"
                    autoComplete="email"
                    required
                    withAsterisk={false}
                    maxLength={MAX_EMAIL_LENGTH}
                    value={email}
                    onChange={(event) => setEmail(event.currentTarget.value)}
                />
                <Button
                    type="submit"
                    variant="default"
                    loading={sendCode.isPending}
                    disabled={!email.trim()}
                >
                    {m.accountSendCode()}
                </Button>
            </AppModalBody>
        </form>
    );
}

interface CodeFormProps {
    email: string;
    onBack: () => void;
    /** With their name, empty for a new account. */
    onSignedIn: (name: string) => void;
}

function CodeForm(props: CodeFormProps): ReactNode {
    const { email, onBack, onSignedIn } = props;
    const signIn = useEmailSignInMutation();
    const [code, setCode] = useState("");
    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        signIn.mutate(
            { email, code },
            { onSuccess: ({ name }) => onSignedIn(name) }
        );
    };
    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <TextInput
                    label={m.accountCode()}
                    description={m.accountCodeSent({ email })}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    value={code}
                    onChange={(event) =>
                        setCode(
                            event.currentTarget.value
                                .replace(/\D/g, "")
                                .slice(0, SIGN_IN_CODE_LENGTH)
                        )
                    }
                />
            </AppModalBody>
            <AppModalFooter>
                <Button variant="default" onClick={onBack}>
                    {m.accountOtherEmail()}
                </Button>
                <Button
                    type="submit"
                    loading={signIn.isPending}
                    disabled={code.length !== SIGN_IN_CODE_LENGTH}
                >
                    {m.accountSignInButton()}
                </Button>
            </AppModalFooter>
        </form>
    );
}

interface NameFormProps {
    onDone: () => void;
}

function NameForm(props: NameFormProps): ReactNode {
    const { onDone } = props;
    const save = useSaveAccountMutation();
    const [name, setName] = useState("");
    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        save.mutate({ name: name.trim() }, { onSuccess: onDone });
    };
    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <TextInput
                    label={m.accountName()}
                    description={m.accountNameDescription()}
                    autoComplete="name"
                    autoFocus
                    maxLength={MAX_ACCOUNT_NAME_LENGTH}
                    value={name}
                    onChange={(event) => setName(event.currentTarget.value)}
                />
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={save.isPending}
                    disabled={!name.trim()}
                >
                    {m.accountNameSave()}
                </Button>
            </AppModalFooter>
        </form>
    );
}
