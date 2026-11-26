export interface ContactValues {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  subject?: unknown;
  message?: unknown;
}

export function validateContact(values: ContactValues): Partial<Record<"name" | "email" | "phone" | "subject" | "message", string>>;
export function validateEmail(value: unknown): boolean;
