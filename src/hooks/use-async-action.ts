import { useRef, useState } from 'react';

/** Serializes form submissions and keeps request errors local to the owning form. */
export function useAsyncAction(blocked = false) {
    const lock = useRef(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const run = async (action: () => Promise<unknown>) => {
        if (blocked || lock.current) return false;
        lock.current = true;
        setBusy(true);
        setError('');
        try {
            await action();
            return true;
        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : 'Could not complete this request. Try again.',
            );
            return false;
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };
    return { busy, error, setError, run };
}
