export const manifestFiles = { personal: 'metadata.jsonl', team: 'team-metadata.jsonl' } as const;
export const fileTypes = {
    jsonl: { mime: 'application/x-ndjson' },
    png: { mime: 'image/png', uti: 'public.png' },
    jpeg: { mime: 'image/jpeg', uti: 'public.jpeg' },
    webp: { mime: 'image/webp', uti: 'org.webmproject.webp' },
    gif: { mime: 'image/gif', uti: 'com.compuserve.gif' },
    avif: { mime: 'image/avif', uti: 'public.avif' },
} as const;

export function imageFileType(filename: string, contentType?: string | null) {
    const { png, jpeg, webp, gif, avif } = fileTypes;
    const detected = [png, jpeg, webp, gif, avif].find((type) => type.mime === contentType);
    if (detected) return detected;
    if (/\.jpe?g$/i.test(filename)) return fileTypes.jpeg;
    if (/\.webp$/i.test(filename)) return fileTypes.webp;
    if (/\.gif$/i.test(filename)) return fileTypes.gif;
    if (/\.avif$/i.test(filename)) return fileTypes.avif;
    return fileTypes.png;
}
