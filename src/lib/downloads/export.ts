import { manifestFiles, fileTypes } from '@/domain/files';
import { downloadCopy } from '@/content/downloads';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

export async function downloadManifest(content: string, filename: string = manifestFiles.personal) {
    if (Platform.OS === 'android') {
        let directory: Directory;
        try {
            directory = await Directory.pickDirectoryAsync();
        } catch (error) {
            if (/cancel|dismiss/i.test(String(error))) return null;
            throw error;
        }
        const file = directory.createFile(filename, fileTypes.jsonl.mime);
        await file.write(content);
        return downloadCopy.savedToFolder(filename);
    }
    const file = new File(Paths.document, filename);
    await file.write(content);
    return downloadCopy.savedToDocuments(filename);
}
