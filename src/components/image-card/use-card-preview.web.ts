import { useEffect, useState } from 'react';
import type { DisplayImage } from '@/application/display-image';

export function useCardPreview(
    source: DisplayImage['source'],
    attempt: number,
    priority: 'low' | 'high',
    onError: () => void,
) {
    const [preview, setPreview] = useState<{
        attempt: number;
        source: { uri: string };
        probe: HTMLImageElement;
    } | null>(null);
    useEffect(() => {
        if (typeof source === 'number') return;
        const controller = new AbortController();
        let objectUrl: string | undefined;
        async function load(remote: Exclude<DisplayImage['source'], number>) {
            try {
                const response = await fetch(remote.uri, {
                    headers: remote.headers,
                    credentials: 'include',
                    cache: 'no-store',
                    signal: controller.signal,
                    priority,
                });
                if (!response.ok) throw new Error();
                const blob = await response.blob();
                if (controller.signal.aborted) return;
                objectUrl = URL.createObjectURL(blob);
                const probe = new window.Image();
                probe.src = objectUrl;
                await probe.decode().catch(() => {});
                if (controller.signal.aborted) return;
                // Keep the probe referenced so its decoded data stays cached with the card.
                setPreview({ attempt, source: { uri: objectUrl }, probe });
            } catch {
                if (!controller.signal.aborted) onError();
            }
        }
        void load(source);
        return () => {
            controller.abort();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [source, attempt, priority, onError]);
    return typeof source === 'number'
        ? source
        : preview?.attempt === attempt
          ? preview.source
          : null;
}
