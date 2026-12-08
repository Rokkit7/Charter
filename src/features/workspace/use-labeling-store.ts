import { useForegroundPolling } from '@/hooks/use-foreground-polling';
import { copy } from '@/content/en';
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import type { WorkspaceData, WorkspaceGateway } from '@/application/workspace-gateway';
import { errorCodeOf, isUnauthorized, WorkspaceError } from '@/application/workspace-gateway';
import { taxonomies, type TaxonomyId } from '@/data/taxonomies';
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
import type { Label } from '@/domain/labeling';
import { initialState, openImages, orderReviewQueue } from '@/domain/labeling';
import { useToast } from '@/providers/toast-provider';
import {
    buildDecision,
    isValidPitfallSelection,
    newOperationId,
    type PitfallSelection,
} from './decision-input';
import { applyCommand, applyPending, staleStateCodes, type SaveTask } from './pending-commands';

type Access = 'checking' | 'signed-out' | 'demo' | 'authenticated';
type OpenedWorkspace = { gateway: WorkspaceGateway; data: WorkspaceData };

const empty: WorkspaceData = {
    state: initialState,
    images: [],
    taxonomies,
    revision: 0,
    account: null,
    dataset: null,
};

const accessFor = (gateway: WorkspaceGateway): Access =>
    gateway.kind === 'local' ? 'demo' : 'authenticated';

/** Identifies whose data is on screen; a change means cached images and progress must go. */
const identityOf = (snapshot: WorkspaceData) =>
    `${snapshot.account?.id ?? 'local'}:${snapshot.dataset?.id ?? 'unassigned'}`;

const accountIdOf = (identity: string) => identity.split(':')[0];

