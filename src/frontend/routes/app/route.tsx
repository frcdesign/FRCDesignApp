import { useCompanionHandshake } from "../../features/companion/connection";
import {
    createFileRoute,
    Outlet,
    retainSearchParams,
    type SearchSchemaInput
} from "@tanstack/react-router";
import { AppShell } from "@mantine/core";
import { SelectingActionBar } from "../../components/selecting-action-bar";
import { useElementSize } from "@mantine/hooks";
import { Suspense } from "react";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { adoptOnshapeLaunch } from "../../lib/onshape-params";
import {
    type OnshapeLaunch,
    OnshapeLaunchType
} from "../../lib/onshape-launch";
import {
    adoptAppParams,
    APP_PARAM_KEYS,
    type AppParams,
    AppParamsType
} from "../../lib/app-params";
import { parseSearch } from "../../lib/search-params";
import { AppNavbar } from "../../components/app-navbar";
import { SplashScreen } from "../../components/splash-screen";
import { SectionLoading } from "../../components/app-notice";
import { useMessageListener } from "../../lib/messages";
import { usePushSync } from "../../lib/push-sync";
import { useVersionJobToasts } from "../../features/version-manager/job-toasts";
import { useAssemblyJobToasts } from "../../features/auto-assembly/job-toasts";
import { RootAppError } from "../../components/root-error";
import { EnvironmentBanner } from "../../features/environments/components/environment-banner";

export const Route = createFileRoute("/app")({
    component: App,
    validateSearch: (search: Record<string, unknown> & SearchSchemaInput) => ({
        ...parseSearch(OnshapeLaunchType, search),
        ...parseSearch(AppParamsType, search)
    }),
    search: {
        middlewares: [retainSearchParams([...APP_PARAM_KEYS])]
    },
    beforeLoad: ({ search }) => adoptUrl(search),
    errorComponent: RootAppError
});

// Once per load: after that the store is the source of truth, and in-app
// navigation drops everything but the app's own params from the url.
let adopted = false;

function adoptUrl(search: OnshapeLaunch & AppParams): void {
    if (adopted) {
        return;
    }
    adopted = true;
    adoptAppParams(search);
    adoptOnshapeLaunch(search);
}

function App() {
    const { ref: headerRef, height: headerHeight } = useElementSize();

    useMessageListener();
    useCompanionHandshake();
    usePushSync();
    useVersionJobToasts();
    useAssemblyJobToasts();

    return (
        <AppShell header={{ height: headerHeight || 56 }}>
            <AppShell.Header>
                <div ref={headerRef}>
                    <EnvironmentBanner />
                    <AppNavbar />
                </div>
            </AppShell.Header>
            {/* Cap the main region at one viewport so it (not the window)
                scrolls; the fixed header covers the top of this scrollbar,
                keeping it within the body. A column, so a page that wants its
                list in its own scroll container can have one by shrinking; a
                page that does not, like the home sections, keeps its content
                height and scrolls here. */}
            <AppShell.Main
                h="100dvh"
                style={{
                    display: "flex",
                    flexDirection: "column",
                    overflowY: "auto"
                }}
            >
                {/* Without a boundary here, a pending match suspends past
                    the navbar to the root and blanks the page. */}
                <Suspense
                    fallback={<SectionLoading title="Loading library..." />}
                >
                    <Outlet />
                </Suspense>
                <SelectingActionBar />
                <TanStackRouterDevtools />
            </AppShell.Main>
            {/* Over whichever library the app opened in, until it is answered. */}
            <SplashScreen />
        </AppShell>
    );
}
