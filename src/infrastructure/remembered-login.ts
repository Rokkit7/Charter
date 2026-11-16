import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '@/config/app';
export async function rememberLogin(origin: string, email: string) {
    await AsyncStorage.setItem(storageKeys.lastLogin, JSON.stringify({ origin, email }));
}
export async function rememberedEmail(origin: string) {
    try {
        const raw = await AsyncStorage.getItem(storageKeys.lastLogin);
        const saved = raw ? JSON.parse(raw) : null;
        return saved?.origin === new URL(origin).origin && typeof saved.email === 'string'
            ? saved.email
            : '';
    } catch {
        return '';
    }
}
