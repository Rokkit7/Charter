import type { ViewStyle } from 'react-native';
import { radius } from './tokens';

/** Space between neighbouring cards in a group. */
export const groupGap = 3;
/** Corners that face a neighbour stay tight; the group's outer corners keep the full card radius. */
const innerRadius = 4;

/** Corner radii for one card in a stacked group, like grouped lists in Pixel's settings. */
export function groupedCorners(index: number, count: number): ViewStyle {
    const top = index === 0 ? radius.card : innerRadius;
    const bottom = index === count - 1 ? radius.card : innerRadius;
    return {
        borderTopLeftRadius: top,
        borderTopRightRadius: top,
        borderBottomLeftRadius: bottom,
        borderBottomRightRadius: bottom,
    };
}
