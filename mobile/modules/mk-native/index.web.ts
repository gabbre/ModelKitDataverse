// Solo per l'anteprima nel browser (npm run web) e per i test con Node.
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const B = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};
const cat = (...a: Uint8Array[]) => {
  const d = new Uint8Array(a.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of a) { d.set(x, o); o += x.length; }
  return d;
};
async function stream(key: Uint8Array, nonce: Uint8Array, src: Uint8Array) {
  const out = new Uint8Array(src.length);
  const blocks = await Promise.all(Array.from({ length: Math.ceil(src.length / 32) }, (_, b) => {
    const buf = cat(key.slice(0, 32), nonce, new Uint8Array(4));
    new DataView(buf.buffer).setUint32(48, b);
    return crypto.subtle.digest('SHA-256', buf);
  }));
  blocks.forEach((h, b) => new Uint8Array(h).forEach((x, j) => {
    const i = b * 32 + j;
    if (i < src.length) out[i] = src[i] ^ x;
  }));
  return out;
}
const mac = (key: Uint8Array) =>
  crypto.subtle.importKey('raw', key.slice(32), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

export default {
  async derive(password: string, salt: string, iterations: number) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    return B(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(salt), iterations }, k, 512)));
  },
  async decrypt(file: string, key: string, salt: string) {
    const u = b64(file), k = b64(key);
    if (u.length < 51 || u[0] !== 77 || u[1] !== 75 || u[2] !== 49) return null;
    const nonce = u.slice(3, 19), data = u.slice(51);
    if (!(await crypto.subtle.verify('HMAC', await mac(k), u.slice(19, 51), cat(b64(salt), nonce, data)))) return null;
    return B(await stream(k, nonce, data));
  },
  async encrypt(plain: string, key: string, salt: string) {
    const k = b64(key), nonce = crypto.getRandomValues(new Uint8Array(16)), data = await stream(k, nonce, b64(plain));
    const m = new Uint8Array(await crypto.subtle.sign('HMAC', await mac(k), cat(b64(salt), nonce, data)));
    return B(cat(new Uint8Array([77, 75, 49]), nonce, m, data));
  },
  async sha1(data: string) {
    return [...new Uint8Array(await crypto.subtle.digest('SHA-1', b64(data)))].map((x) => x.toString(16).padStart(2, '0')).join('');
  },
  async trimWhite(_image: string): Promise<string | null> { return null; },
  systemColors(): Record<string, string> { return {}; },
  takeShared(): string | null { return null; },
  addListener(_name: string, _fn: (e: { text: string }) => void) { return { remove() {} }; },
};
