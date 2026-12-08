import { manifestFiles, fileTypes } from '@/domain/files';
import { downloadCopy } from '@/content/downloads';
import { downloadBlob } from './browser-download';

export async function downloadManifest(content: string, filename: string = manifestFiles.personal) {
    downloadBlob(new Blob([content], { type: `${fileTypes.jsonl.mime};charset=utf-8` }), filename);
    return downloadCopy.started(filename);
}
