import type { PropsWithChildren } from 'react';
export function CredentialForm({ children }: PropsWithChildren<{ onSubmit: () => void }>) {
    return <>{children}</>;
}
export function submitCredentials(submit: () => void) {
    submit();
}
