import { router } from 'expo-router';
import { ActionGroup, ActionRow } from '@/components/lists/action-list';
import { SignOutAction } from '../accounts/sign-out-action';
import { routes } from '@/config/app';
import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { SettingsGroup } from './settings-group';

/** Signed in, the account has its own page; in the demo the only ways out are to join or leave. */
export function AccountSection() {
    const workspace = useLabeling();
    if (workspace.mode === 'server')
        return (
            <SettingsGroup>
                <ActionGroup>
                    <ActionRow
                        icon="users"
                        title={copy.manageAccount}
                        description={copy.manageAccountHint}
                        onPress={() => router.push(routes.account)}
                    />
                    <SignOutAction />
                </ActionGroup>
            </SettingsGroup>
        );
    return (
        <SettingsGroup>
            <ActionGroup>
                <ActionRow
                    icon="key"
                    title={copy.signInToSharedWorkspace}
                    description={copy.signInToSharedWorkspaceHint}
                    onPress={() => router.push(routes.signIn)}
                />
                <ActionRow
                    icon="signOut"
                    title={copy.leaveDemo}
                    description={copy.leaveDemoHint}
                    destructive
                    disabled={workspace.busy}
                    onPress={() => void workspace.disconnect()}
                />
            </ActionGroup>
        </SettingsGroup>
    );
}
