import { Text, View } from 'react-native';
import { copy } from '@/content/en';
import type { ServerStatus } from '@/infrastructure/servers/server-status';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './sign-in-screen.styles';

export const hostOf = (url: string) => new URL(url).host;

function statusText(status: ServerStatus) {
    if (status.state === 'up') return copy.serverOnline(status.latencyMs);
    return status.state === 'down' ? copy.serverUnreachable : copy.serverChecking;
}

function StatusDot({ status }: { status: ServerStatus }) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const color =
        status.state === 'up' ? colors.green : status.state === 'down' ? colors.red : colors.muted;
    return <View aria-hidden style={[styles.statusDot, { backgroundColor: color }]} />;
}

/** A server's reachability dot, host and live status line. */
export function ServerSummary({ url, status }: { url: string; status: ServerStatus }) {
    const styles = useThemedStyles(createStyles);
    return (
        <>
            <StatusDot status={status} />
            <View style={styles.serverText}>
                <Text numberOfLines={1} style={styles.serverHost}>
                    {hostOf(url)}
                </Text>
                <Text style={styles.serverStatus}>{statusText(status)}</Text>
            </View>
        </>
    );
}
