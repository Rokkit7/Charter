import { routes } from '@/config/app';
import { FormField } from '@/components/form-field';
import { copy } from '@/content/en';
import { styles } from './sign-in-screen.styles';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/controls';
import { ScreenTransition } from '@/components/screen-transition';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme } from '@/providers/theme-provider';

export default function SignInScreen() {
    const workspace = useLabeling();
    const { colors } = useTheme();
    const [url, setUrl] = useState(workspace.serverUrl);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const submit = async () => {
        setSubmitted(true);
        if (await workspace.connect(url, email.trim(), password)) {
            setPassword('');
        }
    };
    return (
        <ScreenTransition>
            <SafeAreaView style={[styles.page, { backgroundColor: colors.background }]}>
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={styles.scroll}
                        keyboardShouldPersistTaps="handled"
                    >
                        <View style={styles.frame}>
                            <View style={styles.heading}>
                                {workspace.access === 'demo' && (
                                    <IconButton
                                        label={copy.back}
                                        icon="back"
                                        size={44}
                                        onPress={() =>
                                            router.canGoBack()
                                                ? router.back()
                                                : router.replace(routes.labeling)
                                        }
                                    />
                                )}
                                <Text style={[styles.title, { color: colors.ink }]}>
                                    {copy.signIn}
                                </Text>
                            </View>
                            <Text style={[styles.body, { color: colors.muted }]}>
                                {copy.signInHint}
                            </Text>
                            <Text style={[styles.label, { color: colors.ink }]}>{copy.server}</Text>
                            <FormField
                                accessibilityLabel={copy.serverURL}
                                value={url}
                                onChangeText={setUrl}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="url"
                                placeholder={copy.serverPlaceholder}
                                editable={!workspace.busy}
                            />
                            <Text style={[styles.label, { color: colors.ink }]}>{copy.email}</Text>
                            <FormField
                                accessibilityLabel={copy.email}
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="email-address"
                                autoComplete="email"
                                placeholder={copy.emailPlaceholder}
                                editable={!workspace.busy}
                            />
                            <Text style={[styles.label, { color: colors.ink }]}>
                                {copy.password}
                            </Text>
                            <FormField
                                accessibilityLabel={copy.password}
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry
                                autoComplete="current-password"
                                placeholder={copy.yourPassword}
                                editable={!workspace.busy}
                                onSubmitEditing={() => {
                                    if (url && email && password && !workspace.busy) void submit();
                                }}
                            />
                            {workspace.error && (
                                <Text
                                    accessibilityLiveRegion="polite"
                                    style={[styles.body, { color: colors.red }]}
                                >
                                    {workspace.error}
                                </Text>
                            )}
                            <View style={styles.row}>
                                <Button
                                    disabled={!url || !email || !password || workspace.busy}
                                    onPress={() => void submit()}
                                >
                                    {workspace.busy ? 'Signing in…' : 'Sign in'}
                                </Button>
                            </View>
                            <View style={styles.row}>
                                <Button
                                    tone="quiet"
                                    disabled={workspace.busy}
                                    onPress={async () => {
                                        if (await workspace.startDemo())
                                            router.replace(routes.labeling);
                                    }}
                                >
                                    {copy.useLocalDemo}
                                </Button>
                            </View>
                            {!submitted && workspace.errorCode === 'connection' && (
                                <View style={styles.row}>
                                    <Button
                                        tone="secondary"
                                        disabled={workspace.busy}
                                        onPress={() => void workspace.retry()}
                                    >
                                        {copy.retrySavedSession}
                                    </Button>
                                </View>
                            )}
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </ScreenTransition>
    );
}
