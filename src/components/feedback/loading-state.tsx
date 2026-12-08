import { ActivityIndicator, Text, View } from 'react-native';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './loading-state.styles';
export function LoadingState({ label, compact = false }: { label: string; compact?: boolean }) {
    const { colors } = useTheme();
    const styles = useThemedStyles(createStyles);
    return (
        <View
            testID="loading-state"
            accessibilityLiveRegion="polite"
            accessibilityState={{ busy: true }}
            style={compact ? styles.compact : styles.full}
        >
            <ActivityIndicator color={colors.primary} accessibilityLabel={label} />
            <Text style={styles.label}>{label}</Text>
        </View>
    );
}
