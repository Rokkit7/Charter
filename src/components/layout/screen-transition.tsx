import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/providers/theme-provider';

// Route transitions are animated by the stack navigator (see app-stack).
export function ScreenTransition({ children }: PropsWithChildren) {
    const { colors } = useTheme();
    return (
        <View style={{ flex: 1, minHeight: 0, backgroundColor: colors.background }}>
            {children}
        </View>
    );
}
