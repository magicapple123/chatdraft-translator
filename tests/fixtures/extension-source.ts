/**
 * Resolve the directory holding the built chrome-mv3 and edge-mv3 packages.
 * The verified cloud job sets CHATDRAFT_TEST_EXTENSION_ROOT to the directory
 * unpacked from the release ZIP archives so every test exercises archive contents.
 */
import { resolve } from 'node:path';

export function extensionSourceRoot(): string {
  const configured = process.env.CHATDRAFT_TEST_EXTENSION_ROOT;
  return configured ? resolve(configured) : resolve('.output');
}
