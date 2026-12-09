import { Pressable, Text, View } from 'react-native';
import type { ManagedAccount } from '@/domain/accounts';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { AccountAvatar, RoleBadge, StatusBadge } from './account-identity';
export function TeamAccountRow({
    person,
    ownId,
    disabled,
    onRevoke,
}: {
    person: ManagedAccount;
    ownId?: string;
    disabled: boolean;
    onRevoke: (person: ManagedAccount) => void;
}) {
    const styles = useThemedStyles(createStyles);
    const canRevoke = person.active && person.id !== ownId;
    return (
        <View style={[styles.member, !person.active && styles.memberRevoked]}>
            <AccountAvatar email={person.email} size={44} />
            <View style={styles.memberText}>
                <Text numberOfLines={1} style={styles.memberEmail}>
                    {person.email}
                    {person.id === ownId ? copy.currentAccountSuffix : ''}
                </Text>
                <View style={styles.badges}>
                    <RoleBadge role={person.role} />
                    <StatusBadge active={person.active} />
                </View>
            </View>
            {canRevoke && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${copy.revokeAccessFor}${person.email}`}
                    disabled={disabled}
                    onPress={() => onRevoke(person)}
                    style={({ pressed }) => [
                        styles.revoke,
                        disabled && styles.actionDisabled,
                        pressed && styles.actionPressed,
                    ]}
                >
                    <Text style={styles.revokeText}>{copy.revoke}</Text>
                </Pressable>
            )}
        </View>
    );
}
