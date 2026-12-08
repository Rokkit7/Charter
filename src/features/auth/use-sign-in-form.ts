import { useState } from 'react';
import { router } from 'expo-router';
import { routes } from '@/config/app';
import { useLabeling } from '@/providers/labeling-provider';
import { useLoginEmail } from './use-login-email';
export function useSignInForm() {
    const workspace = useLabeling();
    const [url, setUrl] = useState(workspace.serverUrl);
    const { email, setEmail } = useLoginEmail(url);
    const [password, setPassword] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const valid = !!url && !!email && !!password;
    const submit = async () => {
        if (!valid || workspace.busy) return;
        setSubmitted(true);
        if (await workspace.connect(url, email.trim(), password)) setPassword('');
    };
    const openDemo = async () => {
        if (await workspace.startDemo()) router.replace(routes.labeling);
    };
    const back = () => (router.canGoBack() ? router.back() : router.replace(routes.labeling));
    return {
        url,
        setUrl,
        email,
        setEmail,
        password,
        setPassword,
        submit,
        openDemo,
        back,
        valid,
        busy: workspace.busy,
        error: workspace.error,
        canGoBack: workspace.access === 'demo',
        canRetrySavedSession: !submitted && workspace.errorCode === 'connection',
        retry: workspace.retry,
    };
}
export type SignInFormModel = ReturnType<typeof useSignInForm>;
