import type { LabelingScreenModel } from './use-labeling-screen';

/** Keyboard shortcuts only exist on the web; touch platforms use swipes and buttons. */
export function useLabelingShortcuts(model: LabelingScreenModel) {
    void model;
}
