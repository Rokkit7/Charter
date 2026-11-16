import type { Account } from './workspace';

export type ManagedAccount = Account & { active: boolean };
export type NewAccount = { email: string; password: string; role: Account['role'] };
