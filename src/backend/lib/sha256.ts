export async function sha256Hex(
    content: string | Uint8Array<ArrayBuffer>
): Promise<string> {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        typeof content === "string"
            ? new TextEncoder().encode(content)
            : content
    );
    return [...new Uint8Array(digest)]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
}
