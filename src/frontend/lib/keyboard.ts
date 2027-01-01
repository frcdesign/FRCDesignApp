import { useEffect } from "react";

/**
 * Has an Android phone's keyboard shorten the page while this is shown. By default it slides the page up instead, which
 * can leave a black space once it closes.
 */
export function useKeyboardShortensPage(isOn: boolean): void {
    useEffect(() => {
        const viewport = document.querySelector<HTMLMetaElement>(
            'meta[name="viewport"]'
        );
        if (!isOn || !viewport) return;
        const { content } = viewport;
        viewport.content = `${content}, interactive-widget=resizes-content`;
        return () => {
            viewport.content = content;
        };
    }, [isOn]);
}
