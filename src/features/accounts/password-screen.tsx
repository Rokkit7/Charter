import { router } from 'expo-router';
import { View } from 'react-native';
import { PageShell } from '@/components/layout/page-shell';
import { FormField } from '@/components/forms/form-field';
import { Button } from '@/components/labeling/controls';
import { LoadingState } from '@/components/feedback/loading-state';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { AccountSection, AccountNote } from './account-section';
import { usePasswordChange } from './use-password-change';
function PasswordChangeForm() {
    const form = usePasswordChange();
    const styles = useThemedStyles(createStyles);
    return (
        <AccountSection>
            <AccountNote>{copy.securitySectionHint}</AccountNote>
            {form.fields.map((field) => (
                <FormField
                    key={field.label}
                    {...field}
                    accessibilityLabel={field.label}
                    placeholder={field.label}
                    secureTextEntry
                    editable={!form.disabled}
                />
            ))}
            <AccountNote>{copy.passwordRequirements}</AccountNote>
            {form.mismatch && <AccountNote error>{copy.passwordMismatch}</AccountNote>}
            <View style={styles.row}>
                <Button disabled={form.disabled || !form.valid} onPress={form.submit}>
                    {copy.updatePassword}
                </Button>
            </View>
            {form.busy && <LoadingState label={copy.savingAccount} compact />}
            {!!form.error && <AccountNote error>{form.error}</AccountNote>}
        </AccountSection>
    );
}
export default function PasswordScreen() {
    return (
        <PageShell
            title={copy.changePassword}
            backLabel={copy.backToAccount}
            onBack={() => router.dismissTo(routes.account)}
        >
            <PasswordChangeForm />
        </PageShell>
    );
}
