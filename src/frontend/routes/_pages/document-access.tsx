import { Button, Group } from "@mantine/core";
import { SignInIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";
import { type ReactNode } from "react";
import { PERSONAL_COMPANY_ID } from "@backend/features/auth/personal-company";
import {
    ACCESS_PROBLEM_PARAM,
    AccessProblem,
    PERSONAL_SIGN_IN_PARAM,
    SIGN_IN_ATTEMPTED_PARAM
} from "@backend/features/entry/access-problem";
import { PageNotice, ErrorIcon } from "../../components/app-notice";
import { OpenUrlButton } from "../../components/open-url-button";
import { APPLICATIONS_PATH, toOnshapeOrigin } from "../../lib/url";
import { ReportButton } from "../../features/feedback/components/report-button";
import {
    type OnshapeLaunch,
    OnshapeLaunchType
} from "../../lib/onshape-launch";
import { parseSearch } from "../../lib/search-params";
import { m } from "../../paraglide/messages";

const DocumentAccessSearch = OnshapeLaunchType.extend({
    [ACCESS_PROBLEM_PARAM]: z.enum(AccessProblem).optional().catch(undefined)
});

export const Route = createFileRoute("/_pages/document-access")({
    component: DocumentAccess,
    validateSearch: (search) => parseSearch(DocumentAccessSearch, search)
});

/**
 * Where `/init` sends a launch whose Onshape grant can't edit the document.
 * Sign-in asks for an enterprise's own company, so the grants a caller can get
 * wrong are a company's for a personal document, which Onshape never asks
 * about, and any for a classroom's, which sign-in can't ask for; anything else
 * that can't edit is view-only.
 */
function DocumentAccess(): ReactNode {
    const { [ACCESS_PROBLEM_PARAM]: problem, ...launch } = Route.useSearch();
    const isPersonalDocument =
        (launch.companyId ?? PERSONAL_COMPANY_ID) === PERSONAL_COMPANY_ID;
    const title = m.documentAccessTitle();

    if (problem === AccessProblem.CLASSROOM) {
        return (
            <PageNotice
                icon={<ErrorIcon />}
                title={title}
                description={m.documentAccessClassroom()}
                action={
                    <Group gap="xs" justify="center" wrap="wrap">
                        <OpenUrlButton
                            text={m.documentAccessOpenApplications()}
                            url={
                                toOnshapeOrigin(launch.server) +
                                APPLICATIONS_PATH
                            }
                        />
                        <ReportButton
                            report={{ shown: title, kind: problem }}
                        />
                    </Group>
                }
            />
        );
    }
    if (
        (problem === AccessProblem.OTHER_ACCOUNT ||
            problem === AccessProblem.OTHER_ACCOUNT_AGAIN) &&
        isPersonalDocument
    ) {
        return (
            <PageNotice
                icon={<ErrorIcon />}
                title={title}
                description={
                    problem === AccessProblem.OTHER_ACCOUNT_AGAIN
                        ? m.documentAccessOtherAccountAgain()
                        : m.documentAccessOtherAccount()
                }
                action={
                    <Group gap="xs" justify="center" wrap="wrap">
                        <Button
                            leftSection={<SignInIcon />}
                            onClick={() => signInToPersonalAccount(launch)}
                        >
                            {m.documentAccessSignIn()}
                        </Button>
                        <ReportButton
                            report={{ shown: title, kind: problem }}
                        />
                    </Group>
                }
            />
        );
    }
    return (
        <PageNotice
            icon={<ErrorIcon />}
            title={title}
            description={m.documentAccessViewOnly()}
            action={
                <ReportButton
                    report={{ shown: title, kind: AccessProblem.VIEW_ONLY }}
                />
            }
        />
    );
}

/**
 * Asks for no company, so Onshape lets the caller choose their personal
 * account, and returns to `/init`, which checks the grant against the document.
 * Marked as a sign-in already made, so `/init` keeps whichever account was chosen.
 */
function signInToPersonalAccount(launch: OnshapeLaunch): void {
    const entries = Object.entries(launch).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string"
    );
    const init = new URLSearchParams(entries);
    init.set(SIGN_IN_ATTEMPTED_PARAM, "1");
    init.set(PERSONAL_SIGN_IN_PARAM, "1");
    const query = new URLSearchParams({
        redirectUrl: `/init?${init.toString()}`
    });
    window.location.href = `/auth/sign-in?${query.toString()}`;
}
