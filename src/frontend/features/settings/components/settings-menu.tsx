import { Button, Divider, Stack } from "@mantine/core";
import {
    ArrowCounterClockwiseIcon,
    ArrowLeftIcon,
    FolderSimpleIcon,
    LinkIcon,
    SignOutIcon
} from "@phosphor-icons/react";
import { REPORTS_URL, useIsDashboard } from "../../dashboard/dashboard-nav";
import { ASTER_URL, useIsAster } from "../../aster/navigation";
import { showAsterPopupAgain } from "../../aster/aster-popup-again";
import { StatusColor } from "../../../lib/style-constants";
import { ReactNode, useState } from "react";
import {
    AccessLevel,
    hasEditorAccess,
    isWithinAccessLevel
} from "@backend/features/auth/access-level";
import { LibraryId } from "@backend/features/library/library-id";
import { type AppTab, getTabPath } from "../../../lib/app-tab";
import { InputRow } from "../../../components/input-row";
import { SettingSelect } from "../../../components/setting-select";
import { OpenUrlButton } from "../../../components/open-url-button";
import { AppSection, AppSections } from "../../../components/app-section";
import {
    useEveryLibraryAccess,
    useReadsReports
} from "../../auth/access-level";
import {
    RequireAccessLevel,
    RequireSignIn
} from "../../auth/components/require-access";
import { AccountSettings } from "../../accounts/components/account-settings";
import { startSignOut } from "../../auth/sign-out";
import {
    SectionId,
    setOpenedSections,
    updateUiState,
    useOpenedSections
} from "../../../lib/ui-state";
import {
    useIsConnectedToOnshape,
    useIsLaunchedFromOnshape
} from "../../../lib/onshape-params";
import {
    setEmulatedElementType,
    useOnshapeEmulation
} from "../../../lib/onshape-emulation";
import { EnvironmentKind } from "@backend/features/environments/environment";
import { useEnvironmentInfo } from "../../environments/queries";
import { FeatureScriptDocumentSetting } from "../../environments/components/featurescript-document-setting";
import { addEmulatedLinks } from "../../version-manager/queries";
import { useAddEmulatedFolderGroupMutation } from "../../library/queries";
import { useNavigate } from "@tanstack/react-router";
import { showSplashScreenAgain } from "../../tour/splash-screen-again";
import { showErrorToast, showSuccessToast } from "../../../lib/notifications";
import { ElementType } from "@backend/lib/onshape/element-type";
import { useAppModal } from "../../../components/open-app-modal";
import { m } from "../../../paraglide/messages";
import {
    getLibraryName,
    LibraryIdOverride,
    useLibraryId,
    useShownLibraryId
} from "../../../lib/library";
import { ReloadButton } from "../../library/components/reload-button";
import {
    HeldVersionsSetting,
    HoldNewVersionsSetting
} from "../../library/components/version-approval";
import { RefreshAdminTeamButton } from "../../admin-team/components/refresh-admin-team-button";
import { AdminTeamSetting } from "../../admin-team/components/admin-team-setting";
import { RefreshFirstTeamsButton } from "../../teams/components/team-panel";

/** The usage dashboard, served standalone and needing no sign-in. */
const DASHBOARD_URL = "/dashboard";

const REPOSITORY_URL = "https://github.com/frcdesign/FRCDesignApp";

/** brepkit's license (AGPL-3.0) has us offer every user the source of the very version they're running. */
function sourceUrl(): string {
    const commit = import.meta.env.VITE_BUILD_ID;
    return commit && commit !== "dev"
        ? `${REPOSITORY_URL}/tree/${commit}`
        : REPOSITORY_URL;
}

/** Capitalizes the first letter of a string and lower cases everything else. */
function capitalize(value: string) {
    return value[0].toUpperCase() + value.slice(1).toLowerCase();
}

export function SettingsMenuContent(): ReactNode {
    const { maxAccessLevel } = useHighestAccess();

    return (
        <>
            <UserSettings />
            <TestingSection />
            {/* Unlike all other checks, this one uses maxAccessLevel so you can
                still switch back up from user to admin. */}
            {hasEditorAccess(maxAccessLevel) && (
                <>
                    <Divider my="md" />
                    <AdminSettingsSection />
                </>
            )}
        </>
    );
}

