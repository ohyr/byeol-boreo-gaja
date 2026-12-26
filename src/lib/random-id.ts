/**
 * An id nobody can guess: 32 hexadecimal digits. Browsers have `crypto.randomUUID` only on pages that
 * came over HTTPS, and the site may also be opened over plain HTTP, from a server on the home network.
 */
export function randomId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
