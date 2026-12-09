import { useState } from 'react';
import { router } from 'expo-router';
import { accountPolicy } from '@/config/account-policy';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useToast } from '@/providers/toast-provider';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useAsyncAction } from '@/hooks/use-async-action';
export function useCreateAccount() {
    const workspace = useLabeling();
    const { show } = useToast();
    const action = useAsyncAction(workspace.busy);
    useErrorToast(action.error);
    const [email, setEmail] = useState(''),
        [password, setPassword] = useState(''),
        [role, setRole] = useState<'admin' | 'labeler'>('labeler');
    const valid =
        !!email.trim() &&
        password.length >= accountPolicy.passwordMinLength &&
        password.length <= accountPolicy.passwordMaxLength;
    const submit = () =>
        void action.run(async () => {
            await workspace.createAccount({ email: email.trim(), password, role });
            setPassword('');
            show(copy.teamAccountCreated);
            router.dismissTo(routes.team);
        });
    return {
        ...action,
        email,
        setEmail,
        password,
        setPassword,
        role,
        setRole,
        valid,
        submit,
        disabled: action.busy || workspace.busy,
    };
}
