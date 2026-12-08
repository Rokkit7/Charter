import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Toast, type ToastMessage } from '@/components/feedback/toast';

const Context = createContext<{ show: (message: string) => void } | null>(null);
export function ToastProvider({ children }: PropsWithChildren) {
    const [message, setMessage] = useState<ToastMessage | null>(null);
    const id = useRef(0);
    const show = useCallback((text: string) => {
        setMessage({ id: ++id.current, message: text });
    }, []);
    const dismiss = useCallback(() => setMessage(null), []);
    const value = useMemo(() => ({ show }), [show]);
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
