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
    PlusIcon,
    SignOutIcon,
    TrashIcon,
    UsersThreeIcon,
    XIcon
} from "@phosphor-icons/react";
import { modals } from "@mantine/modals";
import { ReactNode, useId, useState } from "react";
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
import {
    getProgramVendors,
    getVendorName
} from "@backend/features/library/vendors";
import { AppSection, AppSections } from "../../../components/app-section";
import { InputRow } from "../../../components/input-row";
import { OpenUrlButton } from "../../../components/open-url-button";
import { SettingSelect } from "../../../components/setting-select";
import {
    SectionId,
    setOpenedSections,
    useOpenedSections
} from "../../../lib/ui-state";
import { useOnshapeLaunch } from "../../../lib/onshape-params";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import { StatusColor } from "../../../lib/style-constants";
import { RequireSignIn } from "../../auth/components/require-access";
import { openCreateTeam } from "../open-create-team";
import { openRegisterTeam } from "../open-register";
import {
    teamApi,
    useChooseTeamMutation,
    useRefreshFirstTeamsMutation,
    useCurrentTeam,
    useLeaveTeamMutation,
    useTeamAdminMutation,
    useTeamAdminQuery,
    useTeamContextQuery,
    useSyncTeamMutation,
    useTeamSettingsMutation
} from "../queries";
import { TeamMembers } from "./team-members";
import { parseOnshapeTeamId } from "../onshape-team";

/** The Team panel: which team, its dashboard, registering, and the current team's settings for its admins. */
export function TeamPanelContent(): ReactNode {
    return (
        <Stack gap="md">
            <TeamSection />
            <TeamAdminSettings />
            <LeaveTeam />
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
            <InputRow label={m.teamNew()}>
                <Button
                    leftSection={<PlusIcon />}
                    onClick={() => {
                        modal.close();
                        openCreateTeam();
                    }}
                >
                    {m.teamCreate()}
                </Button>
            </InputRow>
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

/** Who edits the team's favorites; a switch's two states, read as who. */
enum FavoritesEditors {
    EVERYONE = "everyone",
    ADMINS = "admins"
}

function favoritesEditorsLabel(editors: FavoritesEditors): string {
    switch (editors) {
        case FavoritesEditors.EVERYONE:
            return m.teamEditFavoritesEveryone();
        case FavoritesEditors.ADMINS:
            return m.teamEditFavoritesAdmins();
    }
}

/** For whoever joined by a link; Onshape's people leave there. */
function LeaveTeam(): ReactNode {
    const team = useCurrentTeam();
    if (!team?.isInvited) return null;
    return <LeaveTeamRow team={team} />;
}

interface LeaveTeamRowProps {
    team: MyTeam;
}

function LeaveTeamRow(props: LeaveTeamRowProps): ReactNode {
    const { team } = props;
    const leave = useLeaveTeamMutation(team.id);
    const confirmLeave = () =>
        modals.openConfirmModal({
            title: m.teamLeave(),
            children: (
                <Text>
                    {m.teamLeaveConfirm({ team: teamLabel(team.first) })}
                </Text>
            ),
            labels: { confirm: m.teamLeave(), cancel: m.teamCancel() },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () => leave.mutate()
        });
    return (
        <InputRow label={m.teamLeave()}>
            <Button
                leftSection={<SignOutIcon />}
                color={StatusColor.ERROR}
                loading={leave.isPending}
                onClick={confirmLeave}
            >
                {m.teamLeave()}
            </Button>
        </InputRow>
    );
}

const TEAM_SECTION_IDS = [
    SectionId.TEAM_MEMBERS,
    SectionId.TEAM_SETTINGS,
    SectionId.TEAM_COLORS,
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
            <AppSection value={SectionId.TEAM_MEMBERS} name={m.teamMembers()}>
                <TeamMembers teamId={team.id} />
            </AppSection>
            <Divider my="sm" />
            <AppSection value={SectionId.TEAM_SETTINGS} name={m.teamSettings()}>
                <Stack gap="sm">
                    <SettingSelect
                        label={m.teamEditFavorites()}
                        value={
                            settings.membersEditFavorites
                                ? FavoritesEditors.EVERYONE
                                : FavoritesEditors.ADMINS
                        }
                        options={Object.values(FavoritesEditors)}
                        optionLabel={favoritesEditorsLabel}
                        onSelect={(value) =>
                            settingsMutation.mutate({
                                membersEditFavorites:
                                    value === FavoritesEditors.EVERYONE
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
                        data={getProgramVendors(team.first.program).map(
                            (vendor) => ({
                                value: vendor,
                                label: getVendorName(vendor)
                            })
                        )}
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
            <RequireSignIn>
                <Divider my="sm" />
                <AppSection
                    value={SectionId.TEAM_ORGANIZATIONS}
                    name={m.teamOrganizations()}
                >
                    <TeamOrganizations teamId={team.id} />
                </AppSection>
            </RequireSignIn>
        </AppSections>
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

/** The owner's: FIRST's lists now, rather than at the nightly refresh. */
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
