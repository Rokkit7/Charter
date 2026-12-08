const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

/**
 * Browsers send the session cookie to the API from any page, so only known origins may call it.
 * Local development may also use any localhost port: only this machine can serve such a page.
 */
export function isAllowedOrigin(origin: string, clientOrigin: string, allowLocalOrigins: boolean) {
    return origin === clientOrigin || (allowLocalOrigins && LOCAL_ORIGIN.test(origin));
}
