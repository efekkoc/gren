// Sunucudan önce açılan rulolar yalnızca bu cihazda durur; açılmaya devam etsinler diye bu dosya kaldı.
import type { Roll, Shot } from "./store";
let dbp: Promise<IDBDatabase> | undefined;
const db = () =>
  (dbp ??= new Promise((ok, no) => {
    const r = indexedDB.open("gren", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("rolls", { keyPath: "id" });
      r.result.createObjectStore("shots", { keyPath: "id" }).createIndex("rollId", "rollId");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));

async function run<T>(mode: IDBTransactionMode, f: (t: IDBTransaction) => IDBRequest<T> | void) {
  const t = (await db()).transaction(["rolls", "shots"], mode);
  const r = f(t);
  return new Promise<T>((ok, no) => {
    t.oncomplete = () => ok(r ? r.result : (undefined as T));
    t.onerror = t.onabort = () => no(t.error);
  });
}

export const getRoll = (id: string) =>
  run<Roll | undefined>("readonly", (t) => t.objectStore("rolls").get(id));
export const listShots = async (rollId: string) =>
  (await run<Shot[]>("readonly", (t) => t.objectStore("shots").index("rollId").getAll(rollId)))
    .sort((a, b) => a.at - b.at);
export const putShot = (s: Shot) => run("readwrite", (t) => t.objectStore("shots").add(s));
export const putNote = (id: string, note: ArrayBuffer) =>
  run("readwrite", (t) => {
    const s = t.objectStore("shots"), q = s.get(id);
    q.onsuccess = () => { if (q.result) s.put({ ...q.result, note }); else t.abort(); };
  });
export const deleteShot = (id: string) =>
  run("readwrite", (t) => { t.objectStore("shots").delete(id); });
export const deleteRoll = (id: string) =>
  run("readwrite", (t) => {
    t.objectStore("rolls").delete(id);
    const c = t.objectStore("shots").index("rollId").openCursor(id);
    c.onsuccess = () => { if (c.result) { c.result.delete(); c.result.continue(); } };
  });
