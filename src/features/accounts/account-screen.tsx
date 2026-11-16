import { routes } from '@/config/app';
import { FormField } from '@/components/form-field';
import { copy } from '@/content/en';
import { styles } from './account-screen.styles';
import { router } from 'expo-router';
import { useAccountForm } from './use-account-form';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, IconButton } from '@/components/controls';
import { ScreenTransition } from '@/components/screen-transition';
import { useLabeling } from '@/providers/labeling-provider';
import { useTheme } from '@/providers/theme-provider';
import { useToast } from '@/providers/toast-provider';

export default function AccountScreen() {
    const workspace = useLabeling();
    const { account } = workspace;
    const { colors } = useTheme();
    const { show } = useToast();
    const {
        error,
        accounts,
        setAccounts,
        loading,
        currentPassword,
        setCurrentPassword,
        password,
        setPassword,
        confirmation,
        setConfirmation,
        email,
        setEmail,
        initialPassword,
        setInitialPassword,
        role,
        setRole,
        revoking,
        setRevoking,
        run,
        disabled,
    } = useAccountForm();
    const title = [styles.sectionTitle, { color: colors.ink }];
    const note = [styles.note, { color: colors.muted }];
    return (
        <ScreenTransition>
            <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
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
                                <IconButton
                                    label={copy.backToSettings}
                                    icon="back"
                                    size={44}
                                    disabled={disabled}
                                    onPress={() =>
                                        router.canGoBack()
                                            ? router.back()
                                            : router.replace(routes.settings)
                                    }
                                />
                                <Text
                                    accessibilityRole="header"
                                    style={[styles.title, { color: colors.ink }]}
                                >
                                    {copy.account}
                                </Text>
                            </View>
                            <View style={styles.section}>
                                <Text style={[styles.identity, { color: colors.ink }]}>
                                    {account?.email}
                                </Text>
                                <Text style={note}>
                                    {account?.role === 'admin' ? 'Administrator' : 'Labeler'}
                                </Text>
                                <View style={styles.row}>
                                    <Button
                                        tone="secondary"
                                        disabled={disabled}
                                        onPress={() =>
                                            void run(async () => {
                                                if (!(await workspace.disconnect()))
                                                    throw new Error(
                                                        'Could not sign out. Check your connection and try again.',
                                                    );
                                            })
                                        }
                                    >
                                        {copy.signOut}
                                    </Button>
                                </View>
                                <Text style={note}>{copy.signOutHint}</Text>
                            </View>
                            <View style={styles.section}>
                                <Text accessibilityRole="header" style={title}>
                                    {copy.changePassword}
                                </Text>
                                <FormField
                                    accessibilityLabel={copy.currentPassword}
                                    placeholder={copy.currentPassword}
                                    secureTextEntry
                                    autoComplete="current-password"
                                    value={currentPassword}
                                    onChangeText={setCurrentPassword}
                                    editable={!disabled}
                                />
                                <FormField
                                    accessibilityLabel={copy.newPassword}
                                    placeholder={copy.newPassword}
                                    secureTextEntry
                                    autoComplete="new-password"
                                    value={password}
                                    onChangeText={setPassword}
                                    editable={!disabled}
                                />
                                <FormField
                                    accessibilityLabel={copy.confirmNewPassword}
                                    placeholder={copy.confirmNewPassword}
                                    secureTextEntry
                                    autoComplete="new-password"
                                    value={confirmation}
                                    onChangeText={setConfirmation}
                                    editable={!disabled}
                                />
                                <Text style={note}>{copy.passwordRequirements}</Text>
                                {!!confirmation && confirmation !== password && (
                                    <Text style={note}>{copy.passwordMismatch}</Text>
                                )}
                                <View style={styles.row}>
                                    <Button
                                        disabled={
                                            disabled ||
                                            !currentPassword ||
                                            password.length < 12 ||
                                            password.length > 256 ||
                                            password !== confirmation
                                        }
                                        onPress={() =>
                                            void run(async () => {
                                                await workspace.changePassword(
                                                    currentPassword,
                                                    password,
                                                );
                                                setCurrentPassword('');
                                                setPassword('');
                                                setConfirmation('');
                                                show(copy.passwordChangedOtherSessionsSignedOut);
                                            })
                                        }
                                    >
                                        {copy.updatePassword}
                                    </Button>
                                </View>
                            </View>
                            {account?.role === 'admin' && (
                                <>
                                    <View style={styles.section}>
                                        <Text accessibilityRole="header" style={title}>
                                            {copy.createTeamAccount}
                                        </Text>
                                        <FormField
                                            accessibilityLabel={copy.newAccountEmail}
                                            placeholder={copy.email}
                                            autoCapitalize="none"
                                            autoCorrect={false}
                                            keyboardType="email-address"
                                            value={email}
                                            onChangeText={setEmail}
                                            editable={!disabled}
                                        />
                                        <FormField
                                            accessibilityLabel={copy.initialPassword}
                                            placeholder={copy.initialPassword}
                                            secureTextEntry
                                            autoComplete="new-password"
                                            value={initialPassword}
                                            onChangeText={setInitialPassword}
                                            editable={!disabled}
                                        />
                                        <Text style={note}>{copy.initialPasswordHint}</Text>
                                        <View style={styles.row}>
                                            <Button
                                                tone={role === 'labeler' ? 'secondary' : 'quiet'}
                                                disabled={disabled}
                                                onPress={() => setRole('labeler')}
                                            >
                                                {copy.labeler}
                                            </Button>
                                            <Button
                                                tone={role === 'admin' ? 'secondary' : 'quiet'}
                                                disabled={disabled}
                                                onPress={() => setRole('admin')}
                                            >
                                                {copy.administrator}
                                            </Button>
                                        </View>
                                        <View style={styles.row}>
                                            <Button
                                                disabled={
                                                    disabled ||
                                                    !email.trim() ||
                                                    initialPassword.length < 12 ||
                                                    initialPassword.length > 256
                                                }
                                                onPress={() =>
                                                    void run(async () => {
                                                        await workspace.createAccount({
                                                            email: email.trim(),
                                                            password: initialPassword,
                                                            role,
                                                        });
                                                        setEmail('');
                                                        setInitialPassword('');
                                                        setRole('labeler');
                                                        show(copy.teamAccountCreated);
                                                        setAccounts(await workspace.listAccounts());
                                                    })
                                                }
                                            >
                                                {copy.createAccount}
                                            </Button>
                                        </View>
                                    </View>
                                    <View style={styles.section}>
                                        <View style={styles.heading}>
                                            <Text accessibilityRole="header" style={title}>
                                                {copy.teamAccounts}
                                            </Text>
                                            <Button
                                                tone="quiet"
                                                disabled={disabled || loading}
                                                onPress={() =>
                                                    void run(async () =>
                                                        setAccounts(await workspace.listAccounts()),
                                                    )
                                                }
                                            >
                                                {copy.refresh}
                                            </Button>
                                        </View>
                                        {loading && (
                                            <Text style={note}>{copy.loadingAccounts}</Text>
                                        )}
                                        {accounts.map((person) => (
                                            <View
                                                key={person.id}
                                                style={[
                                                    styles.person,
                                                    { borderColor: colors.line },
                                                ]}
                                            >
                                                <Text
                                                    style={{
                                                        color: colors.ink,
                                                        fontWeight: '600',
                                                    }}
                                                >
                                                    {person.email}
                                                    {person.id === account.id ? ' (you)' : ''}
                                                </Text>
                                                <Text style={note}>
                                                    {person.role === 'admin'
                                                        ? 'Administrator'
                                                        : 'Labeler'}{' '}
                                                    · {person.active ? 'Active' : 'Access revoked'}
                                                </Text>
                                                {person.active &&
                                                    person.id !== account.id &&
                                                    (revoking === person.id ? (
                                                        <>
                                                            <Text style={note}>
                                                                {copy.revokeConfirmation}
                                                            </Text>
                                                            <View style={styles.row}>
                                                                <Button
                                                                    tone="quiet"
                                                                    disabled={disabled}
                                                                    onPress={() =>
                                                                        setRevoking(null)
                                                                    }
                                                                >
                                                                    {copy.cancel}
                                                                </Button>
                                                                <Button
                                                                    disabled={disabled}
                                                                    onPress={() =>
                                                                        void run(async () => {
                                                                            await workspace.revokeAccount(
                                                                                person.id,
                                                                            );
                                                                            setRevoking(null);
                                                                            show(
                                                                                copy.accountAccessRevoked,
                                                                            );
                                                                            setAccounts(
                                                                                await workspace.listAccounts(),
                                                                            );
                                                                        })
                                                                    }
                                                                >
                                                                    {copy.confirmRevoke}
                                                                </Button>
                                                            </View>
                                                        </>
                                                    ) : (
                                                        <View style={styles.row}>
                                                            <Button
                                                                tone="quiet"
                                                                disabled={disabled}
                                                                onPress={() =>
                                                                    setRevoking(person.id)
                                                                }
                                                            >
                                                                {copy.revokeAccessFor}
                                                                {person.email}
                                                            </Button>
                                                        </View>
                                                    ))}
                                            </View>
                                        ))}
                                    </View>
                                </>
                            )}
                            {!!error && (
                                <Text
                                    accessibilityLiveRegion="polite"
                                    style={{ color: colors.red, lineHeight: 21 }}
                                >
                                    {error}
                                </Text>
                            )}
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </ScreenTransition>
    );
}
