import { z } from 'zod';

export const wireId = z.uuid();
export const wirePath = z.enum(['dedicated', 'universal']);
export const maxContextMessages = 50;
export const contextText = z.string().min(1).max(2048);
export const role = z.enum(['self', 'other', 'unknown']);

export function boundedMessages<T extends z.ZodType>(message: T) {
  return z
    .custom<unknown[]>((value) => Array.isArray(value) && value.length <= maxContextMessages)
    .pipe(z.array(message))
    .readonly();
}
