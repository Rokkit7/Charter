import type { PropsWithChildren } from 'react';
import { appConfig } from '@/config/app';
import { credentialFormStyle } from './credential-form.web.styles';
export function CredentialForm({
    children,
    onSubmit,
}: PropsWithChildren<{ onSubmit: () => void }>) {
    return (
        <form
            style={credentialFormStyle}
            id={appConfig.credentialFormId}
            autoComplete="on"
            onSubmit={(event) => {
                event.preventDefault();
                onSubmit();
            }}
        >
            {children}
        </form>
    );
}
export function submitCredentials(_submit: () => void) {
    (
        document.getElementById(appConfig.credentialFormId) as HTMLFormElement | null
    )?.requestSubmit();
}
