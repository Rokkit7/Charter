import { Text } from 'react-native';
import { FormField } from '@/components/forms/form-field';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './sign-in-screen.styles';
import type { SignInFormModel } from './use-sign-in-form';
export function ServerField({ form }: { form: SignInFormModel }) {
    const styles = useThemedStyles(createStyles);
    return (
        <>
            <Text style={styles.label}>{copy.server}</Text>
            <FormField
                accessibilityLabel={copy.serverURL}
                value={form.url}
                onChangeText={form.setUrl}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                placeholder={copy.serverPlaceholder}
                editable={!form.busy}
            />
        </>
    );
}
export function CredentialFields({ form }: { form: SignInFormModel }) {
    const styles = useThemedStyles(createStyles);
    return (
        <>
            <Text style={styles.label}>{copy.email}</Text>
            <FormField
                accessibilityLabel={copy.email}
                value={form.email}
                onChangeText={form.setEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="username"
                importantForAutofill="yes"
                nativeID="charter-username"
                placeholder={copy.emailPlaceholder}
                editable={!form.busy}
            />
            <Text style={styles.label}>{copy.password}</Text>
            <FormField
                accessibilityLabel={copy.password}
                value={form.password}
                onChangeText={form.setPassword}
                secureTextEntry
                autoComplete="current-password"
                importantForAutofill="yes"
                autoCapitalize="none"
                autoCorrect={false}
                nativeID="charter-password"
                placeholder={copy.yourPassword}
                editable={!form.busy}
            />
        </>
    );
}
