import { Text, View } from 'react-native';
import { copy } from '@/content/en';
import type { Account } from '@/domain/workspace';
import { useThemedStyles } from '@/ui/use-themed-styles';
import { createStyles } from './account-screen.styles';

/** The first letter of the email, so accounts are easy to tell apart at a glance. */
const initial = (email: string) => email.trim().charAt(0).toUpperCase() || '?';

export function AccountAvatar({ email, size = 56 }: { email: string; size?: number }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View
            aria-hidden
            style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
        >
            <Text style={[styles.avatarText, { fontSize: size * 0.42 }]}>{initial(email)}</Text>
        </View>
    );
}

export function RoleBadge({ role }: { role: Account['role'] }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={styles.badge}>
            <Text style={styles.badgeText}>
                {role === 'admin' ? copy.administrator : copy.labeler}
            </Text>
        </View>
    );
}

export function StatusBadge({ active }: { active: boolean }) {
    const styles = useThemedStyles(createStyles);
    return (
        <View style={[styles.badge, active ? styles.badgeActive : styles.badgeRevoked]}>
            <Text
                style={[
                    styles.badgeText,
                    active ? styles.badgeActiveText : styles.badgeRevokedText,
                ]}
            >
                {active ? copy.accountActive : copy.accountRevoked}
            </Text>
        </View>
    );
}
