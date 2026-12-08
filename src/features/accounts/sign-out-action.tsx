import { useState } from 'react';
import { Button } from '@/components/labeling/controls';
import { ConfirmationDialog } from '@/components/feedback/confirmation-dialog';
import { copy } from '@/content/en';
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
            <Button tone="red" disabled={workspace.busy || busy} onPress={open}>
                {copy.signOut}
            </Button>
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
