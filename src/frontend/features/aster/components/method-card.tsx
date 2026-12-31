import {
    Badge,
    Button,
    Card,
    Group,
    Image,
    Menu,
    Stack,
    Text,
    Tooltip
} from "@mantine/core";
import { modals } from "@mantine/modals";
import {
    ArrowSquareOutIcon,
    CheckIcon,
    CubeIcon,
    PencilSimpleIcon,
    TrashIcon,
    XIcon
} from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
    blueAllianceUrl,
    type ProvenMethod
} from "@backend/features/aster/methods-contract";
import { teamLabel } from "@backend/features/teams/contract";
import { TOPICS } from "../../../../../skill/src/assembly/topics.ts";
import { MenuButton } from "../../../components/app-menu";
import {
    CATEGORY_COLOR,
    FontWeight,
    RENDER_BACKGROUND,
    StatusColor
} from "../../../lib/style-constants";
import { openUrlInNewTab } from "../../../lib/url";
import { m } from "../../../paraglide/messages";
import {
    methodPictureUrl,
    useApproveMethodMutation,
    useDeleteMethodMutation
} from "../queries";
import { changeLabel, robotTeamLabel, worksLabel } from "../record-values";

const PICTURE_HEIGHT = 220;

interface MethodCardProps {
    method: ProvenMethod;
    /** Whether the caller decides which every team sees. */
    canApprove: boolean;
    /** The link its robot was opened with. */
    link?: string;
    /** Whether it's on its robot's own page, which says whose it is. @default false */
    isOnRobot?: boolean;
    /** Opens it to change; absent for whoever can't. */
    onEdit?: () => void;
}

/** One way a team solved something: why it worked, and what they'd change. */
export function MethodCard(props: MethodCardProps): ReactNode {
    const { method, canApprove, link, isOnRobot = false, onEdit } = props;
    const { id, topic, title, works, change, url, file, picture } = method;
    const { parts, view, robot, isApproved, at } = method;
    const approve = useApproveMethodMutation(id);
    const remove = useDeleteMethodMutation(robot.id);
    const cadUrl = url ?? (isOnRobot ? undefined : robot.cadUrl);
    const blueAlliance = isOnRobot
        ? undefined
        : blueAllianceUrl(robot.team, robot);
    const confirmDelete = () =>
        modals.openConfirmModal({
            title: m.asterMethodDelete(),
            children: <Text>{m.asterDeleteConfirm({ name: title })}</Text>,
            labels: {
                confirm: m.asterMethodDelete(),
                cancel: m.asterCancel()
            },
            confirmProps: { color: StatusColor.ERROR },
            onConfirm: () => remove.mutate(id)
        });
    return (
        <Card>
            {picture && (
                <Card.Section bg={RENDER_BACKGROUND}>
                    <Image
                        src={methodPictureUrl(robot.id, picture, link)}
                        h={PICTURE_HEIGHT}
                        fit="contain"
                    />
                </Card.Section>
            )}
            <Stack gap="sm" mt={picture && "md"} flex={1}>
                <Group justify="space-between" align="flex-start">
                    <Text fw={FontWeight.SEMI_BOLD} size="md">
                        {title}
                    </Text>
                    {onEdit && (
                        <MenuButton>
                            <Menu.Item
                                leftSection={<PencilSimpleIcon />}
                                onClick={onEdit}
                            >
                                {m.asterMethodEdit()}
                            </Menu.Item>
                            <Menu.Item
                                leftSection={<TrashIcon />}
                                color={StatusColor.ERROR}
                                onClick={confirmDelete}
                            >
                                {m.asterMethodDelete()}
                            </Menu.Item>
                        </MenuButton>
                    )}
                </Group>
                <Group gap="xs" wrap="wrap">
                    <Badge color={CATEGORY_COLOR}>{TOPICS[topic]}</Badge>
                    {robot.builtBy !== undefined && (
                        <Tooltip
                            label={
                                robot.team
                                    ? m.asterMethodInferredHelp({
                                          team: teamLabel(robot.team)
                                      })
                                    : m.asterMethodInferredHelpSolo()
                            }
                        >
                            <Badge>{m.asterMethodInferred()}</Badge>
                        </Tooltip>
                    )}
                    {!robot.isPublic && (
                        <Tooltip label={m.asterMethodTeamOnlyHelp()}>
                            <Badge>{m.asterMethodTeamOnly()}</Badge>
                        </Tooltip>
                    )}
                    {robot.isPublic && !isApproved && (
                        <Tooltip label={m.asterMethodInReviewHelp()}>
                            <Badge color={StatusColor.WARNING}>
                                {m.asterMethodInReview()}
                            </Badge>
                        </Tooltip>
                    )}
                </Group>
                {!isOnRobot && (
                    <Text c={StatusColor.DIMMED}>
                        {[
                            robotTeamLabel(robot.team, robot),
                            robot.name,
                            m.asterSeasonOf({ season: String(robot.season) }),
                            robot.results
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                    </Text>
                )}
                <Said label={worksLabel(robot)}>{works}</Said>
                <Said label={changeLabel(robot)}>{change}</Said>
                <Group gap="xs" wrap="wrap" mt="auto">
                    {(!isOnRobot || file) && (
                        <Button
                            size="compact-sm"
                            leftSection={<CubeIcon />}
                            renderRoot={(others) => (
                                <Link
                                    to="/aster/$designId"
                                    params={{ designId: robot.id }}
                                    search={{
                                        link,
                                        assembly: file,
                                        view,
                                        // A view picks out its own
                                        parts: view
                                            ? undefined
                                            : parts?.join(",")
                                    }}
                                    {...others}
                                />
                            )}
                        >
                            {file
                                ? m.asterMethodOpenModel()
                                : m.asterMethodOpen()}
                        </Button>
                    )}
                    {cadUrl && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(cadUrl)}
                        >
                            {m.asterMethodOpenCad()}
                        </Button>
                    )}
                    {blueAlliance && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={<ArrowSquareOutIcon />}
                            onClick={() => openUrlInNewTab(blueAlliance)}
                        >
                            {m.asterBlueAlliance()}
                        </Button>
                    )}
                    {canApprove && robot.isPublic && (
                        <Button
                            size="compact-sm"
                            variant="default"
                            leftSection={isApproved ? <XIcon /> : <CheckIcon />}
                            loading={approve.isPending}
                            onClick={() =>
                                approve.mutate({ isApproved: !isApproved, at })
                            }
                        >
                            {isApproved
                                ? m.asterMethodUnapprove()
                                : m.asterMethodApprove()}
                        </Button>
                    )}
                </Group>
            </Stack>
        </Card>
    );
}

interface SaidProps {
    label: string;
    children: string;
}

function Said(props: SaidProps): ReactNode {
    const { label, children } = props;
    return (
        <Stack gap={0}>
            <Text fw={FontWeight.SEMI_BOLD}>{label}</Text>
            <Text style={{ whiteSpace: "pre-wrap" }}>{children}</Text>
        </Stack>
    );
}
