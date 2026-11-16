import { useEffect } from 'react';
import { AppState } from 'react-native';

/** Foreground-only polling: one request at a time, with bounded failure backoff. */
export function useForegroundPolling(
    enabled: boolean,
    task: () => Promise<boolean>,
    intervalMs: number,
    maxIntervalMs: number,
) {
    useEffect(() => {
        if (!enabled) return;
        let cancelled = false,
            running = false,
            delay = intervalMs;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const foreground = () =>
            AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
        const check = async () => {
            if (cancelled || running || !foreground()) return;
            running = true;
            try {
                delay = (await task()) ? intervalMs : Math.min(delay * 2, maxIntervalMs);
            } catch {
                delay = Math.min(delay * 2, maxIntervalMs);
            } finally {
                running = false;
                if (!cancelled && foreground()) timer = setTimeout(check, delay);
            }
        };
        if (foreground()) timer = setTimeout(check, intervalMs);
        const subscription = AppState.addEventListener('change', () => {
            clearTimeout(timer);
            if (foreground()) void check();
        });
        return () => {
            cancelled = true;
            clearTimeout(timer);
            subscription.remove();
        };
    }, [enabled, task, intervalMs, maxIntervalMs]);
}
