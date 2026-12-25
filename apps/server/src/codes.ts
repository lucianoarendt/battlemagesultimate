import { CODE_ALPHABET, CODE_LENGTH } from '@bm/protocol';
import type { Env } from './env.ts';

const randomCode = (): string =>
  [...crypto.getRandomValues(new Uint8Array(CODE_LENGTH))].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');

export async function createRoom(env: Env): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    if (await env.ROOMS.getByName(code).create(code)) return code;
  }
  throw new Error('sem código livre');
}
