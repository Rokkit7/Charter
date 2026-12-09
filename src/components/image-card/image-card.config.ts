import { SWIPE_HORIZONTAL, SWIPE_UP } from '@/lib/gestures/swipe';

/**
 * Each swipe direction announces itself with a rotated stamp, like the cards in a dating deck.
 * `range`/`opacity` describe how far the stamp has faded in along its drag axis.
 */
export const swipeFeedback = {
    chart: {
        axis: 'x',
        color: 'green',
        placement: 'chartStamp',
        tintRange: [0, 140],
        tintOpacity: [0, 0.3],
        stampRange: [18, SWIPE_HORIZONTAL],
        stampOpacity: [0, 1],
    },
    'no-chart': {
        axis: 'x',
        color: 'red',
        placement: 'noChartStamp',
        tintRange: [-140, 0],
        tintOpacity: [0.3, 0],
        stampRange: [-SWIPE_HORIZONTAL, -18],
        stampOpacity: [1, 0],
    },
    pitfall: {
        axis: 'y',
        color: 'primary',
        placement: 'pitfallStamp',
        tintRange: [-120, 0],
        tintOpacity: [0.25, 0],
        stampRange: [-SWIPE_UP, -15],
        stampOpacity: [1, 0],
    },
} as const;

export const swipeStampLabels = {
    chart: 'chart',
    'no-chart': 'noChart',
    pitfall: 'pitfalls',
} as const;

/** Drag distance by which one axis must lead the other before the leading stamp takes over. */
export const stampHandoverDistance = 2;
