import { Button, Text, TextInput } from "@mantine/core";
import { modals } from "@mantine/modals";
import { SignOutIcon, TrashIcon } from "@phosphor-icons/react";
import { type ReactNode, useState } from "react";
import {
    type Account,
    MAX_ACCOUNT_NAME_LENGTH
} from "@backend/features/accounts/contract";
import { InputRow } from "../../../components/input-row";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useAccessData } from "../../auth/access-level";
import { startSignOut } from "../../auth/sign-out";
import { useDeleteAccountMutation, useSaveAccountMutation } from "../queries";

/** For whoever is signed in by email. */
export function AccountSettings(): ReactNode {
    const { account } = useAccessData();
    if (!account) return null;
    return <AccountForm account={account} />;
}

interface AccountFormProps {
    account: Pick<Account, "email" | "name">;
}

function AccountForm(props: AccountFormProps): ReactNode {
    const { account } = props;
    const save = useSaveAccountMutation();
    const remove = useDeleteAccountMutation();
    const [name, setName] = useState(account.name);
    const saveName = () => {
        const trimmed = name.trim();
        if (!trimmed) setName(account.name);
        else if (trimmed !== account.name) save.mutate({ name: trimmed });
    };
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.accountDelete(),
            children: (
                <Text>{m.accountDeleteConfirm({ email: account.email })}</Text>
            ),
            labels: { confirm: m.accountDelete(), cancel: m.accountCancel() },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () => remove.mutate()
        });
    return (
        <>
            <TextInput
                label={m.accountName()}
                value={name}
                maxLength={MAX_ACCOUNT_NAME_LENGTH}
                onChange={(event) => setName(event.currentTarget.value)}
                onBlur={saveName}
            />
            <InputRow label={account.email}>
                <Button
                    leftSection={<SignOutIcon />}
                    color={StatusColor.ERROR}
                    onClick={startSignOut}
                >
                    {m.settingsSignOut()}
                </Button>
            </InputRow>
            <InputRow label={m.accountSetting()}>
                <Button
                    leftSection={<TrashIcon />}
                    color={StatusColor.ERROR}
                    loading={remove.isPending}
                    onClick={confirmDelete}
                >
                    {m.accountDelete()}
                </Button>
            </InputRow>
        </>
    );
}
