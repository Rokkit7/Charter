import type { PropsWithChildren, ReactNode } from 'react';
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
    /** Sits between the back button and the title, like the logo on the main page. */
    mark?: ReactNode;
}>;
type PageHeadingProps = Pick<PageShellProps, 'title' | 'backLabel' | 'onBack' | 'busy' | 'mark'>;

export function PageHeading({ title, backLabel, onBack, busy, mark }: PageHeadingProps) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.heading}>
            {onBack && backLabel && (
                <IconButton
                    label={backLabel}
                    icon="back"
                    tone="bare"
                    size={44}
                    disabled={busy}
                    onPress={onBack}
                />
            )}
            {mark}
            <Text accessibilityRole="header" style={styles.title}>
                {title}
            </Text>
        </View>
    );
}

export function PageShell({ title, backLabel, onBack, busy, mark, children }: PageShellProps) {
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
                            <PageHeading
                                title={title}
                                backLabel={backLabel}
                                onBack={onBack}
                                busy={busy}
                                mark={mark}
                            />
                            {children}
                        </View>
                    </ScrollView>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </ScreenTransition>
    );
}
