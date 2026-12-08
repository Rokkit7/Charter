/** Shared HTTP contract; these identifiers are protocol values rather than product copy. */
export const apiPaths = {
    health: '/health',
    login: '/api/login',
    logout: '/api/logout',
    workspace: '/api/workspace',
    accounts: '/api/accounts',
    createAccount: '/api/accounts/create',
    revokeAccount: '/api/accounts/revoke',
    changePassword: '/api/account/password',
    personalExport: '/api/export',
    teamExport: '/api/team-export',
    commands: (id: string) => `/api/datasets/${id}/commands`,
    image: (id: string) => `/api/images/${id}`,
} as const;
