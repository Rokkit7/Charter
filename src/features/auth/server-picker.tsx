import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { copy } from '@/content/en';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { AddServer } from './add-server';
import { ServerSheet } from './server-sheet';
import { hostOf, ServerSummary } from './server-summary';
import { createStyles } from './sign-in-screen.styles';
import type { SignInFormModel } from './use-sign-in-form';

/** One server shown like a field; tapping it opens the saved ones to switch or add another. */
export function ServerPicker({ form }: { form: SignInFormModel }) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const [open, setOpen] = useState(false);
    const current = form.servers.find((server) => server.url === form.url);
    if (!current)
        return (
            <View style={styles.picker}>
                <Text style={styles.label}>{copy.server}</Text>
                <AddServer form={form} />
            </View>
        );
    return (
        <View style={styles.picker}>
            <Text style={styles.label}>{copy.server}</Text>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${copy.server}: ${hostOf(current.url)}`}
                aria-expanded={open}
                accessibilityState={{ expanded: open, disabled: form.busy }}
                disabled={form.busy}
                onPress={() => setOpen(true)}
                style={styles.dropdown}
            >
                <ServerSummary url={current.url} status={current.status} />
                <Icon name="chevronDown" color={colors.muted} size={18} />
            </Pressable>
            {open && <ServerSheet form={form} close={() => setOpen(false)} />}
            {current.status.state === 'down' && (
                <Text accessibilityLiveRegion="polite" style={styles.hint}>
                    {copy.serverUnreachableHint}
                </Text>
            )}
        </View>
    );
}
