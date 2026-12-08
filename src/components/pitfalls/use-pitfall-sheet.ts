import { useState } from 'react';
import type { Taxonomy } from '@/domain/taxonomy';
import { useLabeling } from '@/providers/labeling-provider';
import { usePitfallMotion } from './use-pitfall-motion';

export function usePitfallSheet(taxonomy: Taxonomy, onClose: () => void) {
    const { decide, interactionBlocked, current } = useLabeling();
    const [selected, setSelected] = useState<string[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const blocked = interactionBlocked || submitting;
    const motion = usePitfallMotion(blocked, onClose);
    const toggle = (id: string) =>
        setSelected((ids) =>
            ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
        );
    const submit = async () => {
        if (blocked) return;
        setSubmitting(true);
        try {
            if (await decide('chart', false, { taxonomy, ids: selected })) onClose();
        } finally {
            setSubmitting(false);
        }
    };
    return { taxonomy, blocked, busy: submitting, current, selected, motion, toggle, submit };
}
export type PitfallSheetModel = ReturnType<typeof usePitfallSheet>;
