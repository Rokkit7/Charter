const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const isPng = (bytes: Buffer) =>
    bytes.length >= 24 &&
    bytes.subarray(0, 8).equals(PNG_SIGNATURE) &&
    bytes.readUInt32BE(16) > 0 &&
    bytes.readUInt32BE(20) > 0;

const isJpeg = (bytes: Buffer) =>
    bytes.length >= 4 &&
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes.at(-2) === 255 &&
    bytes.at(-1) === 217;

const isWebp = (bytes: Buffer) =>
    bytes.length >= 16 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP';

const isGif = (bytes: Buffer) =>
    bytes.length >= 14 &&
    ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6)) &&
    bytes.readUInt16LE(6) > 0 &&
    bytes.readUInt16LE(8) > 0;

const isAvif = (bytes: Buffer) =>
    bytes.length >= 24 && bytes.toString('ascii', 4, 12) === 'ftypavif';

const formats: [mime: string, matches: (bytes: Buffer) => boolean][] = [
    ['image/png', isPng],
    ['image/jpeg', isJpeg],
    ['image/webp', isWebp],
    ['image/gif', isGif],
    ['image/avif', isAvif],
];

/** Identifies a supported image from its content, never from its file name. */
export const detectImageType = (bytes: Buffer) =>
    formats.find(([, matches]) => matches(bytes))?.[0] ?? null;
