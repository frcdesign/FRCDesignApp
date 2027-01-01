import { Anchor } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface WikiLinkProps {
    /** Of one of the app's own pages. */
    href: string;
    children: ReactNode;
}

/** To another page of the wiki, in the same tab, so going back returns here. */
export function WikiLink(props: WikiLinkProps): ReactNode {
    const { href, children } = props;
    const [path, hash] = href.split("#");
    const [to, query] = path.split("?");
    const search = Object.fromEntries(new URLSearchParams(query));
    return (
        <Anchor
            inherit
            renderRoot={(others) => (
                <Link to={to} search={search} hash={hash} {...others} />
            )}
        >
            {children}
        </Anchor>
    );
}
