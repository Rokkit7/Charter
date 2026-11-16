import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useTheme } from '@/providers/theme-provider';

// Native route transitions are handled by Expo Router's native stack.
export function ScreenTransition({ children }: PropsWithChildren) {
    const { colors } = useTheme();
    return (
        <View style={{ flex: 1, minHeight: 0, backgroundColor: colors.background }}>
            {children}
        </View>
    );
}
