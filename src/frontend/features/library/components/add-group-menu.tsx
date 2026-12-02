import { useAddGroupMutation } from "../queries";
import { Button, Divider, Menu, Stack, TextInput } from "@mantine/core";
import { openAppModal } from "../../../components/open-app-modal";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { FileIcon, PlusIcon } from "@phosphor-icons/react";
import { ReactNode, useState } from "react";
import { useTargetWorkspace } from "../../../lib/onshape-params";
import { m } from "../../../paraglide/messages";

function openAddGroupMenu(selectedGroupId?: string) {
    openAppModal({
        title: m.addGroupTitle(),
        children: <AddGroupMenuContent selectedGroupId={selectedGroupId} />
    });
}

/** What the add mutation parses a document id out of. */
function toDocumentUrl(documentId: string): string {
    return `https://cad.onshape.com/documents/${documentId}`;
}

interface AddGroupMenuContentProps {
    selectedGroupId?: string;
}

function AddGroupMenuContent(props: AddGroupMenuContentProps): ReactNode {
    const { selectedGroupId } = props;
    const [url, setUrl] = useState("");
    const workspace = useTargetWorkspace();

    const mutation = useAddGroupMutation(selectedGroupId);

    return (
        <>
            <AppModalBody>
                <Stack gap="sm">
                    {workspace && (
                        <>
                            <Button
                                variant="light"
                                leftSection={<FileIcon />}
                                onClick={() =>
                                    mutation.mutate(
                                        toDocumentUrl(workspace.documentId)
                                    )
                                }
                                loading={mutation.isPending}
                            >
                                {m.addGroupThisDocument()}
                            </Button>
                            <Divider label={m.addGroupOr()} />
                        </>
                    )}
                    <TextInput
                        data-autofocus
                        placeholder={m.addGroupUrlPlaceholder()}
                        value={url}
                        onChange={(event) => setUrl(event.currentTarget.value)}
                        error={mutation.isError}
                    />
                </Stack>
            </AppModalBody>
            <AppModalFooter>
                <Button
                    ml="auto"
                    leftSection={<PlusIcon />}
                    onClick={() => mutation.mutate(url)}
                    loading={mutation.isPending}
                >
                    {m.addGroupAdd()}
                </Button>
            </AppModalFooter>
        </>
    );
}

export function AddGroupButton(): ReactNode {
    return (
        <Button leftSection={<PlusIcon />} onClick={() => openAddGroupMenu()}>
            {m.addGroupButton()}
        </Button>
    );
}

interface AddGroupItemProps {
    selectedGroupId?: string;
}

export function AddGroupItem(props: AddGroupItemProps): ReactNode {
    return (
        <Menu.Item
            leftSection={<PlusIcon />}
            onClick={() => openAddGroupMenu(props.selectedGroupId)}
        >
            {m.addGroupButton()}
        </Menu.Item>
    );
}

/** One click when the panel is open in a document; otherwise the url form. */
export function AddThisDocumentButton(): ReactNode {
    const workspace = useTargetWorkspace();
    const mutation = useAddGroupMutation();
    if (!workspace) {
        return <AddGroupButton />;
    }
    return (
        <Stack gap="xs" align="center">
            <Button
                leftSection={<PlusIcon />}
                loading={mutation.isPending}
                onClick={() =>
                    mutation.mutate(toDocumentUrl(workspace.documentId))
                }
            >
                {m.addGroupThisDocument()}
            </Button>
            <Button
                variant="subtle"
                size="compact-sm"
                onClick={() => openAddGroupMenu()}
            >
                {m.addGroupOtherDocument()}
            </Button>
        </Stack>
    );
}
