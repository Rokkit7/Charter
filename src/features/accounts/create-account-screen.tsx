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
import { useCreateAccount } from './use-create-account';
function CreateAccountForm() {
    const form = useCreateAccount();
    const styles = useThemedStyles(createStyles);
    return (
        <AccountSection>
            <FormField
                accessibilityLabel={copy.newAccountEmail}
                placeholder={copy.email}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                value={form.email}
                onChangeText={form.setEmail}
                editable={!form.disabled}
            />
            <FormField
                accessibilityLabel={copy.initialPassword}
                placeholder={copy.initialPassword}
                secureTextEntry
                autoComplete="new-password"
                value={form.password}
                onChangeText={form.setPassword}
                editable={!form.disabled}
            />
            <AccountNote>{copy.initialPasswordHint}</AccountNote>
            <View style={styles.row}>
                {(['labeler', 'admin'] as const).map((role) => (
                    <Button
                        key={role}
                        tone={form.role === role ? 'secondary' : 'quiet'}
                        disabled={form.disabled}
                        onPress={() => form.setRole(role)}
                    >
                        {role === 'admin' ? copy.administrator : copy.labeler}
                    </Button>
                ))}
            </View>
            <View style={styles.row}>
                <Button disabled={form.disabled || !form.valid} onPress={form.submit}>
                    {copy.createAccount}
                </Button>
            </View>
            {form.busy && <LoadingState label={copy.creatingAccount} compact />}
            {!!form.error && <AccountNote error>{form.error}</AccountNote>}
        </AccountSection>
    );
}
export default function CreateAccountScreen() {
    return (
        <PageShell
            title={copy.createTeamAccount}
            backLabel={copy.backToTeam}
            onBack={() => router.dismissTo(routes.team)}
        >
            <CreateAccountForm />
        </PageShell>
    );
}
