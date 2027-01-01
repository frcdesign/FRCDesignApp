import { createContext, type ReactNode, useContext } from "react";

const WordCards = createContext<(text: string) => ReactNode>((text) => text);

/** Draws text that names parts, with a card on each where the app has them. The viewer that runs without the app draws it plain. */
export const WordCardsProvider = WordCards.Provider;

export function useWordCards(): (text: string) => ReactNode {
    return useContext(WordCards);
}
