import {
    ActionIcon,
    Button,
    ColorInput,
    ColorSwatch,
    Divider,
    Group,
    MultiSelect,
    Select,
    Stack,
    Text,
    TextInput
} from "@mantine/core";
import {
    ArrowsClockwiseIcon,
    BooksIcon,
    PlusIcon,
    TrashIcon,
    UsersThreeIcon,
    XIcon
} from "@phosphor-icons/react";
import { ReactNode, useId, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
    DEFAULT_LIBRARY,
    type TeamLibraryId,
    toTeamLibraryId
} from "@backend/features/library/library-id";
import {
    GenericVendorPolicy,
    MAX_COLOR_NAME_LENGTH,
    MAX_TEAM_COLORS,
    type TeamColor,
    PERSONAL,
    TeamContextSource,
    TeamRole,
    teamLabel,
    type AdminTeamOut,
    type MyTeam
} from "@backend/features/teams/contract";
import { getVendorName, Vendor } from "@backend/features/library/vendors";
import { AppSection, AppSections } from "../../../components/app-section";
import { InputRow } from "../../../components/input-row";
import { OpenUrlButton } from "../../../components/open-url-button";
import { SettingSelect } from "../../../components/setting-select";
import {
    SectionId,
    setOpenedSections,
    updateUiState,
    useOpenedSections
} from "../../../lib/ui-state";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { useAppModal } from "../../../components/open-app-modal";
import { openDeleteConfirm } from "../../../components/alerts";
import { getTabPath } from "../../../lib/app-tab";
import { LibraryIdOverride } from "../../../lib/library";
import { StatusColor } from "../../../lib/style-constants";
import { useLibraryQuery } from "../../library/queries";
import { m } from "../../../paraglide/messages";
import { openRegisterTeam } from "../open-register";
import {
    teamApi,
    useChooseTeamMutation,
    useCreateTeamLibraryMutation,
    useDeleteTeamLibraryMutation,
    useRefreshFirstTeamsMutation,
    useCurrentTeam,
    useTeamAdminMutation,
    useTeamAdminQuery,
    useTeamContextQuery,
    useSyncTeamMutation,
    useTeamSettingsMutation
} from "../queries";
import { parseOnshapeTeamId } from "../onshape-team";

/** The Team panel: which team, its dashboard, registering, and the current team's settings for its admins. */
export function TeamPanelContent(): ReactNode {
    return (
        <Stack gap="md">
            <TeamSection />
            <TeamAdminSettings />
        </Stack>
    );
}

/** Wide enough for a team's number and the start of its name. */
const TEAM_SELECT_WIDTH = 240;

/** Which team, its dashboard, and registering the document's organization. */
function TeamSection(): ReactNode {
    const contextQuery = useTeamContextQuery();
    const chooseMutation = useChooseTeamMutation();
    const documentId = useOnshapeLaunch((state) => state.documentId);
    const modal = useAppModal();
    const id = useId();

    const context = contextQuery.data;
    if (!context) return null;
    const { teams, current, organization } = context;
    const decidedByDocument = current?.source === TeamContextSource.DOCUMENT;

    return (
        <Stack gap="sm">
            {teams.length > 0 && (
                <InputRow label={m.teamLabel()} htmlFor={id}>
                    <Select
                        id={id}
                        w={TEAM_SELECT_WIDTH}
                        data={[
                            ...teams.map((team) => ({
                                value: team.id,
                                label: teamLabel(team.first)
                            })),
                            // Only where a choice decides anything.
                            ...(decidedByDocument
                                ? []
                                : [
                                      {
                                          value: PERSONAL,
                                          label: m.teamPersonal()
                                      }
                                  ])
                        ]}
                        value={current?.teamId ?? PERSONAL}
                        disabled={decidedByDocument}
                        description={
                            decidedByDocument
                                ? m.teamSetByDocument()
                                : undefined
                        }
                        allowDeselect={false}
                        checkIconPosition="right"
                        onChange={(value) => {
                            if (value) chooseMutation.mutate(value);
                        }}
                    />
                </InputRow>
            )}
            {current && (
                <InputRow label={m.teamDashboard()}>
                    <OpenUrlButton
                        text={m.teamOpenDashboard()}
                        url={`/dashboard/teams/${current.teamId}`}
                    />
                </InputRow>
            )}
            {organization && documentId && (
                <InputRow label={m.teamOrganization()}>
                    <Button
                        leftSection={<UsersThreeIcon />}
                        onClick={() => {
                            modal.close();
                            openRegisterTeam(documentId, organization, teams);
                        }}
                    >
                        {m.teamRegisterButton()}
                    </Button>
                </InputRow>
            )}
        </Stack>
    );
}

