import type { ImageRecord } from '../domain/labeling';

/** Display data supplied by a workspace adapter; no fixture or Expo dependency. */
export type DisplayImage = ImageRecord & {
    title: string;
    source: number | { uri: string; headers?: Record<string, string> };
};
