import crypto from 'crypto';

// Encryption parameters
const ALGO = 'aes-256-gcm';
const KEY_HEX = process.env.NOTION_ENCRYPTION_KEY || '';
const KEY = KEY_HEX ? Buffer.from(KEY_HEX, 'hex') : null;

// Encrypt a string using AES-256-GCM. If no key is provided, return plaintext so
// the app still functions (albeit without at-rest encryption).
export function encrypt(text) {
  if (!KEY) return text;
  const iv = crypto.randomBytes(12); // initialization vector
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Store iv + auth tag + ciphertext together.
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

// Decrypt a payload produced by encrypt(). Returns empty string on failure to
// avoid throwing errors when data is corrupted or key mismatch.
export function decrypt(payload) {
  if (!KEY) return payload;
  try {
    const data = Buffer.from(payload, 'base64');
    const iv = data.subarray(0, 12);
    const tag = data.subarray(12, 28);
    const text = data.subarray(28);
    const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(text), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}