export class ServiceError extends Error {
    status: number;
    code: string;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export function requireValue(condition: unknown, message: string): asserts condition {
    if (!condition) throw new ServiceError(400, 'validation', message);
}
