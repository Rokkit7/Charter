import { useState } from 'react';
import { downloadManifest } from '@/lib/downloads/export';
import { manifestFiles } from '@/domain/files';
import { useLabeling } from '@/providers/labeling-provider';
import { useToast } from '@/providers/toast-provider';
export function useManifestExport() {
    const workspace = useLabeling();
    const { show } = useToast();
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState('');
    const exportLabels = async (team = false) => {
        setExporting(true);
        setError('');
        try {
            const message = await downloadManifest(
                await workspace.manifest(team),
                team ? manifestFiles.team : manifestFiles.personal,
            );
            if (message) show(message);
        } catch {
            setError('Export failed. Your labels are safe. Please try again.');
        } finally {
            setExporting(false);
        }
    };
    return { exporting, error, exportLabels };
}
