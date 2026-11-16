export const downloadCopy = {
    unavailable: 'Saving files is unavailable on this device.',
    failed: 'Could not download this image.',
    missingOriginal: 'Could not load the original image.',
    missingUrl: 'Image URL is missing.',
    saveImage: 'Save image',
    started: (filename: string) => `Download started: ${filename}`,
    savedToFolder: (filename: string) => `${filename} saved to your selected folder`,
    savedToDocuments: (filename: string) => `${filename} saved to the app’s Documents folder`,
} as const;
