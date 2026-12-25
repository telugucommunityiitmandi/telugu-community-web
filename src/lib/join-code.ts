export const JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateJoinCode(length = 6): string {
  if (!Number.isInteger(length) || length < 1) {
    throw new RangeError('Join-code length must be a positive integer.');
  }
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure random number generation is not available.');
  }

  const alphabetSize = JOIN_CODE_ALPHABET.length;
  const acceptedByteLimit = Math.floor(256 / alphabetSize) * alphabetSize;
  let code = '';
  while (code.length < length) {
    const bytes = new Uint8Array(Math.max(16, length - code.length));
    globalThis.crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte >= acceptedByteLimit) continue;
      code += JOIN_CODE_ALPHABET[byte % alphabetSize];
      if (code.length === length) break;
    }
  }
  return code;
}
