import { useCallback, useRef, useState } from 'react';
import type { WorkspaceData, WorkspaceGateway } from '@/application/workspace-gateway';
import { isUnauthorized, WorkspaceError } from '@/application/workspace-gateway';
import { appConfig } from '@/config/app';
import { copy } from '@/content/en';
import { useForegroundPolling } from '@/hooks/use-foreground-polling';
import { HttpWorkspace } from '@/infrastructure/workspace/http-workspace';

type DiscoveryOptions = {
    /** Poll only while a signed-in account still waits for its dataset. */
    enabled: boolean;
    currentGateway: () => WorkspaceGateway | null;
    /** Identifies whose data is on screen, as `<account>:<dataset>`. */
    currentIdentity: () => string;
    /** True when no workspace operation or save is in progress. */
    isIdle: () => boolean;
    accept: (snapshot: WorkspaceData) => Promise<void>;
    failure: (cause: unknown) => void;
};

const accountIdOf = (identity: string) => identity.split(':')[0];

/** Checks the server for a newly imported dataset until one is assigned to the account. */
export function useDatasetDiscovery({
    enabled,
    currentGateway,
    currentIdentity,
    isIdle,
    accept,
    failure,
}: DiscoveryOptions) {
    const [checkingDataset, setCheckingDataset] = useState(false);
    const [datasetCheckError, setDatasetCheckError] = useState(false);
    const inFlight = useRef(false);

    const checkForDataset = useCallback(
        async (active: HttpWorkspace) => {
            const expectedAccount = accountIdOf(currentIdentity());
            const snapshot = await active.load();
            if (active !== currentGateway()) return true;
            if (snapshot.account?.id !== expectedAccount) {
                failure(new WorkspaceError('unauthorized', copy.sessionAccountChanged));
                return false;
            }
            if (isIdle() && snapshot.dataset) await accept(snapshot);
            setDatasetCheckError(false);
            return true;
        },
        [accept, failure, currentGateway, currentIdentity, isIdle],
    );

    const refreshDataset = useCallback(async () => {
        const active = currentGateway();
        if (!(active instanceof HttpWorkspace) || !isIdle() || inFlight.current) return true;
        inFlight.current = true;
        setCheckingDataset(true);
        try {
            return await checkForDataset(active);
        } catch (cause) {
            if (active === currentGateway()) {
                if (isUnauthorized(cause)) failure(cause);
                else setDatasetCheckError(true);
            }
            return false;
        } finally {
            inFlight.current = false;
            setCheckingDataset(false);
        }
    }, [checkForDataset, failure, currentGateway, isIdle]);

    useForegroundPolling(
        enabled,
        refreshDataset,
        appConfig.datasetPollIntervalMs,
        appConfig.datasetPollMaxIntervalMs,
    );

    return { checkingDataset, datasetCheckError, refreshDataset };
}
