import {
    ActionIcon,
    Anchor,
    Button,
    Card,
    Group,
    Stack,
    Text,
    Title
} from "@mantine/core";
import {
    BooksIcon,
    CubeIcon,
    FilePdfIcon,
    ImageIcon,
    LinkIcon,
    NoteIcon,
    PlusIcon,
    TrashIcon
} from "@phosphor-icons/react";
import { type ReactNode } from "react";
import type { TeamReference } from "@backend/features/aster/team-setup-contract";
import type { MyTeam } from "@backend/features/teams/contract";
import { openDeleteConfirm } from "../../../components/alerts";
import { SectionNotice } from "../../../components/app-notice";
import { IconSize, StatusColor } from "../../../lib/style-constants";
import styles from "../../../lib/styles.module.css";
import { m } from "../../../paraglide/messages";
import { openAddReference, openNewRobot } from "../open-modals";
import {
    referenceUrl,
    useDeleteReferenceMutation
} from "../team-setup-queries";

interface TeamReferencesProps {
    /** Absent for someone on their own. */
    teamId: string | undefined;
    /** Who CAD can be imported for. */
    teams: MyTeam[];
    references: TeamReference[];
}

/** A team's own material for its agents. CAD becomes a robot, which is opened and built from. */
export function TeamReferences(props: TeamReferencesProps): ReactNode {
    const { teamId, teams, references } = props;
    const buttons = (
        <Group gap="xs">
            <Button
                variant="default"
                leftSection={<CubeIcon />}
                onClick={() => openNewRobot(teams, "step")}
            >
                {m.asterReferenceCad()}
            </Button>
            <Button
                leftSection={<PlusIcon />}
                onClick={() => openAddReference(teamId)}
            >
                {m.asterReferenceAdd()}
            </Button>
        </Group>
    );
    return (
        <Stack>
            <Group justify="space-between">
                <Title order={3}>{m.asterReferences()}</Title>
                {references.length > 0 && buttons}
            </Group>
            <Text c={StatusColor.DIMMED}>{m.asterReferencesDescription()}</Text>
            {references.length === 0 ? (
                <SectionNotice
                    icon={<BooksIcon size={IconSize.SECTION} />}
                    title={m.asterReferencesNone()}
                    description={m.asterReferencesNoneDescription()}
                    action={buttons}
                />
            ) : (
                references.map((reference) => (
                    <ReferenceCard key={reference.id} reference={reference} />
                ))
            )}
        </Stack>
    );
}

interface ReferenceCardProps {
    reference: TeamReference;
}

function ReferenceCard(props: ReferenceCardProps): ReactNode {
    const { reference } = props;
    const { id, title, note, canDelete } = reference;
    const remove = useDeleteReferenceMutation();
    const confirmDelete = () =>
        openDeleteConfirm({
            title: m.asterReferenceDelete(),
            text: m.asterReferenceDeleteConfirm({ title }),
            confirmLabel: m.asterReferenceDelete(),
            onConfirm: () => remove.mutate(id)
        });
    return (
        <Card p="sm">
            <Group wrap="nowrap">
                <ReferenceIcon reference={reference} />
                <Stack gap={0} flex={1} miw={0}>
                    <Anchor
                        href={referenceUrl(reference)}
                        target="_blank"
                        truncate
                    >
                        {title}
                    </Anchor>
                    {note && <Text c={StatusColor.DIMMED}>{note}</Text>}
                </Stack>
                {canDelete && (
                    <ActionIcon
                        title={m.asterReferenceDelete()}
                        variant="subtle"
                        loading={remove.isPending}
                        onClick={confirmDelete}
                    >
                        <TrashIcon size={IconSize.CONTROL} />
                    </ActionIcon>
                )}
            </Group>
        </Card>
    );
}

function ReferenceIcon(props: ReferenceCardProps): ReactNode {
    const { url, file } = props.reference;
    const shared = { size: IconSize.MEDIUM, className: styles.noShrink };
    if (url) return <LinkIcon {...shared} />;
    if (!file) return <NoteIcon {...shared} />;
    return file.type === "application/pdf" ? (
        <FilePdfIcon {...shared} />
    ) : (
        <ImageIcon {...shared} />
    );
}
