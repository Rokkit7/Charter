import { useForegroundPolling } from '@/hooks/use-foreground-polling';
import { copy } from '@/content/en';
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import type { WorkspaceData, WorkspaceGateway } from '@/application/workspace-gateway';
import { WorkspaceError } from '@/application/workspace-gateway';
import { taxonomies, type Taxonomy, type TaxonomyId } from '@/data/taxonomies';
import type { WorkspaceCommand } from '@/domain/workspace';
import type { NewAccount } from '@/domain/accounts';
import { HttpWorkspace } from '@/infrastructure/http-workspace';
import {
    rememberLocal,
    restoreWorkspace,
    signInWorkspace,
    openDemoWorkspace,
} from '@/infrastructure/workspace-session';
import { appConfig } from '@/config/app';
import type { Decision, Label } from '@/domain/labeling';
import { initialState, openImages } from '@/domain/labeling';
import { useToast } from '@/providers/toast-provider';

const empty: WorkspaceData = {
    state: initialState,
    images: [],
    taxonomies,
    revision: 0,
    account: null,
    dataset: null,
};
const operationId = () =>
    `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

export function useLabelingStore() {
    const [data, setData] = useState<WorkspaceData>(empty);
    const [ready, setReady] = useState(false);
    const [access, setAccess] = useState<'checking' | 'signed-out' | 'demo' | 'authenticated'>(
        'checking',
    );
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [errorCode, setErrorCode] = useState('');
    const [authRequired, setAuthRequired] = useState(false);
    const [mode, setMode] = useState<'local' | 'server'>('local');
    const [url, setUrl] = useState(appConfig.defaultServerUrl);
    const { show } = useToast();
    const [skipped, setSkipped] = useState<string[]>([]);
    const [focusId, setFocusId] = useState<string | null>(null);
    const gateway = useRef<WorkspaceGateway | null>(null);
    const identity = useRef('');
    const lock = useRef(false);
    const pending = useRef<{
        command: WorkspaceCommand;
        message: string | null;
        focus?: string;
    } | null>(null);
    const accept = useCallback(async (snapshot: WorkspaceData) => {
        const nextIdentity = `${snapshot.account?.id ?? 'local'}:${snapshot.dataset?.id ?? 'unassigned'}`;
        if (identity.current !== nextIdentity) {
            await Image.clearMemoryCache();
            identity.current = nextIdentity;
            setSkipped([]);
            setFocusId(null);
        }
        setData(snapshot);
    }, []);
    const failure = useCallback((cause: unknown) => {
        const code = cause instanceof WorkspaceError ? cause.code : 'storage';
        setErrorCode(code);
        setError(cause instanceof WorkspaceError ? cause.message : copy.couldNotSaveOnThisDevice);
        if (code === 'unauthorized') {
            setData(empty);
            setAuthRequired(true);
            setAccess('signed-out');
            setReady(false);
            void Image.clearMemoryCache().catch(() => {});
        }
    }, []);
    const load = useCallback(async () => {
        if (lock.current) return;
        lock.current = true;
        setBusy(true);
        setError(null);
        try {
            let active = gateway.current;
            if (!active) {
                const restored = await restoreWorkspace();
                active = restored.gateway;
                setUrl(restored.url);
            }
            if (!active) {
                setAccess('signed-out');
                return;
            }
            gateway.current = active;
            setMode(active.kind);
            if (active instanceof HttpWorkspace) setUrl(active.url);
            await accept(await active.load());
            setReady(true);
            setAccess(active.kind === 'local' ? 'demo' : 'authenticated');
            setAuthRequired(false);
            pending.current = null;
            setErrorCode('');
        } catch (cause) {
            const code = cause instanceof WorkspaceError ? cause.code : 'storage';
            setErrorCode(code);
            setAuthRequired(code === 'unauthorized');
            setAccess((current) =>
                current === 'checking' || code === 'unauthorized' ? 'signed-out' : current,
            );
            setError(cause instanceof Error ? cause.message : copy.couldNotOpenYourWorkspaceRetry);
        } finally {
            lock.current = false;
            setBusy(false);
        }
    }, [accept]);
    useEffect(() => {
        const timer = setTimeout(() => {
            void load();
        }, 0);
        return () => {
            clearTimeout(timer);
            gateway.current?.dispose();
        };
    }, [load]);
    const [checkingDataset, setCheckingDataset] = useState(false);
    const [datasetCheckError, setDatasetCheckError] = useState(false);
    const discoveryInFlight = useRef(false);
    const refreshDataset = useCallback(async () => {
        const active = gateway.current;
        if (
            !(active instanceof HttpWorkspace) ||
            lock.current ||
            pending.current ||
            discoveryInFlight.current
        )
            return true;
        const expectedAccount = identity.current.split(':')[0];
        discoveryInFlight.current = true;
        setCheckingDataset(true);
        try {
            const snapshot = await active.load();
            if (active !== gateway.current) return true;
            if (snapshot.account?.id !== expectedAccount) {
                failure(new WorkspaceError('unauthorized', copy.sessionAccountChanged));
                return false;
            }
            if (!lock.current && !pending.current && snapshot.dataset) await accept(snapshot);
            setDatasetCheckError(false);
            return true;
        } catch (cause) {
            if (active === gateway.current) {
                if (cause instanceof WorkspaceError && cause.code === 'unauthorized')
                    failure(cause);
                else setDatasetCheckError(true);
            }
            return false;
        } finally {
            discoveryInFlight.current = false;
            setCheckingDataset(false);
        }
    }, [accept, failure]);
    useForegroundPolling(
        access === 'authenticated' && !data.dataset,
        refreshDataset,
        appConfig.datasetPollIntervalMs,
        appConfig.datasetPollMaxIntervalMs,
    );
    const persist = async (command: WorkspaceCommand, message: string | null, focus?: string) => {
        if (lock.current || !gateway.current) return false;
        lock.current = true;
        setBusy(true);
        setError(null);
        pending.current = { command, message, focus };
        try {
            await accept(await gateway.current.execute(command));
            if (message) show(message);
            if (focus) {
                setFocusId(focus);
                setSkipped((ids) => ids.filter((id) => id !== focus));
            }
            pending.current = null;
            setErrorCode('');
            return true;
        } catch (cause) {
            failure(cause);
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };
    const { state, images } = data;
    const queue = openImages(images, state, skipped);
    const focused = queue.find((image) => image.id === focusId);
    const orderedQueue = focused
        ? [focused, ...queue.filter((image) => image.id !== focusId)]
        : queue;
    const current = orderedQueue[0];
    const taxonomy = data.taxonomies.find((t) => t.id === state.activeTaxonomy)!;
    const blocked = busy || !!error || !ready || authRequired;
    const decide = async (
        label: Label,
        quality = false,
        pitfalls?: { taxonomy: Taxonomy; ids: string[] },
    ) => {
        if (blocked || !current || (pitfalls && !pitfalls.ids.length)) return false;
        if (
            pitfalls &&
            pitfalls.ids.some((id) => !pitfalls.taxonomy.entries.some((p) => p.id === id))
        )
            return false;
        const id = operationId();
        const decision: Decision = {
            image_id: current.id,
            label,
            high_quality: quality,
            taxonomy_id: pitfalls?.taxonomy.id ?? null,
            taxonomy_version: pitfalls?.taxonomy.version ?? null,
            pitfall_ids: pitfalls?.ids ?? [],
            operation_id: id,
            updated_at: new Date().toISOString(),
        };
        return persist(
            { type: 'decision', decision, operation_id: id, expected_revision: data.revision },
            pitfalls ? copy.pitfallsSaved(pitfalls.ids.length) : null,
        );
    };
    const undo = async () => {
        if (!blocked && state.decisions.length)
            await persist(
                {
                    type: 'undo',
                    operation_id: operationId(),
                    expected_revision: data.revision,
                },
                'Last decision undone. Review this image again.',
                state.decisions.at(-1)!.image_id,
            );
    };
    const retry = async () => {
        if (
            ['revision_conflict', 'operation_conflict', 'account_changed'].includes(errorCode) ||
            !ready ||
            !pending.current
        ) {
            await load();
            return;
        }
        const task = pending.current;
        await persist(task.command, task.message, task.focus);
    };
    const changeTaxonomy = async (id: TaxonomyId) => {
        if (!blocked && data.dataset)
            await persist(
                {
                    type: 'taxonomy',
                    taxonomy_id: id,
                    operation_id: operationId(),
                    expected_revision: data.revision,
                },
                'Taxonomy preference saved',
            );
    };
    const switchWorkspace = async (
        open: () => Promise<{ gateway: WorkspaceGateway; data: WorkspaceData }>,
        message?: string,
    ) => {
        if (lock.current) return false;
        lock.current = true;
        setBusy(true);
        setError(null);
        try {
            const next = await open();
            await accept(next.data);
            gateway.current?.dispose();
            gateway.current = next.gateway;
            setMode(next.gateway.kind);
            setAccess(next.gateway.kind === 'server' ? 'authenticated' : 'demo');
            if (next.gateway instanceof HttpWorkspace) setUrl(next.gateway.url);
            setReady(true);
            setAuthRequired(false);
            setSkipped([]);
            setFocusId(null);
            pending.current = null;
            setErrorCode('');
            if (message) show(message);
            return true;
        } catch (cause) {
            failure(cause);
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };
    const connect = (url: string, email: string, password: string) =>
        switchWorkspace(
            () => signInWorkspace(url, email, password),
            'Signed in to your research workspace',
        );
    const disconnect = async () => {
        if (lock.current) return false;
        lock.current = true;
        setBusy(true);
        setError(null);
        try {
            await gateway.current?.logout();
            gateway.current?.dispose();
            await rememberLocal(url);
            await Image.clearMemoryCache();
            gateway.current = null;
            identity.current = '';
            setData(empty);
            setMode('local');
            setAccess('signed-out');
            setAuthRequired(false);
            setReady(false);
            setSkipped([]);
            setFocusId(null);
            pending.current = null;
            setErrorCode('');
            show(copy.signedOut);
            return true;
        } catch (cause) {
            failure(cause);
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };
    const startDemo = () => switchWorkspace(() => openDemoWorkspace(url));
    const manifest = async (team = false) => {
        if (!gateway.current) throw new Error(copy.openAWorkspaceBeforeExporting);
        return gateway.current.manifest(team);
    };
    const accountAction = useCallback(
        async <T>(action: (server: HttpWorkspace) => Promise<T>) => {
            const server = gateway.current;
            if (!(server instanceof HttpWorkspace))
                throw new WorkspaceError('account', copy.signInToManageAnAccount);
            try {
                return await action(server);
            } catch (cause) {
                if (cause instanceof WorkspaceError && cause.code === 'unauthorized')
                    failure(cause);
                throw cause;
            }
        },
        [failure],
    );
    const accountActions = useMemo(
        () => ({
            listAccounts: () => accountAction((server) => server.listAccounts()),
            createAccount: (input: NewAccount) =>
                accountAction((server) => server.createAccount(input)),
            revokeAccount: (id: string) => accountAction((server) => server.revokeAccount(id)),
            changePassword: (current: string, next: string) =>
                accountAction((server) => server.changePassword(current, next)),
        }),
        [accountAction],
    );
    return {
        state,
        images,
        taxonomies: data.taxonomies,
        account: data.account,
        dataset: data.dataset,
        mode,
        serverUrl: url,
        authRequired,
        ready,
        access,
        busy,
        error,
        errorCode,
        current,
        queue: orderedQueue,
        taxonomy,
        blocked,
        skipped,
        decide,
        undo,
        retry,
        changeTaxonomy,
        connect,
        disconnect,
        startDemo,
        manifest,
        ...accountActions,
        checkingDataset,
        datasetCheckError,
        refreshDataset,
        skip: () => {
            if (!blocked && current) {
                setSkipped((ids) => [...ids, current.id]);
                show(copy.skippedForThisSessionImageRemains);
            }
        },
        restoreSkipped: () => setSkipped([]),
    };
}
