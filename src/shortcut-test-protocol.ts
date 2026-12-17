import { z } from 'zod';

export const shortcutTestPortName = 'chatdraft.shortcut-test';
export const shortcutTestProtocolVersion = 1;

export const shortcutTestCommands = [
  'translate-draft',
  'suggest-reply',
  'find-emoji',
  'undo-translation',
] as const;
export type ShortcutTestCommand = (typeof shortcutTestCommands)[number];

export const shortcutTestMessageSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    version: z.literal(shortcutTestProtocolVersion),
    kind: z.literal('shortcut-test.watch'),
    command: z.enum(shortcutTestCommands),
  }),
  z.strictObject({
    version: z.literal(shortcutTestProtocolVersion),
    kind: z.literal('shortcut-test.command'),
    command: z.enum(shortcutTestCommands),
  }),
]);
