export type SwipeChoice = 'chart' | 'no_chart' | 'pitfalls';
export const SWIPE_HORIZONTAL = 90;
export const SWIPE_UP = 75;

export function swipeChoice(dx: number, dy: number): SwipeChoice | null {
    if (dy < -SWIPE_UP && Math.abs(dy) > Math.abs(dx)) return 'pitfalls';
    if (Math.abs(dx) > SWIPE_HORIZONTAL && Math.abs(dx) > Math.abs(dy))
        return dx > 0 ? 'chart' : 'no_chart';
    return null;
}

// A small dead zone prevents repeated haptics from jitter at the threshold.
export function swipeRearmed(dx: number, dy: number) {
    return Math.abs(dx) < SWIPE_HORIZONTAL - 16 && dy > -SWIPE_UP + 16;
}
