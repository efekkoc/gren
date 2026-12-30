import test from "node:test"; import assert from "node:assert/strict"; import { accessOf, foldPass, readLink, withPass } from "../lib/crypto.ts";
const a = "A".repeat(43), b = "B".repeat(43);
test("şifre yazım farkına takılmaz", () => { for (const x of ["ÇİLEK 42", " çilek  42 ", "çIlek 42", "çılek 42"]) assert.equal(foldPass(x), "çilek 42"); });
test("anahtar hem linke hem şifreye bağlı", async () => {
  const k = await withPass(a, "Çilek 42"); assert.match(k, /^[\w-]{43}$/); assert.equal(await withPass(a, "çilek 42"), k);
  assert.notEqual(await withPass(a, "çilek 43"), k); assert.notEqual(await withPass(b, "çilek 42"), k); assert.notEqual(k, a); assert.notEqual(await accessOf(k), await accessOf(a));
});
test("link okuma", () => { assert.deepEqual(readLink(`#${a}`), { text: a, locked: false }); assert.deepEqual(readLink(`#${a}-p`), { text: a, locked: true }); for (const x of ["", "#", `#${a}-x`, `#${a}p`, "#kisa"]) assert.equal(readLink(x), null); });
