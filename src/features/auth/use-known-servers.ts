import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { WorkspaceError } from '@/application/workspace-gateway';
import { serverUrl } from '@/infrastructure/workspace/http-workspace';
import {
    forgetKnownServer,
    loadKnownServers,
    saveKnownServer,
} from '@/infrastructure/servers/known-servers';
import { checkServer, checking, type ServerStatus } from '@/infrastructure/servers/server-status';

const refreshIntervalMs = 10_000;
const isForeground = () => AppState.currentState === 'active';

/** The saved server list together with a live up/down reading for each entry. */
export function useKnownServers() {
    const [servers, setServers] = useState<string[]>([]);
    const [statuses, setStatuses] = useState<Record<string, ServerStatus>>({});
    const listKey = servers.join('|');

    useEffect(() => {
        let active = true;
        void loadKnownServers().then((known) => {
            if (active) setServers(known);
        });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const urls = listKey ? listKey.split('|') : [];
        let active = true;
        const refresh = async () => {
            const readings = await Promise.all(
                urls.map(async (url) => [url, await checkServer(url)] as const),
            );
            if (active) setStatuses((known) => ({ ...known, ...Object.fromEntries(readings) }));
        };
        void refresh();
        const timer = setInterval(() => isForeground() && void refresh(), refreshIntervalMs);
        return () => {
            active = false;
            clearInterval(timer);
        };
    }, [listKey]);

    /** Saves a typed address; resolves to the normalized origin or the reason it was refused. */
    const add = useCallback(async (text: string): Promise<{ url: string } | { error: string }> => {
        try {
            const url = serverUrl(text);
            await saveKnownServer(url);
            setServers(await loadKnownServers());
            return { url };
        } catch (cause) {
            return { error: cause instanceof WorkspaceError ? cause.message : String(cause) };
        }
    }, []);

    const remove = useCallback(async (url: string) => {
        await forgetKnownServer(url);
        setServers(await loadKnownServers());
    }, []);

    return {
        servers,
        statusOf: (url: string): ServerStatus => statuses[url] ?? checking,
        add,
        remove,
    };
}
export type KnownServers = ReturnType<typeof useKnownServers>;