/** The current team's settings, for its admins. */
function TeamAdminSettings(): ReactNode {
    const team = useCurrentTeam();
    if (team?.role !== TeamRole.ADMIN) return null;
    return <TeamAdminForm team={team} />;
}

function genericVendorLabel(policy: GenericVendorPolicy): string {
    switch (policy) {
        case GenericVendorPolicy.REQUIRE:
            return m.teamGenericRequire();
        case GenericVendorPolicy.PREFER:
            return m.teamGenericPrefer();
        case GenericVendorPolicy.ANY:
            return m.teamGenericAny();
        case GenericVendorPolicy.AVOID:
            return m.teamGenericAvoid();
        case GenericVendorPolicy.BAN:
            return m.teamGenericBan();
    }
}

interface TeamAdminFormProps {
    team: MyTeam;
}

/** Who edits the team's favorites or library; a switch's two states, read as who. */
enum Editors {
    EVERYONE = "everyone",
    ADMINS = "admins"
}

function editorsLabel(editors: Editors): string {
    switch (editors) {
        case Editors.EVERYONE:
            return m.teamEditFavoritesEveryone();
        case Editors.ADMINS:
            return m.teamEditFavoritesAdmins();
    }
}

const TEAM_SECTION_IDS = [
    SectionId.TEAM_SETTINGS,
    SectionId.TEAM_COLORS,
    SectionId.TEAM_LIBRARY,
    SectionId.TEAM_ORGANIZATIONS
];

function TeamAdminForm(props: TeamAdminFormProps): ReactNode {
    const { team } = props;
    const settingsMutation = useTeamSettingsMutation(team.id);
    const opened = useOpenedSections(TEAM_SECTION_IDS);
    const { settings } = team;

    return (
        <AppSections
            compact
            opened={opened}
            onChange={(next) => setOpenedSections(TEAM_SECTION_IDS, next)}
        >
            <AppSection value={SectionId.TEAM_SETTINGS} name={m.teamSettings()}>
                <Stack gap="sm">
                    <SettingSelect
                        label={m.teamEditFavorites()}
                        value={
                            settings.membersEditFavorites
                                ? Editors.EVERYONE
                                : Editors.ADMINS
                        }
                        options={Object.values(Editors)}
                        optionLabel={editorsLabel}
                        onSelect={(value) =>
                            settingsMutation.mutate({
                                membersEditFavorites: value === Editors.EVERYONE
                            })
                        }
                    />
                    <SettingSelect
                        label={m.teamGenericVendor()}
                        value={settings.genericVendor}
                        options={Object.values(GenericVendorPolicy)}
                        optionLabel={genericVendorLabel}
                        onSelect={(value) =>
                            settingsMutation.mutate({ genericVendor: value })
                        }
                    />
                    <MultiSelect
                        label={m.teamPreferredVendors()}
                        data={Object.values(Vendor).map((vendor) => ({
                            value: vendor,
                            label: getVendorName(vendor)
                        }))}
                        value={settings.vendorRanking}
                        searchable
                        onChange={(value) =>
                            settingsMutation.mutate({ vendorRanking: value })
                        }
                    />
                </Stack>
            </AppSection>
            <Divider my="sm" />
            <AppSection value={SectionId.TEAM_COLORS} name={m.teamColors()}>
                <TeamColors
                    colors={settings.colors}
                    onChange={(colors) => settingsMutation.mutate({ colors })}
                />
            </AppSection>
            <Divider my="sm" />
            <AppSection
                value={SectionId.TEAM_LIBRARY}
                name={m.teamLibraryLibrary()}
            >
                <TeamLibrarySettings team={team} />
            </AppSection>
            <Divider my="sm" />
            <AppSection
                value={SectionId.TEAM_ORGANIZATIONS}
                name={m.teamOrganizations()}
            >
                <TeamOrganizations teamId={team.id} />
            </AppSection>
        </AppSections>
    );
}

interface TeamLibrarySettingsProps {
    team: MyTeam;
}

