export type ViewerTransform = { scale: number; x: number; y: number; rotation: number };
export type ViewerPoint = { id: number; x: number; y: number };
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 5;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function rubberBand(value: number, min: number, max: number, span: number) {
    if (value < min) return min - span * (1 - 1 / (1 + (min - value) / span));
    if (value > max) return max + span * (1 - 1 / (1 + (value - max) / span));
    return value;
}

function rawScale(scale: number, minimum: number) {
    const span = scale < minimum ? minimum * 0.35 : 0.75;
    const edge = scale < minimum ? minimum : MAX_ZOOM;
    if (scale >= minimum && scale <= MAX_ZOOM) return scale;
    const delta = Math.min(Math.abs(scale - edge), span - 0.001);
    return edge + (Math.sign(scale - edge) * span * delta) / (span - delta);
}

// Shared touch geometry, independent of React rendering and platform event wrappers.
export class ViewerGestures {
    value: ViewerTransform = { scale: 1, x: 0, y: 0, rotation: 0 };
    private viewport = { width: 1, height: 1 };
    private image = { width: 0, height: 0 };
    private points: ViewerPoint[] = [];
    private base: ViewerTransform = { scale: 1, x: 0, y: 0, rotation: 0 };
    private lastAngle = 0;
    private twist = 0;
    private onChange: (value: ViewerTransform) => void;
    private onSettle: (value: ViewerTransform) => void;
    private onStop: () => void;

    constructor(
        onChange: (value: ViewerTransform) => void,
        onSettle?: (value: ViewerTransform) => void,
        onStop: () => void = () => {},
    ) {
        this.onChange = onChange;
        this.onSettle = onSettle ?? ((value) => this.publish(value));
        this.onStop = onStop;
    }

    sync(value: ViewerTransform) {
        this.value = value;
    }

    setViewport(width: number, height: number) {
        if (width > 0 && height > 0) {
            this.viewport = { width, height };
            this.settle();
        }
    }

    setImage(width: number, height: number) {
        if (width > 0 && height > 0) {
            this.image = { width, height };
            this.settle();
        }
    }

    begin(points: ViewerPoint[]) {
        this.onStop();
        this.points = points.slice(0, 2).map((point) => ({ ...point }));
        this.base = { ...this.value };
        this.twist = 0;
        if (this.points.length > 1)
            this.lastAngle =
                (Math.atan2(
                    this.points[1].y - this.points[0].y,
                    this.points[1].x - this.points[0].x,
                ) *
                    180) /
                Math.PI;
    }

    move(points: ViewerPoint[]) {
        const active = points.slice(0, 2);
        if (!active.length) return;
        if (
            active.length !== this.points.length ||
            active.some((point, index) => point.id !== this.points[index].id)
        ) {
            this.begin(active);
            return;
        }
        if (active.length === 1) {
            this.publish(
                this.constrain(
                    {
                        scale: this.base.scale,
                        rotation: this.base.rotation,
                        x: this.base.x + active[0].x - this.points[0].x,
                        y: this.base.y + active[0].y - this.points[0].y,
                    },
                    true,
                ),
            );
            return;
        }
        const distance = (list: ViewerPoint[]) =>
            Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        const initialDistance = distance(this.points);
        if (initialDistance < 1) return;
        const angle =
            (Math.atan2(active[1].y - active[0].y, active[1].x - active[0].x) * 180) / Math.PI;
        this.twist += ((angle - this.lastAngle + 540) % 360) - 180;
        this.lastAngle = angle;
        const rotation = this.base.rotation + this.twist;
        const minimum = this.minimum(rotation);
        const raw =
            (rawScale(this.base.scale, this.minimum(this.base.rotation)) * distance(active)) /
            initialDistance;
        const scale = rubberBand(raw, minimum, MAX_ZOOM, raw < minimum ? minimum * 0.35 : 0.75);
        const ratio = scale / this.base.scale;
        const midX = (active[0].x + active[1].x) / 2 - this.viewport.width / 2;
        const midY = (active[0].y + active[1].y) / 2 - this.viewport.height / 2;
        const originX = (this.points[0].x + this.points[1].x) / 2 - this.viewport.width / 2;
        const originY = (this.points[0].y + this.points[1].y) / 2 - this.viewport.height / 2;
        const radians = (this.twist * Math.PI) / 180;
        const anchorX = originX - this.base.x,
            anchorY = originY - this.base.y;
        this.publish(
            this.constrain(
                {
                    scale,
                    rotation,
                    x: midX - (anchorX * Math.cos(radians) - anchorY * Math.sin(radians)) * ratio,
                    y: midY - (anchorX * Math.sin(radians) + anchorY * Math.cos(radians)) * ratio,
                },
                true,
            ),
        );
    }

