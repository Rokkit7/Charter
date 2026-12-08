import { useEffect, useRef, useState } from 'react';
import { rememberedEmail } from '@/infrastructure/session/remembered-login';
export function useLoginEmail(origin: string) {
    const [email, setEmail] = useState('');
    const edited = useRef(false);
    useEffect(() => {
        let active = true;
        void rememberedEmail(origin).then((value) => {
            if (active && !edited.current) setEmail(value);
        });
        return () => {
            active = false;
        };
    }, [origin]);
    return {
        email,
        setEmail: (value: string) => {
            edited.current = true;
            setEmail(value);
        },
    };
}