function UserSettings(): ReactNode {
    const libraryId = useLibraryId();
    const isConnected = useIsConnectedToOnshape();
    const isDashboard = useIsDashboard();
    const isAster = useIsAster();

    return (
        <Stack gap="sm">
            {/* Only worth offering from inside Onshape's panel, which is what
                the standalone app is roomier than. */}
            {isConnected && (
                <InputRow label={m.settingsOpenOutsideOnshape()}>
                    <OpenUrlButton
                        text={m.settingsOpenApp()}
                        url={standaloneUrl(libraryId)}
                    />
                </InputRow>
            )}
            {/* The dashboard is where the app is the thing worth offering. */}
            {isDashboard ? (
                <InputRow label={m.settingsMainApp()}>
                    <OpenAppButton tabId={libraryId} />
                </InputRow>
            ) : (
                <InputRow label={m.settingsUsageDashboard()}>
                    <OpenUrlButton
                        text={m.settingsOpenDashboard()}
                        url={DASHBOARD_URL}
                    />
                </InputRow>
            )}
            {!isAster && (
                <InputRow label={m.asterTitle()}>
                    <OpenUrlButton
                        text={m.settingsOpenAster()}
                        url={ASTER_URL}
                    />
                </InputRow>
            )}
            {/* Onshape owns the session the panel runs in, so signing out is
                only the standalone app's to offer. */}
            {!isConnected && (
                <RequireSignIn>
                    <InputRow label={m.settingsOnshapeAccount()}>
                        <Button
                            leftSection={<SignOutIcon />}
                            color={StatusColor.ERROR}
                            onClick={startSignOut}
                        >
                            {m.settingsSignOut()}
                        </Button>
                    </InputRow>
                </RequireSignIn>
            )}
            <AccountSettings />
            {/* For everyone, signed in or not: see sourceUrl */}
            <InputRow label={m.settingsSourceCode()}>
                <OpenUrlButton
                    text={m.settingsOpenGitHub()}
                    url={sourceUrl()}
                />
            </InputRow>
        </Stack>
    );
}

const EMULATION_OFF = "off";

type EmulationOption = ElementType | typeof EMULATION_OFF;

function emulationLabel(option: EmulationOption): string {
    switch (option) {
        case EMULATION_OFF:
            return m.testingEmulateOnshapeOff();
        case ElementType.PART_STUDIO:
            return m.testingEmulateOnshapePartStudio();
        case ElementType.ASSEMBLY:
            return m.testingEmulateOnshapeAssembly();
    }
}

const TESTING_SECTION_IDS = [SectionId.TESTING];

/** Everywhere but production, for anyone: what helps try the app out. */
function TestingSection(): ReactNode {
    const info = useEnvironmentInfo();
    const opened = useOpenedSections(TESTING_SECTION_IDS);
    if (!info?.emulatesOnshape) return null;
    return (
        <>
            <Divider my="md" />
            <AppSections
                compact
                opened={opened}
                onChange={(next) =>
                    setOpenedSections(TESTING_SECTION_IDS, next)
                }
            >
                <AppSection
                    value={SectionId.TESTING}
                    name={m.settingsTesting()}
                >
                    <TestingSettings kind={info.kind} />
                </AppSection>
            </AppSections>
        </>
    );
}

interface TestingSettingsProps {
    kind: EnvironmentKind;
}

function TestingSettings(props: TestingSettingsProps): ReactNode {
    const isLaunched = useIsLaunchedFromOnshape();
    const emulated = useOnshapeEmulation((state) => state.elementType);
    const modal = useAppModal();
    const [linking, setLinking] = useState(false);
    // Staging keeps the setting, and a Preview saves it there.
    const hasFeatureScriptDocument =
        props.kind === EnvironmentKind.STAGING ||
        props.kind === EnvironmentKind.PREVIEW;

    const addLinks = async () => {
        setLinking(true);
        try {
            await addEmulatedLinks();
            showSuccessToast(m.testingLinksAdded());
        } catch (error) {
            console.error("Add links failed", error);
            showErrorToast(m.testingAddLinksFailed());
        } finally {
            setLinking(false);
        }
    };

    return (
        <Stack gap="sm">
            {/* A real launch always wins over the emulated one. */}
            {!isLaunched && <OnshapeEmulationSelect />}
            {!isLaunched && emulated !== undefined && (
                <InputRow label={m.testingVersionManagerLinks()}>
                    <Button
                        leftSection={<LinkIcon />}
                        loading={linking}
                        onClick={() => void addLinks()}
                    >
                        {m.testingAddLinks()}
                    </Button>
                </InputRow>
            )}
            {(props.kind === EnvironmentKind.PREVIEW ||
                props.kind === EnvironmentKind.DEVELOPMENT) && (
                <FolderGroupRow />
            )}
            <InputRow label={m.testingSplashScreen()}>
                <Button
                    leftSection={<ArrowCounterClockwiseIcon />}
                    onClick={() => {
                        modal.close();
                        showSplashScreenAgain();
                    }}
                >
                    {m.testingShowAgain()}
                </Button>
            </InputRow>
            <InputRow label={m.testingAsterPopup()}>
                <Button
                    leftSection={<ArrowCounterClockwiseIcon />}
                    onClick={() => {
                        modal.close();
                        showAsterPopupAgain();
                    }}
                >
                    {m.testingShowAgain()}
                </Button>
            </InputRow>
            {hasFeatureScriptDocument && <FeatureScriptDocumentSetting />}
        </Stack>
    );
}

