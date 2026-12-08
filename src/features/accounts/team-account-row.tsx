import { Text, View } from 'react-native';
import type { ManagedAccount } from '@/domain/accounts';
import { Button } from '@/components/labeling/controls';
import { copy } from '@/content/en';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';
import { AccountNote } from './account-section';
export function TeamAccountRow({
    person,
    ownId,
    disabled,
    divider,
    onRevoke,
}: {
    person: ManagedAccount;
    ownId?: string;
    disabled: boolean;
    divider: boolean;
    onRevoke: (person: ManagedAccount) => void;
}) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={[styles.person, divider && styles.personDivider]}>
            <Text style={styles.identity}>
                {person.email}
                {person.id === ownId ? copy.currentAccountSuffix : ''}
            </Text>
            <AccountNote>{copy.accountStatus(person.role, person.active)}</AccountNote>
            {person.active && person.id !== ownId && (
                <View style={styles.row}>
                    <Button tone="red" disabled={disabled} onPress={() => onRevoke(person)}>
                        {copy.revokeAccessFor}
                        {person.email}
                    </Button>
                </View>
            )}
        </View>
    );
}
