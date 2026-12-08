import { useState } from 'react';
import type { DisplayImage } from '@/application/display-image';
import { copy } from '@/content/en';
import { downloadImage } from '@/lib/downloads/download-image';

export function useImageDownload(image: DisplayImage) {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const save = async () => {
        setSaving(true);
        setError('');
        try {
            await downloadImage(image);
        } catch {
            setError(copy.downloadImageFailed);
        } finally {
            setSaving(false);
        }
    };
    return { saving, error, save };
}
