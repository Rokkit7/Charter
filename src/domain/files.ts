export const manifestFiles = { personal: 'metadata.jsonl', team: 'team-metadata.jsonl' } as const;
export const fileTypes = {
    jsonl: { mime: 'application/x-ndjson' },
    png: { mime: 'image/png', uti: 'public.png' },
    jpeg: { mime: 'image/jpeg', uti: 'public.jpeg' },
    webp: { mime: 'image/webp', uti: 'org.webmproject.webp' },
} as const;

export function imageFileType(filename: string) {
    if (/\.jpe?g$/i.test(filename)) return fileTypes.jpeg;
    if (/\.webp$/i.test(filename)) return fileTypes.webp;
    return fileTypes.png;
}
