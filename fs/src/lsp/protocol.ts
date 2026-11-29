/** The LSP constants the language features use, so they run without the protocol's packages (as in a browser). */

export const CompletionItemKind = {
    Text: 1,
    Function: 3,
    Field: 5,
    Variable: 6,
    Class: 7,
    Property: 10,
    Unit: 11,
    Keyword: 14,
    Enum: 13,
    Constant: 21,
    EnumMember: 20,
    Operator: 24
} as const;

export const InsertTextFormat = { PlainText: 1, Snippet: 2 } as const;

export const MarkupKind = { PlainText: "plaintext", Markdown: "markdown" } as const;

export const SymbolKind = {
    Class: 5,
    Enum: 10,
    Function: 12,
    Constant: 14,
    EnumMember: 22,
    Struct: 23,
    Operator: 25
} as const;

export const FoldingRangeKind = { Comment: "comment", Imports: "imports", Region: "region" } as const;

export type CompletionItemKind = (typeof CompletionItemKind)[keyof typeof CompletionItemKind];
export type SymbolKind = (typeof SymbolKind)[keyof typeof SymbolKind];