    end(remaining: ViewerPoint[] = []) {
        if (remaining.length) this.begin(remaining);
        else {
            this.points = [];
            this.settle();
        }
    }

    wheel(delta: number, point?: { x: number; y: number }) {
        this.onStop();
        const minimum = this.minimum(this.value.rotation);
        const raw =
            rawScale(this.value.scale, minimum) * Math.exp(clamp(-delta * 0.0015, -0.5, 0.5));
        const scale = rubberBand(raw, minimum, MAX_ZOOM, raw < minimum ? minimum * 0.35 : 0.75);
        const ratio = scale / this.value.scale;
        const anchorX = (point?.x ?? this.viewport.width / 2) - this.viewport.width / 2;
        const anchorY = (point?.y ?? this.viewport.height / 2) - this.viewport.height / 2;
        this.publish(
            this.constrain(
                {
                    scale,
                    rotation: this.value.rotation,
                    x: anchorX - (anchorX - this.value.x) * ratio,
                    y: anchorY - (anchorY - this.value.y) * ratio,
                },
                true,
            ),
        );
    }

    settle() {
        const nearest = Math.round(this.value.rotation / 90) * 90;
        const rotation = nearest;
        this.onSettle(
            this.constrain(
                {
                    ...this.value,
                    rotation,
                    scale: clamp(this.value.scale, this.minimum(rotation), MAX_ZOOM),
                },
                false,
            ),
        );
    }

    reset() {
        this.onStop();
        this.points = [];
        this.onSettle({ scale: 1, x: 0, y: 0, rotation: 0 });
    }

    private publish(value: ViewerTransform) {
        this.value = value;
        this.onChange(value);
    }

    private rotatedSize(rotation: number) {
        const { width, height } = this.viewport;
        const fit = this.image.width
            ? Math.min(width / this.image.width, height / this.image.height)
            : 1;
        const imageWidth = this.image.width ? this.image.width * fit : width;
        const imageHeight = this.image.height ? this.image.height * fit : height;
        const angle = (rotation * Math.PI) / 180;
        return {
            width: Math.abs(Math.cos(angle)) * imageWidth + Math.abs(Math.sin(angle)) * imageHeight,
            height:
                Math.abs(Math.sin(angle)) * imageWidth + Math.abs(Math.cos(angle)) * imageHeight,
        };
    }

    private minimum(rotation: number) {
        const size = this.rotatedSize(rotation);
        return Math.min(
            MIN_ZOOM,
            this.viewport.width / size.width,
            this.viewport.height / size.height,
        );
    }

    private limits(scale: number, rotation: number) {
        const size = this.rotatedSize(rotation);
        return {
            x: Math.max(0, (size.width * scale - this.viewport.width) / 2),
            y: Math.max(0, (size.height * scale - this.viewport.height) / 2),
        };
    }

    private constrain(value: ViewerTransform, elastic: boolean): ViewerTransform {
        const limits = this.limits(value.scale, value.rotation);
        return {
            scale: value.scale,
            rotation: value.rotation,
            x: elastic
                ? rubberBand(value.x, -limits.x, limits.x, this.viewport.width * 0.15)
                : clamp(value.x, -limits.x, limits.x),
            y: elastic
                ? rubberBand(value.y, -limits.y, limits.y, this.viewport.height * 0.15)
                : clamp(value.y, -limits.y, limits.y),
        };
    }
}
