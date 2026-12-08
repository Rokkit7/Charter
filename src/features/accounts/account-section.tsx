import type { PropsWithChildren } from 'react';
import { Text, View } from 'react-native';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
export function AccountSection({ title, children }: PropsWithChildren<{ title?: string }>) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.section}>
            {title && (
                <Text accessibilityRole="header" style={styles.sectionTitle}>
                    {title}
                </Text>
            )}
            {children}
        </View>
    );
}
export function AccountNote({ children, error = false }: PropsWithChildren<{ error?: boolean }>) {
    const styles = useThemedStyles(createStyles);
    return (
        <Text
            accessibilityLiveRegion={error ? 'polite' : undefined}
            style={error ? styles.error : styles.note}
        >
            {children}
        </Text>
    );
}
