export const appConfig = {
    name: 'charter',
    developmentLabel: 'CHARTER / DEVELOPMENT 0.4',
    defaultServerUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8090',
    requestTimeoutMs: 20_000,
    preloadCount: 2,
} as const;

export const storageKeys = {
    demo: 'charter:demo:v1',
    connection: 'charter:connection',
    appearance: 'charter:appearance',
} as const;

export const routes = {
    labeling: '/',
    settings: '/settings',
    signIn: '/sign-in',
    account: '/account',
} as const;
