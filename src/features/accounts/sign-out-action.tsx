import { useState } from 'react';
import { ConfirmationDialog } from '@/components/feedback/confirmation-dialog';
import { copy } from '@/content/en';
import { ActionRow } from '@/components/lists/action-list';
import { useAsyncAction } from '@/hooks/use-async-action';
import { useLabeling } from '@/providers/labeling-provider';
export function SignOutAction() {
    const workspace = useLabeling();
    const [confirming, setConfirming] = useState(false);
    const { busy, error, setError, run } = useAsyncAction(workspace.busy);
    const open = () => {
        setError('');
        setConfirming(true);
    };
    const confirm = () =>
        void run(async () => {
            if (!(await workspace.disconnect())) throw new Error(copy.signOutFailed);
            setConfirming(false);
        });
    return (
        <>
            <ActionRow
                icon="signOut"
                title={copy.signOut}
                description={copy.signOutHint}
                destructive
                disabled={workspace.busy || busy}
                onPress={open}
            />
            {confirming && (
                <ConfirmationDialog
                    title={copy.signOutTitle}
                    message={copy.signOutConfirmation}
                    confirmLabel={copy.confirmSignOut}
                    busy={busy}
                    error={error}
                    onCancel={() => setConfirming(false)}
                    onConfirm={confirm}
                />
            )}
        </>
    );
}