/** Opens the group it adds, in the library shown or the default one. */
function FolderGroupRow(): ReactNode {
    const libraryId = useLibraryId();
    const navigate = useNavigate();
    const modal = useAppModal();
    const mutation = useAddEmulatedFolderGroupMutation();

    const add = () =>
        mutation.mutate(undefined, {
            onSuccess: ({ groupId }) => {
                modal.close();
                void navigate({
                    to: "/app/library/$libraryId/groups/$groupId",
                    params: { libraryId, groupId }
                });
            },
            onError: (error) => {
                console.error("Add group failed", error);
                showErrorToast(m.testingAddFolderGroupFailed());
            }
        });

    return (
        <InputRow label={m.testingFolderGroup()}>
            <Button
                leftSection={<FolderSimpleIcon />}
                loading={mutation.isPending}
                onClick={add}
            >
                {m.testingAddFolderGroup()}
            </Button>
        </InputRow>
    );
}

function OnshapeEmulationSelect(): ReactNode {
    const elementType = useOnshapeEmulation((state) => state.elementType);
    return (
        <SettingSelect<EmulationOption>
            label={m.testingEmulateOnshape()}
            value={elementType ?? EMULATION_OFF}
            options={[
                EMULATION_OFF,
                ElementType.PART_STUDIO,
                ElementType.ASSEMBLY
            ]}
            optionLabel={emulationLabel}
            onSelect={(option) =>
                setEmulatedElementType(
                    option === EMULATION_OFF ? undefined : option
                )
            }
        />
    );
}

/** Without Onshape's launch params, which keep the app embedded. */
function standaloneUrl(tabId: AppTab): string {
    return new URL(getTabPath(tabId), window.location.origin).href;
}

interface OpenAppButtonProps {
    tabId: AppTab;
}

/** In place, not in a new tab. */
function OpenAppButton(props: OpenAppButtonProps): ReactNode {
    return (
        <Button
            leftSection={<ArrowLeftIcon />}
            onClick={() => {
                window.location.href = standaloneUrl(props.tabId);
            }}
        >
            {m.settingsOpenApp()}
        </Button>
    );
}

/** The owner's page for finding out how Onshape behaves; see the README. */
const TESTBENCH_URL = "/testbench";

const ADMIN_SECTION_IDS = [SectionId.ADMIN_SETTINGS];
function AdminSettingsSection(): ReactNode {
    const opened = useOpenedSections(ADMIN_SECTION_IDS);
    return (
        <AppSections
            compact
            opened={opened}
            onChange={(next) => setOpenedSections(ADMIN_SECTION_IDS, next)}
        >
            <AppSection
                value={SectionId.ADMIN_SETTINGS}
                name={m.settingsAdminSettings()}
            >
                <AdminSettings />
            </AppSection>
        </AppSections>
    );
}

function highestLevel(levels: AccessLevel[]): AccessLevel {
    return levels.reduce((highest, level) =>
        isWithinAccessLevel(highest, level) ? level : highest
    );
}

interface HighestAccess {
    maxAccessLevel: AccessLevel;
    currentAccessLevel: AccessLevel;
}

/** Across every library, since the admin settings reach each one. */
function useHighestAccess(): HighestAccess {
    const access = useEveryLibraryAccess();
    const libraries = Object.values(access);
    return {
        maxAccessLevel: highestLevel(
            libraries.map((library) => library.maxAccessLevel)
        ),
        currentAccessLevel: highestLevel(
            libraries.map((library) => library.currentAccessLevel)
        )
    };
}

