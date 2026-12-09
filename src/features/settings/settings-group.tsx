import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './settings-screen.styles';

/** One block of the settings page; blocks are told apart by spacing, not captions. */
export function SettingsGroup({ children }: PropsWithChildren) {
    const styles = useThemedStyles(createStyles);
    return <View style={styles.group}>{children}</View>;
}
