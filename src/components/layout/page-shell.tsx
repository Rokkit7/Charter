import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { ScreenTransition } from './screen-transition';
import { IconButton } from '../labeling/controls';
import { createStyles } from './page-shell.styles';
type PageShellProps = PropsWithChildren<{
    title: string;
    backLabel?: string;
    onBack?: () => void;
    busy?: boolean;
}>;
export function PageShell({ title, backLabel, onBack, busy, children }: PageShellProps) {
    const styles = useThemedStyles(createStyles);
    return (
        <ScreenTransition>
            <SafeAreaView style={styles.page}>
                <KeyboardAvoidingView
                    style={styles.page}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={styles.scroll}
                        keyboardShouldPersistTaps="handled"
                    >
                        <View style={styles.frame}>
                            <View style={styles.heading}>
                                {onBack && backLabel && (
                                    <IconButton
                                        label={backLabel}
                                        icon="back"
                                        size={44}
                                        disabled={busy}
                                        onPress={onBack}
                                    />
                                )}
                                <Text accessibilityRole="header" style={styles.title}>
                                    {title}
                                </Text>
                            </View>
                            {children}
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </ScreenTransition>
    );
}
