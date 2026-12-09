import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { ManagedAccount } from '@/domain/accounts';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useToast } from '@/providers/toast-provider';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useAsyncAction } from '@/hooks/use-async-action';
export function useTeamAccounts() {
    const workspace = useLabeling();
    const { listAccounts } = workspace;
    const { show } = useToast();
    const action = useAsyncAction(workspace.busy);
    const { setError } = action;
    const [accounts, setAccounts] = useState<ManagedAccount[]>([]),
        [loading, setLoading] = useState(true),
        [selected, setSelected] = useState<ManagedAccount | null>(null);
    // While the revoke dialog is open it shows the error itself.
    useErrorToast(selected ? undefined : action.error);
    useFocusEffect(
        useCallback(() => {
            let active = true;
            setLoading(true);
            void listAccounts()
                .then((rows) => {
                    if (active) setAccounts(rows);
                })
                .catch((cause) => {
                    if (active)
                        setError(
                            cause instanceof Error ? cause.message : copy.couldNotLoadAccounts,
                        );
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
            return () => {
                active = false;
            };
        }, [listAccounts, setError]),
    );
    const refresh = () => void action.run(async () => setAccounts(await listAccounts()));
    const revoke = () =>
        void action.run(async () => {
            if (!selected) return;
            await workspace.revokeAccount(selected.id);
            setSelected(null);
            show(copy.accountAccessRevoked);
            setAccounts(await listAccounts());
        });
    const select = (person: ManagedAccount | null) => {
        setError('');
        setSelected(person);
    };
    return {
        ...action,
        accounts,
        loading,
        selected,
        select,
        refresh,
        revoke,
        ownId: workspace.account?.id,
        disabled: action.busy || workspace.busy,
    };
}