/** The app's own settings, which belong to no library. */
const APP_SCOPE = "app";

/** What the admin settings below the scope select apply to. */
type AdminScope = LibraryId | typeof APP_SCOPE;

function scopeLabel(scope: AdminScope): string {
    return scope === APP_SCOPE
        ? m.settingsAdminScopeApp()
        : getLibraryName(scope);
}

/** Each library the viewed level edits, then the app's own for the owner. */
function useAdminScopes(): AdminScope[] {
    const access = useEveryLibraryAccess();
    const libraries = Object.values(LibraryId).filter((libraryId) =>
        hasEditorAccess(access[libraryId].currentAccessLevel)
    );
    const isOwner = Object.values(access).some(
        (library) => library.currentAccessLevel === AccessLevel.OWNER
    );
    return isOwner ? [...libraries, APP_SCOPE] : libraries;
}

function AdminSettings(): ReactNode {
    const scopes = useAdminScopes();
    const shownLibraryId = useShownLibraryId();
    // Opens on the library shown, and on the app's own from any other tab.
    const [chosen, setChosen] = useState<AdminScope>(
        shownLibraryId ?? APP_SCOPE
    );
    const scope = scopes.includes(chosen) ? chosen : scopes[0];

    return (
        <Stack gap="sm">
            {/* Always show the access level select so admins can change access level if needed */}
            <AccessLevelSelect />
            <ReportsRow />
            {scope !== undefined && (
                <>
                    <SettingSelect
                        label={m.settingsAdminScope()}
                        value={scope}
                        options={scopes}
                        optionLabel={scopeLabel}
                        onSelect={setChosen}
                    />
                    {scope === APP_SCOPE ? (
                        <AppAdminSettings />
                    ) : (
                        <LibraryIdOverride value={scope}>
                            <LibraryAdminSettings />
                        </LibraryIdOverride>
                    )}
                </>
            )}
        </Stack>
    );
}

/** Every library's they're an admin of, in one list. */
function ReportsRow(): ReactNode {
    const readsReports = useReadsReports();
    return (
        readsReports && (
            <InputRow label={m.reportsTitle()}>
                <OpenUrlButton
                    text={m.settingsOpenReports()}
                    url={REPORTS_URL}
                />
            </InputRow>
        )
    );
}

/** The owner's alone, as the scope that shows them is. */
function AppAdminSettings(): ReactNode {
    return (
        <>
            <InputRow label={m.teamFirstTeams()}>
                <RefreshFirstTeamsButton />
            </InputRow>
            <InputRow label={m.settingsWebhooks()}>
                <OpenUrlButton
                    text={m.settingsOpenTestbench()}
                    url={TESTBENCH_URL}
                />
            </InputRow>
        </>
    );
}

/** Under `LibraryIdOverride`, so each setting and guard reads the chosen library. */
function LibraryAdminSettings(): ReactNode {
    return (
        <>
            <RequireAccessLevel>
                <InputRow label={m.settingsOutdatedDocuments()}>
                    <ReloadButton />
                </InputRow>
            </RequireAccessLevel>
            <RequireAccessLevel accessLevel={AccessLevel.OWNER}>
                <InputRow label={m.settingsAllDocuments()}>
                    <ReloadButton all />
                </InputRow>
            </RequireAccessLevel>
            <RequireAccessLevel accessLevel={AccessLevel.ADMIN}>
                <HoldNewVersionsSetting />
            </RequireAccessLevel>
            <RequireAccessLevel>
                <HeldVersionsSetting />
                <AdminTeamSetting />
            </RequireAccessLevel>
            <RequireAccessLevel accessLevel={AccessLevel.ADMIN}>
                <InputRow label={m.settingsAdminTeamMembers()}>
                    <RefreshAdminTeamButton />
                </InputRow>
            </RequireAccessLevel>
        </>
    );
}

function AccessLevelSelect(): ReactNode {
    const { maxAccessLevel, currentAccessLevel } = useHighestAccess();

    return (
        <SettingSelect
            label={m.settingsAccessLevel()}
            value={currentAccessLevel}
            options={[
                AccessLevel.OWNER,
                AccessLevel.ADMIN,
                AccessLevel.EDITOR,
                AccessLevel.USER
            ].filter((level) => isWithinAccessLevel(level, maxAccessLevel))}
            optionLabel={capitalize}
            onSelect={(accessLevel) => updateUiState({ accessLevel })}
        />
    );
}
