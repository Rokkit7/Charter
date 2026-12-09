import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '@/config/app';
import { serverUrl } from '../workspace/http-workspace';

/**
 * Servers the person has added or signed in to, newest first. A deployment can preconfigure one
 * through EXPO_PUBLIC_API_URL; otherwise the list starts empty rather than guessing an address.
 */
export async function loadKnownServers() {
    return withConfigured(await readSaved());
}

export async function saveKnownServer(url: string) {
    const origin = serverUrl(url);
    const saved = await readSaved();
    await write([origin, ...saved.filter((known) => known !== origin)]);
}

export async function forgetKnownServer(url: string) {
    await write((await readSaved()).filter((known) => known !== url));
}

function withConfigured(saved: string[]) {
    const configured = process.env.EXPO_PUBLIC_API_URL;
    if (!configured) return saved;
    try {
        const origin = serverUrl(configured);
        return saved.includes(origin) ? saved : [...saved, origin];
    } catch {
        return saved;
    }
}

async function readSaved(): Promise<string[]> {
    try {
        const raw = await AsyncStorage.getItem(storageKeys.knownServers);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed)
            ? parsed.filter((item): item is string => typeof item === 'string')
            : [];
    } catch {
        return [];
    }
}

const write = (servers: string[]) =>
    AsyncStorage.setItem(storageKeys.knownServers, JSON.stringify(servers));
