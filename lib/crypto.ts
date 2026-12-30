// Uçtan uca şifreleme: anahtar yalnızca linkin # kısmında taşınır.
// Tarayıcılar # sonrasını sunucuya göndermez, yani sunucu da admin de içeriği açamaz.
export const b64 = (u: Uint8Array) =>
  btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64 = (s: string) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export const randomId = (bytes = 9) => b64(crypto.getRandomValues(new Uint8Array(bytes)));

export async function newKey() {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  return { key: await importKey(raw), text: b64(raw) };
}
const importKey = (raw: Uint8Array<ArrayBuffer>) =>
  crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
/** Sunucuya "linki biliyorum" demek için anahtarın özeti. Bundan anahtara geri dönülemez. */
export const accessOf = async (text: string) =>
  b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`gren-access:${text}`))));
export const keyFromText = async (s: string) => importKey(unb64(s));

/** Link: 43 harflik anahtar, parti şifreliyse sonunda "-p". İşaret yalnızca "şifre sor" demektir, şifrenin kendisi linkte olmaz. */
export const readLink = (hash: string) => { const m = /^#?([\w-]{43})(-p)?$/.exec(hash); return m && { text: m[1], locked: !!m[2] }; };
/** Büyük-küçük harf, fazladan boşluk ve Türkçe I/ı/İ/i farkı sayılmaz: telefonda yazarken kimse takılmasın. */
export const foldPass = (p: string) => p.normalize("NFKC").toLowerCase().replace(/\u0307/g, "").replace(/ı/g, "i").replace(/\s+/g, " ").trim();
/** Asıl anahtar link ve şifreden birlikte türetilir: yalnızca linki ya da yalnızca şifreyi bilen hiçbir şey açamaz. Tek tek denemek yavaş olsun diye 600 bin tur. */
export async function withPass(text: string, pass: string) {
  const enc = new TextEncoder(), k = await crypto.subtle.importKey("raw", enc.encode(foldPass(pass)), "PBKDF2", false, ["deriveBits"]);
  return b64(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(`gren-pass:${text}`), iterations: 600_000 }, k, 256)));
}

// context (rulo + kare kimliği) doğrulanır: şifreli bir kare başka ruloya taşınamaz.
export async function seal(key: CryptoKey, data: ArrayBuffer, context: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(context) }, key, data);
  const out = new Uint8Array(12 + body.byteLength);
  out.set(iv);
  out.set(new Uint8Array(body), 12);
  return out.buffer;
}
export const open = (key: CryptoKey, data: ArrayBuffer, context: string) =>
  crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.slice(0, 12), additionalData: new TextEncoder().encode(context) },
    key, data.slice(12));

export const sealJson = (key: CryptoKey, v: unknown, context: string) =>
  seal(key, new TextEncoder().encode(JSON.stringify(v)).buffer as ArrayBuffer, context);
export const openJson = async <T,>(key: CryptoKey, d: ArrayBuffer, context: string): Promise<T> =>
  JSON.parse(new TextDecoder().decode(await open(key, d, context)));
