import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { FormField } from '@/components/forms/form-field';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './sign-in-screen.styles';
import type { SignInFormModel } from './use-sign-in-form';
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
            <PasswordField form={form} />
        </>
    );
}

/** The password box with an eye that reveals what has been typed. */
function PasswordField({ form }: { form: SignInFormModel }) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const [visible, setVisible] = useState(false);
    return (
        <View style={styles.passwordRow}>
            <FormField
                style={styles.passwordInput}
                accessibilityLabel={copy.password}
                value={form.password}
                onChangeText={form.setPassword}
                secureTextEntry={!visible}
                autoComplete="current-password"
                importantForAutofill="yes"
                autoCapitalize="none"
                autoCorrect={false}
                nativeID="charter-password"
                placeholder={copy.yourPassword}
                editable={!form.busy}
            />
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={visible ? copy.hidePassword : copy.showPassword}
                hitSlop={8}
                onPress={() => setVisible((on) => !on)}
                style={styles.passwordToggle}
            >
                <Icon name={visible ? 'eyeOff' : 'eye'} color={colors.muted} size={22} />
            </Pressable>
        </View>
    );
}
