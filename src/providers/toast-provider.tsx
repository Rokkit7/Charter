import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Toast, type ToastMessage, type ToastOptions } from '@/components/feedback/toast';

type ToastApi = {
    /** Shows a notification and returns its id so the caller can withdraw it later. */
    show: (message: string, options?: ToastOptions) => number;
    /** Removes the notification with this id, unless something newer has replaced it. */
    hide: (id: number) => void;
};

const Context = createContext<ToastApi | null>(null);
export function ToastProvider({ children }: PropsWithChildren) {
    const [message, setMessage] = useState<ToastMessage | null>(null);
    const id = useRef(0);
    const show = useCallback((text: string, options: ToastOptions = {}) => {
        const next = ++id.current;
        setMessage({ id: next, message: text, ...options });
        return next;
    }, []);
    const hide = useCallback(
        (target: number) => setMessage((shown) => (shown?.id === target ? null : shown)),
        [],
    );
    const dismiss = useCallback(() => setMessage(null), []);
    const value = useMemo(() => ({ show, hide }), [show, hide]);
    return (
        <Context.Provider value={value}>
            {children}
            {message && <Toast key={message.id} message={message} onDismiss={dismiss} />}
        </Context.Provider>
    );
}

export function useToast() {
    const value = useContext(Context);
    if (!value) throw new Error('ToastProvider is missing.');
    return value;
}