/** Creating the team's library, then who edits it, opening it and deleting it. */
function TeamLibrarySettings(props: TeamLibrarySettingsProps): ReactNode {
    const { team } = props;
    const createLibrary = useCreateTeamLibraryMutation(team.id);
    const settingsMutation = useTeamSettingsMutation(team.id);
    const openLibrary = useOpenLibrary();

    if (!team.hasLibrary) {
        return (
            <Stack gap="xs">
                <Text size="xs" c="dimmed">
                    {m.teamLibraryNewDescription()}
                </Text>
                <Button
                    leftSection={<PlusIcon />}
                    loading={createLibrary.isPending}
                    onClick={() =>
                        createLibrary.mutate(undefined, {
                            onSuccess: ({ libraryId }) => openLibrary(libraryId)
                        })
                    }
                >
                    {m.teamLibraryCreate()}
                </Button>
            </Stack>
        );
    }
    const libraryId = toTeamLibraryId(team.id);
    return (
        <Stack gap="sm">
            <SettingSelect
                label={m.teamEditLibrary()}
                value={
                    team.settings.membersEditLibrary
                        ? Editors.EVERYONE
                        : Editors.ADMINS
                }
                options={Object.values(Editors)}
                optionLabel={editorsLabel}
                onSelect={(value) =>
                    settingsMutation.mutate({
                        membersEditLibrary: value === Editors.EVERYONE
                    })
                }
            />
            <Group grow gap="xs">
                <Button
                    variant="light"
                    leftSection={<BooksIcon />}
                    onClick={() => openLibrary(libraryId)}
                >
                    {m.teamLibraryOpen()}
                </Button>
                <LibraryIdOverride value={libraryId}>
                    <DeleteLibraryButton team={team} />
                </LibraryIdOverride>
            </Group>
        </Stack>
    );
}

/** Shows a library and closes the panel over it. */
function useOpenLibrary(): (libraryId: TeamLibraryId) => void {
    const navigate = useNavigate();
    const modal = useAppModal();
    return (libraryId) => {
        updateUiState({ tabId: libraryId });
        void navigate({ to: getTabPath(libraryId) });
        modal.close();
    };
}

interface DeleteLibraryButtonProps {
    team: MyTeam;
}

/** Under `LibraryIdOverride`, so the library read is the team's. */
function DeleteLibraryButton(props: DeleteLibraryButtonProps): ReactNode {
    const { team } = props;
    const libraryQuery = useLibraryQuery();
    const deleteLibrary = useDeleteTeamLibraryMutation(team.id);
    const isEmpty = libraryQuery.data?.groupOrder.length === 0;

    const confirm = () =>
        openDeleteConfirm({
            title: m.teamLibraryDeleteTitle(),
            text: m.teamLibraryDeleteText(),
            confirmLabel: m.teamLibraryDelete(),
            onConfirm: () =>
                deleteLibrary.mutate(undefined, {
                    onSuccess: () => {
                        updateUiState({ tabId: DEFAULT_LIBRARY });
                    }
                })
        });

    return (
        <Button
            variant="light"
            color={StatusColor.ERROR}
            leftSection={<TrashIcon />}
            disabled={!isEmpty}
            title={isEmpty ? undefined : m.teamLibraryDeleteGroupsFirst()}
            loading={deleteLibrary.isPending}
            onClick={confirm}
        >
            {m.teamLibraryDelete()}
        </Button>
    );
}

interface TeamColorsProps {
    colors: TeamColor[];
    onChange: (colors: TeamColor[]) => void;
}

/** Each color under its name, and a row adding another. */
function TeamColors(props: TeamColorsProps): ReactNode {
    const { colors, onChange } = props;
    const [name, setName] = useState("");
    const [hex, setHex] = useState("");
    const canAdd = name.trim() !== "" && /^#[0-9a-f]{6}$/i.test(hex);

    return (
        <Stack gap={4}>
            {colors.map((color) => (
                <Group key={color.hex} justify="space-between" wrap="nowrap">
                    <Group gap="xs" wrap="nowrap">
                        <ColorSwatch color={color.hex} size={20} />
                        <Text size="sm">{color.name}</Text>
                    </Group>
                    <ActionIcon
                        size="sm"
                        variant="subtle"
                        title={m.teamRemoveColor()}
                        onClick={() =>
                            onChange(
                                colors.filter((each) => each.hex !== color.hex)
                            )
                        }
                    >
                        <XIcon />
                    </ActionIcon>
                </Group>
            ))}
            {colors.length < MAX_TEAM_COLORS && (
                <Group gap="xs" wrap="nowrap" align="flex-start">
                    <TextInput
                        flex={1}
                        placeholder={m.teamColorName()}
                        maxLength={MAX_COLOR_NAME_LENGTH}
                        value={name}
                        onChange={(event) => setName(event.currentTarget.value)}
                    />
                    <ColorInput
                        flex={1}
                        format="hex"
                        value={hex}
                        onChange={setHex}
                        placeholder={m.teamColorPlaceholder()}
                    />
                    <Button
                        variant="default"
                        disabled={!canAdd}
                        onClick={() => {
                            onChange([
                                ...colors,
                                { name: name.trim(), hex: hex.toLowerCase() }
                            ]);
                            setName("");
                            setHex("");
                        }}
                    >
                        {m.teamAddColor()}
                    </Button>
                </Group>
            )}
        </Stack>
    );
}

