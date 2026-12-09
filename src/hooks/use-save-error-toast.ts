import { copy } from '@/content/en';
import { useLabeling } from '@/providers/labeling-provider';
import { useErrorToast } from './use-error-toast';

/** Surfaces a failed save as a notification with Retry; pass false while another view shows it. */
export function useSaveErrorToast(enabled = true) {
    const { error, retry } = useLabeling();
    useErrorToast(enabled ? error : undefined, { label: copy.retry, onPress: () => void retry() });
}
