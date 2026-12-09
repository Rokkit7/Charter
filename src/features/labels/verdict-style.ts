import type { ViewStyle } from 'react-native';
import type { IconName } from '@/components/icon';
import type { ThemeColors } from '@/constants/palette';
import { copy } from '@/content/en';
import type { Verdict } from '@/domain/label-review';

export type VerdictStyle = { label: string; icon: IconName; color: string; tint: string };

const washAlpha = '30';
const washFade = '00';

/** A faint wash of the outcome's colour running through a row from left to right; colours are 6-digit hex. */
export function washStyle(color: string): ViewStyle {
    return {
        backgroundImage: `linear-gradient(to right, ${color}${washAlpha}, ${color}${washFade})`,
    };
}

/** One place that decides how each outcome looks, so pills, bars and legends always agree. */
export function verdictStyle(verdict: Verdict, colors: ThemeColors): VerdictStyle {
    switch (verdict) {
        case 'chart':
            return {
                label: copy.verdictChart,
                icon: 'check',
                color: colors.green,
                tint: colors.greenLight,
            };
        case 'high_quality':
            return {
                label: copy.verdictHighQuality,
                icon: 'star',
                color: colors.gold,
                tint: colors.goldLight,
            };
        case 'pitfalls':
            return {
                label: copy.pitfalls,
                icon: 'pitfalls',
                color: colors.primary,
                tint: colors.lavender,
            };
        case 'no_chart':
            return {
                label: copy.verdictNoChart,
                icon: 'close',
                color: colors.red,
                tint: colors.redLight,
            };
    }
}
