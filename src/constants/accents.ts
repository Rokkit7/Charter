import type { ThemeColors } from './palette';

/** The part of the palette an accent owns; everything else stays neutral so any accent fits. */
type AccentShades = Pick<ThemeColors, 'primary' | 'primaryDark' | 'lavender' | 'onPrimary'>;

/** Green, red and gold are left out on purpose: they already mean chart, no chart and high quality. */
export const accents = {
    violet: {
        label: 'Violet',
        light: {
            primary: '#5034DB',
            primaryDark: '#35229A',
            lavender: '#EEE9FC',
            onPrimary: '#FFFFFF',
        },
        dark: {
            primary: '#A08AFF',
            primaryDark: '#C1B1FF',
            lavender: '#33294D',
            onPrimary: '#1C1235',
        },
    },
    blue: {
        label: 'Blue',
        light: {
            primary: '#2457D6',
            primaryDark: '#173E9E',
            lavender: '#E7EEFC',
            onPrimary: '#FFFFFF',
        },
        dark: {
            primary: '#8AAEFF',
            primaryDark: '#B4C9FF',
            lavender: '#1F2D4D',
            onPrimary: '#0F1A33',
        },
    },
    teal: {
        label: 'Teal',
        light: {
            primary: '#0C7A82',
            primaryDark: '#085860',
            lavender: '#E3F3F4',
            onPrimary: '#FFFFFF',
        },
        dark: {
            primary: '#5FD0D8',
            primaryDark: '#9BE3E8',
            lavender: '#17393D',
            onPrimary: '#082A2D',
        },
    },
    orange: {
        label: 'Orange',
        light: {
            primary: '#C4551A',
            primaryDark: '#8F3C10',
            lavender: '#FBEBDF',
            onPrimary: '#FFFFFF',
        },
        dark: {
            primary: '#FF9B63',
            primaryDark: '#FFBE98',
            lavender: '#4A2E1E',
            onPrimary: '#3A1904',
        },
    },
    magenta: {
        label: 'Magenta',
        light: {
            primary: '#A82E86',
            primaryDark: '#772062',
            lavender: '#F8E7F3',
            onPrimary: '#FFFFFF',
        },
        dark: {
            primary: '#F08ACF',
            primaryDark: '#F7B3E0',
            lavender: '#4A2441',
            onPrimary: '#3A0F31',
        },
    },
    graphite: {
        label: 'Graphite',
        light: {
            primary: '#3E4A5F',
            primaryDark: '#262F3F',
            lavender: '#E9ECF1',
            onPrimary: '#FFFFFF',
        },
        dark: {
            primary: '#A9B7CE',
            primaryDark: '#CBD5E5',
            lavender: '#2B3340',
            onPrimary: '#1A2230',
        },
    },
} as const satisfies Record<string, { label: string; light: AccentShades; dark: AccentShades }>;

export type AccentId = keyof typeof accents;
export const accentIds = Object.keys(accents) as AccentId[];
export const defaultAccent: AccentId = 'violet';

export const isAccentId = (value: string | null): value is AccentId =>
    value !== null && value in accents;

export function applyAccent(base: ThemeColors, accent: AccentId, dark: boolean): ThemeColors {
    return { ...base, ...accents[accent][dark ? 'dark' : 'light'] };
}