interface TeamOrganizationsProps {
    teamId: string;
}

/** The organizations and Onshape teams whose people are the team, synced from Onshape. */
function TeamOrganizations(props: TeamOrganizationsProps): ReactNode {
    const { teamId } = props;
    const adminQuery = useTeamAdminQuery(teamId);
    const removeOrganization = useTeamAdminMutation((id: string) =>
        teamApi.removeOrganization(teamId, id)
    );
    const syncMutation = useSyncTeamMutation(teamId);

    if (!adminQuery.data) return null;

    return (
        <Stack gap="xs">
            <Stack gap={4}>
                {adminQuery.data.organizations.map((organization) => (
                    <Group
                        key={organization.id}
                        justify="space-between"
                        wrap="nowrap"
                    >
                        <Text size="sm">
                            {organization.subteamId
                                ? m.teamOrganizationSubteam({
                                      organization: organization.name
                                  })
                                : organization.name}
                        </Text>
                        <ActionIcon
                            variant="subtle"
                            color="red"
                            title={m.teamRemove()}
                            onClick={() =>
                                removeOrganization.mutate(organization.id)
                            }
                        >
                            <TrashIcon />
                        </ActionIcon>
                    </Group>
                ))}
            </Stack>
            <AdminTeamRow
                teamId={teamId}
                adminTeam={adminQuery.data.adminTeam}
            />
            <Button
                leftSection={<ArrowsClockwiseIcon />}
                loading={syncMutation.isPending}
                onClick={() => syncMutation.mutate()}
            >
                {m.teamSyncMembers()}
            </Button>
        </Stack>
    );
}

interface AdminTeamRowProps {
    teamId: string;
    adminTeam: AdminTeamOut | undefined;
}

/** An Onshape team whose members are the admins, set by link; clearing it hands admin back to the organizations' admins. */
function AdminTeamRow(props: AdminTeamRowProps): ReactNode {
    const { teamId, adminTeam } = props;
    const [input, setInput] = useState("");
    const setAdminTeam = useTeamAdminMutation(
        (adminTeamId: string | undefined) =>
            teamApi.setAdminTeam(teamId, adminTeamId)
    );
    const inputId = useId();
    const adminTeamId = input.trim() ? parseOnshapeTeamId(input) : undefined;
    const invalid = input.trim() !== "" && adminTeamId === undefined;

    if (adminTeam) {
        return (
            <InputRow label={m.teamAdminTeam()}>
                <Group gap={4} wrap="nowrap">
                    <Text size="sm">{adminTeam.name}</Text>
                    <ActionIcon
                        variant="subtle"
                        title={m.teamAdminTeamClear()}
                        loading={setAdminTeam.isPending}
                        onClick={() => setAdminTeam.mutate(undefined)}
                    >
                        <XIcon />
                    </ActionIcon>
                </Group>
            </InputRow>
        );
    }
    return (
        <Group gap="xs" align="flex-end" wrap="nowrap">
            <TextInput
                id={inputId}
                flex={1}
                label={m.teamAdminTeam()}
                description={m.teamAdminTeamDescription()}
                placeholder={m.teamAdminTeamPlaceholder()}
                value={input}
                onChange={(event) => setInput(event.currentTarget.value)}
                error={invalid ? m.teamRegisterSubteamInvalid() : undefined}
            />
            <Button
                disabled={adminTeamId === undefined}
                loading={setAdminTeam.isPending}
                onClick={() =>
                    setAdminTeam.mutate(adminTeamId, {
                        onSuccess: () => setInput("")
                    })
                }
            >
                {m.teamAdminTeamSet()}
            </Button>
        </Group>
    );
}

/** The owner's: FIRST's lists now, rather than at the weekly refresh. */
export function RefreshFirstTeamsButton(): ReactNode {
    const mutation = useRefreshFirstTeamsMutation();
    return (
        <Button
            leftSection={<ArrowsClockwiseIcon />}
            loading={mutation.isPending}
            onClick={() => mutation.mutate()}
        >
            {m.teamRefreshFirst()}
        </Button>
    );
}