export function useLabelingStore() {
    const [data, setData] = useState<WorkspaceData>(empty);
    const [ready, setReady] = useState(false);
    const [access, setAccess] = useState<Access>('checking');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [errorCode, setErrorCode] = useState('');
    const [authRequired, setAuthRequired] = useState(false);
    const [mode, setMode] = useState<'local' | 'server'>('local');
    const [url, setUrl] = useState(appConfig.defaultServerUrl);
    const { show } = useToast();
    const [skipped, setSkipped] = useState<string[]>([]);
    const [deferred, setDeferred] = useState<string[]>([]);
    const [focusId, setFocusId] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [checkingDataset, setCheckingDataset] = useState(false);
    const [datasetCheckError, setDatasetCheckError] = useState(false);
    const gateway = useRef<WorkspaceGateway | null>(null);
    const identity = useRef('');
    const lock = useRef(false);
    const confirmed = useRef<WorkspaceData>(empty);
    const saveQueue = useRef<SaveTask[]>([]);
    const saveWorker = useRef<Promise<void> | null>(null);
    const discoveryInFlight = useRef(false);

    // --- Small shared steps -------------------------------------------------------------

    const isIdle = useCallback(() => !lock.current && saveQueue.current.length === 0, []);
    const isLockedOrSaving = () => lock.current || saveWorker.current !== null;

    const requeue = useCallback((imageId: string) => {
        setDeferred((ids) => [...ids.filter((id) => id !== imageId), imageId]);
    }, []);

    const clearReviewProgress = useCallback(() => {
        setSkipped([]);
        setDeferred([]);
        setFocusId(null);
    }, []);

    const dropQueuedSaves = useCallback(() => {
        for (const task of saveQueue.current) task.resolve(false);
        saveQueue.current = [];
    }, []);

    const rememberEndpoint = useCallback((active: WorkspaceGateway) => {
        setMode(active.kind);
        if (active instanceof HttpWorkspace) setUrl(active.url);
    }, []);

    /** Runs one exclusive workspace operation: blocks the UI and reports a failure as `false`. */
    const runExclusive = useCallback(
        async (task: () => Promise<boolean>, onError: (cause: unknown) => boolean) => {
            lock.current = true;
            setBusy(true);
            setError(null);
            try {
                return await task();
            } catch (cause) {
                return onError(cause);
            } finally {
                lock.current = false;
                setBusy(false);
            }
        },
        [],
    );

    // --- Confirmed state and failures ---------------------------------------------------

    const accept = useCallback(
        async (snapshot: WorkspaceData) => {
            const nextIdentity = identityOf(snapshot);
            if (identity.current !== nextIdentity) {
                await Image.clearMemoryCache();
                identity.current = nextIdentity;
                dropQueuedSaves();
                clearReviewProgress();
            }
            confirmed.current = snapshot;
            setData(applyPending(snapshot, saveQueue.current));
        },
        [dropQueuedSaves, clearReviewProgress],
    );

    const signOutAfterUnauthorized = useCallback(() => {
        setData(empty);
        dropQueuedSaves();
        setAuthRequired(true);
        setAccess('signed-out');
        setReady(false);
        void Image.clearMemoryCache().catch(() => {});
    }, [dropQueuedSaves]);

    const failure = useCallback(
        (cause: unknown) => {
            setErrorCode(errorCodeOf(cause));
            setError(
                cause instanceof WorkspaceError ? cause.message : copy.couldNotSaveOnThisDevice,
            );
            if (isUnauthorized(cause)) signOutAfterUnauthorized();
        },
        [signOutAfterUnauthorized],
    );

    const failed = useCallback(
        (cause: unknown) => {
            failure(cause);
            return false;
        },
        [failure],
    );

    // --- Loading and restoring the workspace --------------------------------------------

    const resolveGateway = useCallback(async () => {
        if (gateway.current) return gateway.current;
        const restored = await restoreWorkspace();
        setUrl(restored.url);
        return restored.gateway;
    }, []);

    const loadFailed = useCallback((cause: unknown) => {
        const code = errorCodeOf(cause);
        setErrorCode(code);
        setAuthRequired(code === 'unauthorized');
        setAccess((current) =>
            current === 'checking' || code === 'unauthorized' ? 'signed-out' : current,
        );
        setError(cause instanceof Error ? cause.message : copy.couldNotOpenYourWorkspaceRetry);
        return false;
    }, []);

    const loadWorkspace = useCallback(async () => {
        const active = await resolveGateway();
        if (!active) {
            setAccess('signed-out');
            return false;
        }
        gateway.current = active;
        rememberEndpoint(active);
        await accept(await active.load());
        setReady(true);
        setAccess(accessFor(active));
        setAuthRequired(false);
        setSaving(false);
        setErrorCode('');
        return true;
    }, [accept, resolveGateway, rememberEndpoint]);

    const load = useCallback(async () => {
        if (lock.current) return false;
        return runExclusive(loadWorkspace, loadFailed);
    }, [runExclusive, loadWorkspace, loadFailed]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void load();
        }, 0);
        return () => {
            clearTimeout(timer);
            gateway.current?.dispose();
        };
    }, [load]);

    // --- Dataset discovery --------------------------------------------------------------

    const checkForDataset = useCallback(
        async (active: HttpWorkspace) => {
            const expectedAccount = accountIdOf(identity.current);
            const snapshot = await active.load();
            if (active !== gateway.current) return true;
            if (snapshot.account?.id !== expectedAccount) {
                failure(new WorkspaceError('unauthorized', copy.sessionAccountChanged));
                return false;
            }
            if (isIdle() && snapshot.dataset) await accept(snapshot);
            setDatasetCheckError(false);
            return true;
        },
        [accept, failure, isIdle],
    );

    const refreshDataset = useCallback(async () => {
        const active = gateway.current;
        if (!(active instanceof HttpWorkspace) || !isIdle() || discoveryInFlight.current)
            return true;
        discoveryInFlight.current = true;
        setCheckingDataset(true);
        try {
            return await checkForDataset(active);
        } catch (cause) {
            if (active === gateway.current) {
                if (isUnauthorized(cause)) failure(cause);
                else setDatasetCheckError(true);
            }
            return false;
        } finally {
            discoveryInFlight.current = false;
            setCheckingDataset(false);
        }
    }, [checkForDataset, failure, isIdle]);

    useForegroundPolling(
        access === 'authenticated' && !data.dataset,
        refreshDataset,
        appConfig.datasetPollIntervalMs,
        appConfig.datasetPollMaxIntervalMs,
    );

    // --- Save queue ---------------------------------------------------------------------

    const announceSaved = useCallback(
        (task: SaveTask) => {
            if (task.message) show(task.message);
            if (!task.focus) return;
            setFocusId(task.focus);
            setSkipped((ids) => ids.filter((id) => id !== task.focus));
        },
        [show],
    );

    const saveTask = useCallback(
        async (active: WorkspaceGateway, task: SaveTask) => {
            // The revision is fixed on the first attempt, so retries repeat the same command.
            task.assigned ??= { ...task.command, expected_revision: confirmed.current.revision };
            const snapshot = await active.execute(task.assigned);
            saveQueue.current.shift();
            await accept(snapshot);
            announceSaved(task);
            task.resolve(true);
            setErrorCode('');
        },
        [accept, announceSaved],
    );

    const rejectTask = useCallback(
        (task: SaveTask, cause: unknown) => {
            if (staleStateCodes.includes(errorCodeOf(cause))) task.assigned = undefined;
            task.resolve(false);
            failure(cause);
        },
        [failure],
    );

    const drainSaveQueue = useCallback(async () => {
        while (saveQueue.current.length > 0) {
            const active = gateway.current;
            if (!active) return;
            const task = saveQueue.current[0];
            try {
                await saveTask(active, task);
            } catch (cause) {
                rejectTask(task, cause);
                return;
            }
        }
    }, [saveTask, rejectTask]);

    const flushSaveQueue = useCallback(() => {
        if (saveWorker.current) return saveWorker.current;
        if (!saveQueue.current.length) return Promise.resolve();
        setSaving(true);
        const worker = drainSaveQueue().finally(() => {
            if (saveWorker.current === worker) saveWorker.current = null;
            setSaving(saveWorker.current !== null);
        });
        saveWorker.current = worker;
        return worker;
    }, [drainSaveQueue]);

    const enqueue = useCallback(
        (command: WorkspaceCommand, message: string | null, focus?: string, optimistic = false) => {
            if (!gateway.current || error) return Promise.resolve(false);
            const saved = new Promise<boolean>((resolve) => {
                saveQueue.current.push({ command, message, focus, optimistic, resolve });
            });
            if (optimistic) setData((snapshot) => applyCommand(snapshot, command));
            void flushSaveQueue();
            return saved;
        },
        [error, flushSaveQueue],
    );

    // --- What the screen is showing -----------------------------------------------------

    const { state, images } = data;
    const orderedQueue = orderReviewQueue(openImages(images, state, skipped), deferred, focusId);
    const current = orderedQueue[0];
    const taxonomy = data.taxonomies.find((t) => t.id === state.activeTaxonomy)!;
    const blocked = busy || saving || !!error || !ready || authRequired;
    const interactionBlocked = busy || !!error || !ready || authRequired;

    // --- User actions -------------------------------------------------------------------

    const decide = async (label: Label, quality = false, pitfalls?: PitfallSelection) => {
        if (interactionBlocked || !current) return false;
        if (pitfalls && !isValidPitfallSelection(pitfalls)) return false;
        const operationId = newOperationId();
        const decision = buildDecision(current.id, label, quality, operationId, pitfalls);
        const saved = enqueue(
            {
                type: 'decision',
                decision,
                operation_id: operationId,
                expected_revision: data.revision,
            },
            pitfalls ? copy.pitfallsSaved(pitfalls.ids.length) : null,
            undefined,
            !pitfalls,
        );
        // Pitfall choices wait for the server's confirmation; a plain label is applied at once.
        return pitfalls ? saved : true;
    };

    const undo = async () => {
        if (interactionBlocked || !state.decisions.length) return false;
        void enqueue(
            { type: 'undo', operation_id: newOperationId(), expected_revision: data.revision },
            copy.lastDecisionUndone,
            state.decisions.at(-1)!.image_id,
            true,
        );
        return true;
    };

    const skip = () => {
        if (interactionBlocked || !current) return;
        setSkipped((ids) => [...ids, current.id]);
        show(copy.skippedForThisSessionImageRemains);
    };

    const retry = async () => {
        if (!saveQueue.current.length) {
            await load();
            return;
        }
        if (staleStateCodes.includes(errorCode)) {
            if (!(await load())) return;
            saveQueue.current[0].assigned = undefined;
        } else {
            setError(null);
            setErrorCode('');
        }
        void flushSaveQueue();
    };

    const changeTaxonomy = async (id: TaxonomyId) => {
        if (blocked || !data.dataset) return;
        await enqueue(
            {
                type: 'taxonomy',
                taxonomy_id: id,
                operation_id: newOperationId(),
                expected_revision: data.revision,
            },
            copy.taxonomyPreferenceSaved,
        );
    };

    // --- Switching between workspaces ---------------------------------------------------

    const adoptWorkspace = useCallback(
        (next: OpenedWorkspace) => {
            gateway.current?.dispose();
            gateway.current = next.gateway;
            rememberEndpoint(next.gateway);
            setAccess(accessFor(next.gateway));
            setReady(true);
            setAuthRequired(false);
            setSkipped([]);
            setFocusId(null);
            confirmed.current = next.data;
            setErrorCode('');
        },
        [rememberEndpoint],
    );

    const switchWorkspace = async (open: () => Promise<OpenedWorkspace>, message?: string) => {
        if (isLockedOrSaving()) return false;
        return runExclusive(async () => {
            const next = await open();
            dropQueuedSaves();
            await accept(next.data);
            adoptWorkspace(next);
            if (message) show(message);
            return true;
        }, failed);
    };

    const resetToSignedOut = () => {
        gateway.current = null;
        identity.current = '';
        confirmed.current = empty;
        setData(empty);
        setMode('local');
        setAccess('signed-out');
        setAuthRequired(false);
        setReady(false);
        setErrorCode('');
        clearReviewProgress();
        dropQueuedSaves();
    };

    const connect = (serverUrl: string, email: string, password: string) =>
        switchWorkspace(
            () => signInWorkspace(serverUrl, email, password),
            copy.signedInToWorkspace,
        );

    const startDemo = () => switchWorkspace(() => openDemoWorkspace(url));

    const disconnect = async () => {
        if (isLockedOrSaving()) return false;
        return runExclusive(async () => {
            await gateway.current?.logout();
            gateway.current?.dispose();
            await rememberLocal(url);
            await Image.clearMemoryCache();
            resetToSignedOut();
            show(copy.signedOut);
            return true;
        }, failed);
    };

    // --- Export and account management --------------------------------------------------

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
                if (isUnauthorized(cause)) failure(cause);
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
        busy: busy || saving,
        error,
        errorCode,
        current,
        queue: orderedQueue,
        taxonomy,
        blocked,
        interactionBlocked,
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
        skip,
        requeue,
        restoreSkipped: () => setSkipped([]),
    };
}
