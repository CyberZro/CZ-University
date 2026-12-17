// One encrypted practice profile per origin. No course data or IPC credentials.
const enc = new TextEncoder();
const random = n => crypto.getRandomValues(new Uint8Array(n));
export async function derive(password, salt = random(16)) {
  if (password.length < 12) throw Error('Use at least 12 characters.');
  const raw = await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name:'PBKDF2', hash:'SHA-256', iterations:600000, salt }, raw,
    { name:'AES-GCM', length:256 },false,['encrypt','decrypt']);
  return { key, salt };
}
const config = (iv, rev) => ({ name:'AES-GCM', iv, additionalData:enc.encode('cz-practice/1/' + rev) });
export async function seal(keys, state, rev) {
  const iv = random(12);
  const bytes = await crypto.subtle.encrypt(config(iv,rev), keys.key, enc.encode(JSON.stringify(state)));
  return { salt:keys.salt, iv, bytes, rev };
}
export async function decode(keys, record) {
  const bytes = await crypto.subtle.decrypt(config(record.iv,record.rev), keys.key, record.bytes);
  const state = JSON.parse(new TextDecoder().decode(bytes));
  if (state.schema !== 1) throw Error('Unsupported practice data.');
  return state;
}
export function matches(current, previous) {
  return current?.rev === previous?.rev && (!current ||
    current.iv.every((v,i) => v === previous.iv[i]) && current.salt.every((v,i) => v === previous.salt[i]));
}
export function vault(previous, next) {
  return new Promise((resolve,reject) => {
    const request = globalThis.indexedDB.open('cz-private-study',1);
    request.onupgradeneeded = () => request.result.createObjectStore('profiles');
    request.onerror = request.onblocked = () => reject(Error('Practice storage unavailable.'));
    request.onsuccess = () => {
      const db = request.result;
      const writing = next !== undefined;
      const tx = db.transaction('profiles',writing ? 'readwrite' : 'readonly');
      const table = tx.objectStore('profiles');
      const read = table.get('personal');
      read.onsuccess = () => {
        if (!writing) return;
        if (!matches(read.result,previous)) { tx.abort(); return; }
        if (next === null) table.delete('personal');
        else table.put(next,'personal');
      };
      tx.oncomplete = () => { db.close(); resolve(writing ? next : read.result); };
      tx.onabort = () => { db.close(); reject(Error('Save failed or another window changed the profile. Reopen to retry.')); };
    };
  });
}
