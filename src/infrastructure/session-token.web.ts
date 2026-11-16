// Web sessions use an HttpOnly cookie. Never persist bearer tokens in browser storage.
export async function getSessionToken(origin: string): Promise<string | null> {
    void origin;
    return null;
}

export async function setSessionToken(origin: string, token: string | null) {
    void origin;
    void token;
}
