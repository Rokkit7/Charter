import type { ManagedAccount, NewAccount } from '@/domain/accounts';

export interface AccountGateway {
    listAccounts(): Promise<ManagedAccount[]>;

    createAccount(input: NewAccount): Promise<void>;

    revokeAccount(id: string): Promise<void>;

    changePassword(currentPassword: string, newPassword: string): Promise<void>;
}
