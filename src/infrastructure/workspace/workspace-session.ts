import AsyncStorage from '@react-native-async-storage/async-storage';
import { appConfig, storageKeys } from '@/config/app';
import { HttpWorkspace, serverUrl } from './http-workspace';
import { getSessionToken } from '../session/session-token';
import { LocalWorkspace } from './local-workspace';
import { rememberLogin } from '../session/remembered-login';
import { saveKnownServer } from '../servers/known-servers';
const CONNECTION = storageKeys.connection;
export async function restoreWorkspace() {
    const raw = await AsyncStorage.getItem(CONNECTION);
    const saved = raw ? (JSON.parse(raw) as { url?: string; local?: boolean }) : null;
    const url = saved?.url ?? appConfig.defaultServerUrl;
    // Demo access is explicit on each launch; only a validated server session bypasses login.
    const gateway =
        !saved?.local && (saved?.url || process.env.EXPO_PUBLIC_API_URL)
            ? new HttpWorkspace(url, await getSessionToken(serverUrl(url)))
            : null;
    return { gateway, url };
}

const rememberServer = (url: string) => AsyncStorage.setItem(CONNECTION, JSON.stringify({ url }));
export const rememberLocal = (url?: string) =>
    AsyncStorage.setItem(CONNECTION, JSON.stringify({ local: true, url }));

export async function signInWorkspace(url: string, email: string, password: string) {
    const gateway = new HttpWorkspace(url, null);
    try {
        await gateway.login(email, password);
        const data = await gateway.load();
        await rememberServer(gateway.url);
        await rememberLogin(gateway.url, email);
        await saveKnownServer(gateway.url);
        return { gateway, data };
    } catch (error) {
        gateway.dispose();
        throw error;
    }
}
export async function openDemoWorkspace(url: string) {
    const gateway = new LocalWorkspace();
    const data = await gateway.load();
    await rememberLocal(url);
    return { gateway, data };
}
