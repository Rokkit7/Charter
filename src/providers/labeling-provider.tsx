import type { PropsWithChildren } from 'react';
import { createContext, useContext } from 'react';
import { useLabelingStore } from '@/features/workspace/use-labeling-store';

const LabelingContext = createContext<ReturnType<typeof useLabelingStore> | null>(null);

export function LabelingProvider({ children }: PropsWithChildren) {
    const store = useLabelingStore();
    return <LabelingContext.Provider value={store}>{children}</LabelingContext.Provider>;
}

export function useLabeling() {
    const store = useContext(LabelingContext);
    if (!store) throw new Error('LabelingProvider is missing.');
    return store;
}
