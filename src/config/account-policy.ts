/** Shared form and API validation limits; changing these updates both clients and server. */
export const accountPolicy = {
    passwordMinLength: 12,
    passwordMaxLength: 256,
    emailMaxLength: 254,
} as const;
