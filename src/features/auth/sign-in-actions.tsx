import { View } from 'react-native';
import { Button } from '@/components/labeling/controls';
import { LoadingState } from '@/components/feedback/loading-state';
import { submitCredentials } from '@/components/forms/credential-form';
import { copy } from '@/content/en';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './sign-in-screen.styles';
import type { SignInFormModel } from './use-sign-in-form';
export function SignInFeedback({ form }: { form: SignInFormModel }) {
    const styles = useThemedStyles(createStyles);
    useErrorToast(form.error);
    return (
        <View style={styles.connectionSlot}>
            {form.busy && <LoadingState label={copy.connectingWorkspace} compact />}
        </View>
    );
}
export function SignInActions({ form }: { form: SignInFormModel }) {
    const styles = useThemedStyles(createStyles);
    return (
        <>
            <View style={styles.row}>
                <Button
                    disabled={!form.valid || form.busy}
                    onPress={() => submitCredentials(() => void form.submit())}
                >
                    {form.busy ? copy.signingIn : copy.signIn}
                </Button>
            </View>
            <View style={styles.row}>
                <Button tone="quiet" disabled={form.busy} onPress={() => void form.openDemo()}>
                    {copy.useLocalDemo}
                </Button>
            </View>
            {form.canRetrySavedSession && (
                <View style={styles.row}>
                    <Button tone="secondary" disabled={form.busy} onPress={() => void form.retry()}>
                        {copy.retrySavedSession}
                    </Button>
                </View>
            )}
        </>
    );
}
