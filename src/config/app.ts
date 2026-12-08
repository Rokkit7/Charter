export const appConfig = {
    name: 'charter',
    developmentLabel: 'CHARTER / DEVELOPMENT 0.4',
    defaultServerUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8090',
    requestTimeoutMs: 20_000,
    preloadCount: 2,
    datasetPollIntervalMs: 5_000,
    datasetPollMaxIntervalMs: 30_000,
    credentialFormId: 'charter-sign-in',
} as const;

export const storageKeys = {
    demo: 'charter:demo:v1',
    connection: 'charter:connection',
    appearance: 'charter:appearance',
    lastLogin: 'charter:last-login',
} as const;

export const routes = {
    labeling: '/',
    settings: '/settings',
    signIn: '/sign-in',
    account: '/account',
    password: '/account-password',
    team: '/account-team',
    createAccount: '/account-create',
} as const;
