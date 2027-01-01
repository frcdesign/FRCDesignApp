import {
    Anchor,
    Button,
    FileInput,
    Input,
    SegmentedControl,
    Select,
    Switch,
    Text,
    TextInput
} from "@mantine/core";
import { FileArrowUpIcon } from "@phosphor-icons/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, type ReactNode, useState } from "react";
import {
    MAX_DESIGN_NAME_LENGTH,
    type OnshapeImportIn
} from "@backend/features/aster/contract";
import { type MyTeam, teamLabel } from "@backend/features/teams/contract";
import { AppModalBody, AppModalFooter } from "../../../components/app-modal";
import { useAppModal } from "../../../components/open-app-modal";
import { parseOnshapeElement } from "../../../lib/onshape-url";
import { StatusColor } from "../../../lib/style-constants";
import { m } from "../../../paraglide/messages";
import { useIsSignedIn } from "../../auth/access-level";
import { startSignIn } from "../../auth/sign-in";
import { openUploadKey } from "../open-upload-key";
import type { ImportFrom } from "../import/import-robot";
import { TEAM_SETUP_URL } from "../navigation";
import { useCreateDesignMutation, useImportRobotMutation } from "../queries";
import { fromRecordValues, toRecordValues } from "../record-values";
import { setupOf, useTeamSetupsQuery } from "../team-setup-queries";
import { RecordFields } from "./record-fields";

/** Picks no team. */
const SOLO = "solo";

export type RobotStart = "agent" | "step" | "onshape";

export interface RobotTransfer {
    id: string;
    /** What the program calls it. */
    name: string;
}

interface NewRobotFormProps {
    teams: MyTeam[];
    /** @default agent */
    initialStart?: RobotStart;
    /** One on its way from a CAD program, in place of a choice of where to start. */
    transfer?: RobotTransfer;
}

export function NewRobotForm(props: NewRobotFormProps): ReactNode {
    const { teams, initialStart = "agent", transfer } = props;
    const modal = useAppModal();
    const navigate = useNavigate();
    const create = useCreateDesignMutation();
    const isSignedIn = useIsSignedIn();
    const setups = useTeamSetupsQuery();
    const open = (id: string) =>
        void navigate({ to: "/aster/$designId", params: { designId: id } });
    const importRobot = useImportRobotMutation(open);
    const [name, setName] = useState(transfer?.name ?? "");
    const [teamId, setTeamId] = useState(teams[0]?.id ?? SOLO);

    const [isPast, setIsPast] = useState(false);
    const [values, setValues] = useState(toRecordValues);
    const record = isPast ? fromRecordValues(values) : undefined;

    const [start, setStart] = useState(transfer ? "step" : initialStart);
    const [step, setStep] = useState<File | null>(null);
    const [link, setLink] = useState("");
    const assembly = toAssembly(link);
    const setup = setupOf(setups.data, teamId === SOLO ? undefined : teamId);
    const hasNoSetup =
        setups.isSuccess && Object.keys(setup?.setup ?? {}).length === 0;
    const from = transfer
        ? { transfer: transfer.id }
        : importOf(start, step, assembly);

    const submit = (event: SubmitEvent) => {
        event.preventDefault();
        const robot = {
            teamId: teamId === SOLO ? undefined : teamId,
            name: name.trim(),
            record
        };
        if (from) {
            importRobot.mutate({ from, robot });
            modal.close();
            return;
        }
        create.mutate(robot, {
            onSuccess: ({ id, uploadKey }) => {
                modal.close();
                // One entered by hand may never be published
                if (!record) openUploadKey(uploadKey);
                open(id);
            }
        });
    };

    return (
        <form onSubmit={submit}>
            <AppModalBody>
                <TextInput
                    label={m.asterName()}
                    value={name}
                    maxLength={MAX_DESIGN_NAME_LENGTH}
                    onChange={(event) => setName(event.currentTarget.value)}
                    data-autofocus
                />
                {teams.length > 0 && (
                    <Select
                        label={m.asterTeam()}
                        value={teamId}
                        onChange={(value) => value && setTeamId(value)}
                        data={[
                            ...teams.map(({ id, first }) => ({
                                value: id,
                                label: teamLabel(first)
                            })),
                            { value: SOLO, label: m.asterSolo() }
                        ]}
                        allowDeselect={false}
                    />
                )}
                {!transfer && (
                    <Input.Wrapper label={m.asterStart()}>
                        <SegmentedControl<RobotStart>
                            fullWidth
                            value={start}
                            onChange={setStart}
                            data={[
                                { value: "agent", label: m.asterStartAgent() },
                                { value: "step", label: m.asterStartStep() },
                                {
                                    value: "onshape",
                                    label: m.asterStartOnshape()
                                }
                            ]}
                        />
                    </Input.Wrapper>
                )}
                {start === "agent" && hasNoSetup && (
                    <Anchor
                        onClick={modal.close}
                        renderRoot={(others) => (
                            <Link to={TEAM_SETUP_URL} {...others} />
                        )}
                    >
                        {m.asterSetupSuggest()}
                    </Anchor>
                )}
                {!transfer && start === "step" && (
                    <FileInput
                        label={m.asterStepFile()}
                        description={m.asterStepFileDescription()}
                        accept=".step,.stp"
                        leftSection={<FileArrowUpIcon />}
                        value={step}
                        onChange={setStep}
                        clearable
                    />
                )}
                {start === "onshape" &&
                    (isSignedIn ? (
                        <TextInput
                            label={m.asterOnshapeLink()}
                            value={link}
                            onChange={(event) =>
                                setLink(event.currentTarget.value)
                            }
                            error={
                                link && !assembly && m.asterOnshapeLinkInvalid()
                            }
                        />
                    ) : (
                        <Button variant="default" onClick={startSignIn}>
                            {m.asterOnshapeLinkSignIn()}
                        </Button>
                    ))}
                {start !== "agent" && (
                    <Text c={StatusColor.DIMMED}>{m.asterImportTakes()}</Text>
                )}
                <Switch
                    label={m.asterPastRobot()}
                    description={m.asterPastRobotDescription()}
                    checked={isPast}
                    onChange={(event) => setIsPast(event.currentTarget.checked)}
                />
                {isPast && (
                    <RecordFields values={values} onChange={setValues} />
                )}
            </AppModalBody>
            <AppModalFooter>
                <Button
                    type="submit"
                    ml="auto"
                    loading={create.isPending}
                    disabled={
                        !name.trim() ||
                        (isPast && !record) ||
                        (start !== "agent" && !from)
                    }
                >
                    {start === "agent" ? m.asterCreate() : m.asterImport()}
                </Button>
            </AppModalFooter>
        </form>
    );
}

/** The assembly a link is to, unless it's to a microversion, which Onshape doesn't export. */
function toAssembly(link: string): OnshapeImportIn | undefined {
    const path = parseOnshapeElement(link.trim());
    if (!path || path.instanceType === "m") return undefined;
    return { ...path, instanceType: path.instanceType };
}

function importOf(
    start: RobotStart,
    step: File | null,
    onshape: OnshapeImportIn | undefined
): ImportFrom | undefined {
    switch (start) {
        case "agent":
            return undefined;
        case "step":
            return step ? { step } : undefined;
        case "onshape":
            return onshape && { onshape };
    }
}
