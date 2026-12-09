import { useState } from 'react';
import { ConfirmationDialog } from '@/components/feedback/confirmation-dialog';
import { Button } from '@/components/labeling/controls';
import { copy } from '@/content/en';

/** The footer while rows are picked: one revert button that asks before sending them back. */
export function RevertSelectionFooter({
    count,
    onConfirm,
}: {
    count: number;
    onConfirm: () => void;
}) {
    const [asking, setAsking] = useState(false);
    return (
        <>
            <Button tone="red" disabled={count === 0} onPress={() => setAsking(true)}>
                {copy.revertSelected(count)}
            </Button>
            {asking && (
                <ConfirmationDialog
                    title={copy.revertSelectedTitle(count)}
                    message={copy.revertSelectedMessage}
                    confirmLabel={copy.confirmRevertSelected}
                    onCancel={() => setAsking(false)}
                    onConfirm={() => {
                        setAsking(false);
                        onConfirm();
                    }}
                />
            )}
        </>
    );
}
