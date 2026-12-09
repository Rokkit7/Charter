import { useState } from 'react';
import { accountPolicy } from '@/config/account-policy';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useToast } from '@/providers/toast-provider';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useAsyncAction } from '@/hooks/use-async-action';
export function usePasswordChange() {
    const workspace = useLabeling();
    const { show } = useToast();
    const action = useAsyncAction(workspace.busy);
    useErrorToast(action.error);
    const [current, setCurrent] = useState(''),
        [password, setPassword] = useState(''),
        [confirmation, setConfirmation] = useState('');
    const mismatch = !!confirmation && password !== confirmation;
    const valid =
        !!current &&
        password.length >= accountPolicy.passwordMinLength &&
        password.length <= accountPolicy.passwordMaxLength &&
        password === confirmation;
    const submit = () =>
        void action.run(async () => {
            await workspace.changePassword(current, password);
            setCurrent('');
            setPassword('');
            setConfirmation('');
            show(copy.passwordChangedOtherSessionsSignedOut);
        });
    const fields = [
        {
            label: copy.currentPassword,
            value: current,
            onChangeText: setCurrent,
            autoComplete: 'current-password' as const,
        },
        {
            label: copy.newPassword,
            value: password,
            onChangeText: setPassword,
            autoComplete: 'new-password' as const,
        },
        {
            label: copy.confirmNewPassword,
            value: confirmation,
            onChangeText: setConfirmation,
            autoComplete: 'new-password' as const,
        },
    ];
    return { ...action, fields, mismatch, disabled: action.busy || workspace.busy, valid, submit };
}
