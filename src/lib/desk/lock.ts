/**
 * The optional PIN or password lock. The whole desk is encrypted in this browser (AES-GCM, key from the PIN with PBKDF2),
 * so what is stored is unreadable without it. Nothing leaves the device. A forgotten PIN cannot be recovered.
 */

export interface Sealed { locked: true; v: 1; salt: string; iv: string; data: string }

const ITERATIONS = 250000;
const toB64 = (bytes: Uint8Array) => { let text = ''; for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(text); };
const fromB64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
const subtle = () => globalThis.crypto?.subtle;

export const lockSupported = () => Boolean(subtle());

export const isSealed = (raw: unknown): raw is Sealed => typeof raw === 'object' && raw !== null && (raw as Sealed).locked === true && typeof (raw as Sealed).salt === 'string' && typeof (raw as Sealed).iv === 'string' && typeof (raw as Sealed).data === 'string';

export async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await subtle()!.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return subtle()!.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export const newSalt = () => crypto.getRandomValues(new Uint8Array(16));

export async function seal(key: CryptoKey, salt: Uint8Array, text: string): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await subtle()!.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text));
  return { locked: true, v: 1, salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(data)) };
}

/** Open a sealed desk with a PIN. Returns the text and the key (so later saves need no second derivation), or null for a wrong PIN. */
export async function open(sealed: Sealed, pin: string): Promise<{ text: string; key: CryptoKey; salt: Uint8Array } | null> {
  try {
    const salt = fromB64(sealed.salt);
    const key = await deriveKey(pin, salt);
    const plain = await subtle()!.decrypt({ name: 'AES-GCM', iv: fromB64(sealed.iv) as BufferSource }, key, fromB64(sealed.data) as BufferSource);
    return { text: new TextDecoder().decode(plain), key, salt };
  } catch {
    return null;
  }
}
