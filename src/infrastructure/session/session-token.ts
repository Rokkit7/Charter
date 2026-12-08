import * as SecureStore from 'expo-secure-store';

const key = (origin: string) =>
    'charter.session.' +
    [...origin].map((char) => char.charCodeAt(0).toString(16).padStart(2, '0')).join('');
export const getSessionToken = (origin: string) => SecureStore.getItemAsync(key(origin));
export const setSessionToken = (origin: string, token: string | null) =>
    token ? SecureStore.setItemAsync(key(origin), token) : SecureStore.deleteItemAsync(key(origin));
