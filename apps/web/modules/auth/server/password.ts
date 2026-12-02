import { hash, verify } from '@node-rs/argon2';
import { compare } from 'bcryptjs';

// Algorithm value 2 is Argon2id; the package's ambient const enum cannot be
// imported as a runtime value with Next.js isolatedModules.
const options = { algorithm: 2 as const, memoryCost: 19456, timeCost: 2, parallelism: 1, outputLen: 32 };
export const hashPassword = (password: string) => hash(password, options);
let dummy: Promise<string> | undefined;

export async function verifyPassword(password: string, encoded: string | undefined) {
  try {
    if (encoded && /^\$argon2(?:id|i|d)\$/.test(encoded)) return await verify(encoded, password);
    if (encoded && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(encoded)) {
      return await compare(password, encoded.replace(/^\$2y\$/, '$2b$'));
    }
  } catch { /* Malformed or disabled hashes never authenticate. */ }
  dummy ??= hashPassword('dummy-verification-value-not-an-account');
  await verify(await dummy, password);
  return false;
}

export function validNewPassword(value: unknown): value is string {
  // Long passphrases are supported; no legacy bcrypt truncation on new passwords.
  return typeof value === 'string' && [...value].length >= 15 && [...value].length <= 128 && Buffer.byteLength(value) <= 512 && !value.includes('\0');
}
