import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { IconButton } from '@/components/labeling/controls';
import { Icon } from '@/components/icon';
import { copy } from '@/content/en';
import type { ServerStatus } from '@/infrastructure/servers/server-status';
import { useTheme } from '@/providers/theme-provider';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { AddServer } from './add-server';
import { hostOf, ServerSummary } from './server-summary';
import { createStyles } from './sign-in-screen.styles';
import type { SignInFormModel } from './use-sign-in-form';

function ServerRow({
    form,
    url,
    status,
    close,
}: {
    form: SignInFormModel;
    url: string;
    status: ServerStatus;
    close: () => void;
}) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const selected = url === form.url;
    const host = hostOf(url);
    return (
        <View style={[styles.serverRow, selected && styles.serverRowSelected]}>
            <Pressable
                accessibilityRole="radio"
                accessibilityLabel={host}
                aria-checked={selected}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                    form.selectServer(url);
                    close();
                }}
                style={styles.serverMain}
            >
                <ServerSummary url={url} status={status} />
                {selected && <Icon name="check" color={colors.primary} size={20} />}
            </Pressable>
            <IconButton
                label={copy.removeServer(host)}
                icon="close"
                size={40}
                onPress={() => void form.removeServer(url)}
            />
        </View>
    );
}

function AddServerRow({ form, close }: { form: SignInFormModel; close: () => void }) {
    const styles = useThemedStyles(createStyles);
    const { colors } = useTheme();
    const [adding, setAdding] = useState(false);
    if (adding)
        return (
            <View style={styles.addInSheet}>
                <AddServer form={form} onDone={close} />
            </View>
        );
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.addServer}
            onPress={() => setAdding(true)}
            style={styles.addOption}
        >
            <Icon name="plus" color={colors.primary} size={18} />
            <Text style={styles.addOptionText}>{copy.addServer}</Text>
        </Pressable>
    );
}

/** The saved servers as a bottom sheet: pick one, forget one or add another. */
export function ServerSheet({ form, close }: { form: SignInFormModel; close: () => void }) {
    const styles = useThemedStyles(createStyles);
    return (
        <Modal transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
            <View style={styles.sheetOverlay}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={copy.closeServers}
                    onPress={close}
                    style={styles.sheetBackdrop}
                />
                <View accessibilityViewIsModal style={styles.sheet}>
                    <View aria-hidden style={styles.sheetHandle} />
                    <Text accessibilityRole="header" style={styles.sheetTitle}>
                        {copy.chooseServer}
                    </Text>
                    <View accessibilityRole="radiogroup" style={styles.serverRows}>
                        {form.servers.map((server) => (
                            <ServerRow
                                key={server.url}
                                form={form}
                                url={server.url}
                                status={server.status}
                                close={close}
                            />
                        ))}
                    </View>
                    <AddServerRow form={form} close={close} />
                </View>
            </View>
        </Modal>
    );
}
