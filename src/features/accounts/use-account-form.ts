import { useAsyncAction } from '@/hooks/use-async-action';
import { useEffect, useState } from 'react';
import type { ManagedAccount } from '@/domain/accounts';
import { useLabeling } from '@/providers/labeling-provider';
export function useAccountForm() {
    const workspace = useLabeling();
    const { account, listAccounts } = workspace;
    const { busy, error, setError, run } = useAsyncAction(workspace.busy);
    const [accounts, setAccounts] = useState<ManagedAccount[]>([]);
    const [loading, setLoading] = useState(account?.role === 'admin');
    const [currentPassword, setCurrentPassword] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [email, setEmail] = useState('');
    const [initialPassword, setInitialPassword] = useState('');
    const [role, setRole] = useState<'labeler' | 'admin'>('labeler');
    const [revoking, setRevoking] = useState<string | null>(null);
    useEffect(() => {
        if (account?.role !== 'admin') return;
        let active = true;
        listAccounts()
            .then((rows) => {
                if (active) setAccounts(rows);
            })
            .catch((cause) => {
                if (active)
                    setError(cause instanceof Error ? cause.message : 'Could not load accounts.');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [account?.role, listAccounts, setError]);
    const disabled = busy || workspace.busy;
    return {
        busy,
        error,
        accounts,
        setAccounts,
        loading,
        currentPassword,
        setCurrentPassword,
        password,
        setPassword,
        confirmation,
        setConfirmation,
        email,
        setEmail,
        initialPassword,
        setInitialPassword,
        role,
        setRole,
        revoking,
        setRevoking,
        run,
        disabled,
    };
}
