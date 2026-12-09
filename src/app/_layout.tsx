import { LoadingState } from '@/components/feedback/loading-state';
import { AppStack as Stack } from '@/components/layout/app-stack';
import { copy } from '@/content/en';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LabelingProvider, useLabeling } from '@/providers/labeling-provider';
import { ThemeProvider, useTheme } from '@/providers/theme-provider';
import { ToastProvider } from '@/providers/toast-provider';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

function Navigation() {
    const { colors, dark, ready } = useTheme();
    const { access, account } = useLabeling();
    const reduced = useReducedMotion();
    const base = dark ? DarkTheme : DefaultTheme;
    const theme = {
        ...base,
        colors: {
            ...base.colors,
            background: colors.background,
            card: colors.background,
            text: colors.ink,
            border: colors.line,
            primary: colors.primary,
        },
    };
    const allowed = access === 'authenticated' || access === 'demo';
    return (
        <NavigationThemeProvider value={theme}>
            <View style={{ flex: 1, backgroundColor: colors.background }}>
                <StatusBar style={dark ? 'light' : 'dark'} />
                {!ready || access === 'checking' ? (
                    <View
                        testID="session-check"
                        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}
                    >
                        <LoadingState label={copy.checkingSession} />
                    </View>
                ) : (
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            animation: reduced ? 'none' : 'slide_from_right',
                            animationDuration: 300,
                            contentStyle: { backgroundColor: colors.background },
                        }}
                    >
                        <Stack.Protected guard={allowed}>
                            <Stack.Screen name="index" />
                            <Stack.Screen name="settings" />
                            <Stack.Screen name="labels" />
                            <Stack.Screen name="appearance" />
                        </Stack.Protected>
                        <Stack.Protected guard={access === 'authenticated'}>
                            <Stack.Screen name="account" />
                            <Stack.Screen name="account-password" />
                        </Stack.Protected>
                        <Stack.Protected
                            guard={access === 'authenticated' && account?.role === 'admin'}
                        >
                            <Stack.Screen name="account-team" />
                            <Stack.Screen name="account-create" />
                        </Stack.Protected>
                        <Stack.Protected guard={access !== 'authenticated'}>
                            <Stack.Screen name="sign-in" />
                        </Stack.Protected>
                    </Stack>
                )}
            </View>
        </NavigationThemeProvider>
    );
}

export default function RootLayout() {
    return (
        <SafeAreaProvider>
            <ThemeProvider>
                <ToastProvider>
                    <LabelingProvider>
                        <Navigation />
                    </LabelingProvider>
                </ToastProvider>
            </ThemeProvider>
        </SafeAreaProvider>
    );
}
