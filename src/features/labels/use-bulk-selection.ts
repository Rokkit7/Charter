import { useState } from 'react';

/** Which rows are picked while a list is in "select" mode; ids are whatever the list keys rows by. */
export function useBulkSelection() {
    const [selecting, setSelecting] = useState(false);
    const [picked, setPicked] = useState<string[]>([]);
    return {
        selecting,
        picked,
        isPicked: (id: string) => picked.includes(id),
        /** Enters select mode, optionally with a first row already picked (long press). */
        start: (id?: string) => {
            setSelecting(true);
            setPicked(id ? [id] : []);
        },
        cancel: () => {
            setSelecting(false);
            setPicked([]);
        },
        toggle: (id: string) =>
            setPicked((ids) =>
                ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
            ),
        pickAll: (ids: string[]) => setPicked(ids),
        clear: () => setPicked([]),
    };
}
export type BulkSelection = ReturnType<typeof useBulkSelection>;
