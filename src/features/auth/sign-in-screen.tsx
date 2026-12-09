import { View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { CredentialForm } from '@/components/forms/credential-form';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './sign-in-screen.styles';
import { useSignInForm } from './use-sign-in-form';
import { CredentialFields } from './sign-in-fields';
import { ServerPicker } from './server-picker';
import { BrandMark } from '@/components/brand/brand-mark';
import { SignInActions, SignInFeedback } from './sign-in-actions';
export default function SignInScreen() {
    const form = useSignInForm();
    const styles = useThemedStyles(createStyles);
    // @ts-ignore
    return (
        <PageShell
            title={copy.signIn}
            mark={<BrandMark />}
            backLabel={copy.back}
            onBack={form.canGoBack ? form.back : undefined}
        >
            <CredentialForm onSubmit={() => void form.submit()}>
                <View style={styles.form}>
                    <ServerPicker form={form} />
                    <CredentialFields form={form} />
                    <SignInFeedback form={form} />
                    <SignInActions form={form} />
                </View>
            </CredentialForm>
        </PageShell>
    );
}
