import { useState } from 'react';
import { router } from 'expo-router';
import { routes } from '@/config/app';
import { useLabeling } from '@/providers/labeling-provider';
import { useLoginEmail } from './use-login-email';
import { useKnownServers } from './use-known-servers';
export function useSignInForm() {
    const workspace = useLabeling();
    const known = useKnownServers();
    const [chosen, setUrl] = useState<string | null>(null);
    // Until one is chosen, offer the server last used, else the newest saved one.
    const url =
        chosen && known.servers.includes(chosen)
            ? chosen
            : known.servers.includes(workspace.serverUrl)
              ? workspace.serverUrl
              : (known.servers[0] ?? '');
    const { email, setEmail } = useLoginEmail(url);
    const [password, setPassword] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const valid = !!url && !!email && !!password;
    const submit = async () => {
        if (!valid || workspace.busy) return;
        setSubmitted(true);
        if (await workspace.connect(url, email.trim(), password)) setPassword('');
    };
    const addServer = async (text: string) => {
        const result = await known.add(text);
        if ('url' in result) setUrl(result.url);
        return 'error' in result ? result.error : null;
    };
    const removeServer = async (target: string) => {
        await known.remove(target);
        if (target === url) setUrl(null);
    };
    const openDemo = async () => {
        if (await workspace.startDemo()) router.replace(routes.labeling);
    };
    const back = () => (router.canGoBack() ? router.back() : router.replace(routes.labeling));
    return {
        url,
        servers: known.servers.map((address) => ({
            url: address,
            status: known.statusOf(address),
        })),
        selectServer: setUrl,
        addServer,
        removeServer,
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
