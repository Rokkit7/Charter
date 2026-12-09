import { useEffect, useEffectEvent } from 'react';
import type { ToastAction } from '@/components/feedback/toast';
import { useToast } from '@/providers/toast-provider';

/**
 * Raises an error notification while `message` is set and withdraws it when the message
 * clears or the owner unmounts, so errors never push page content around.
 * With an `action` the notification stays until the problem is gone or dismissed.
 */
export function useErrorToast(message?: string | null, action?: ToastAction) {
    const { show, hide } = useToast();
    const present = useEffectEvent((text: string) =>
        show(text, { tone: 'error', action, persistent: !!action }),
    );
    useEffect(() => {
        if (!message) return;
        const id = present(message);
        return () => hide(id);
    }, [message, hide]);
}
