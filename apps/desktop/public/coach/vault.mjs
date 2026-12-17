// One encrypted practice profile per origin. No course data or IPC credentials.
const enc = new TextEncoder();
const random = n => crypto.getRandomValues(new Uint8Array(n));
export async function derive(password, salt = random(16)) {
  if (typeof password!=='string' || password.length<12 || password.length>256)
    throw Error('Use a passphrase of 12–256 characters.');
  if (!(salt instanceof Uint8Array) || salt.length!==16) throw Error('Invalid practice profile.');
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
  return { salt:keys.salt.slice(), iv, bytes, rev };
}
export async function decode(keys, record) {
  if (!validRecord(record,true) || !equal(record.salt,keys.salt)) throw Error('Invalid practice profile.');
  const bytes = await crypto.subtle.decrypt(config(record.iv,record.rev), keys.key, record.bytes);
  const state = JSON.parse(new TextDecoder().decode(bytes));
  if (state.schema !== 1) throw Error('Unsupported practice data.');
  return state;
}
function validRecord(r, includeBackup=false) {
  return !!r && ((Number.isSafeInteger(r.rev) && r.rev>0) || (includeBackup && r.rev==='CZ-STUDY-1')) &&
    r.salt instanceof Uint8Array && r.salt.length===16 &&
    r.iv instanceof Uint8Array && r.iv.length===12 &&
    (r.bytes instanceof ArrayBuffer || r.bytes instanceof Uint8Array) && r.bytes.byteLength>=16;
}
function equal(a,b) {
  if (a.byteLength!==b.byteLength) return false;
  const other=b instanceof Uint8Array?b:new Uint8Array(b);
  return (a instanceof Uint8Array?a:new Uint8Array(a)).every((v,i)=>v===other[i]);
}
export function matches(current,previous) {
  if (current===undefined || previous===undefined) return current===previous;
  return validRecord(current) && validRecord(previous) && current.rev===previous.rev &&
    equal(current.iv,previous.iv) && equal(current.salt,previous.salt) && equal(current.bytes,previous.bytes);
}
const conflict='Save failed or another window changed the profile. Reopen to retry.';
const unavailable='Private storage unavailable. Close other windows, check space and retry.';
export function vault(previous,next) {
  return new Promise((resolve,reject)=>{
    const writing=next!==undefined;
    if (writing && next!==null && (!validRecord(next) || next.rev!==(previous?.rev??0)+1))
      return reject(Error('Invalid practice revision.'));
    let stopped=false, request, db;
    function fail(message=unavailable) {
      if (stopped) return;
      stopped=true;
      db?.close();
      reject(Error(message));
    }
    try { request=globalThis.indexedDB.open('cz-private-study',1); }
    catch { fail(); return; }
    request.onupgradeneeded=()=>{
      if (stopped) { request.transaction?.abort(); return; }
      request.result.createObjectStore('profiles');
    };
    request.onerror=request.onblocked=()=>fail();
    request.onsuccess=()=>{
      db=request.result;
      if (stopped) { db.close(); return; }
      let tx;
      try {
        tx=db.transaction('profiles',writing?'readwrite':'readonly');
        tx.onabort=()=>fail(tx.error?.name==='QuotaExceededError'?unavailable:conflict);
        const table=tx.objectStore('profiles');
        const read=table.get('personal');
        read.onsuccess=()=>{
          if (stopped || !writing) return;
          try {
            if (!matches(read.result,previous)) { tx.abort(); return; }
            if (next===null) table.delete('personal');
            else table.put(next,'personal');
          } catch {
            fail();
            try { tx.abort(); } catch { /* already closed */ }
          }
        };
        tx.oncomplete=()=>{
          if (stopped) return;
          if (!writing && read.result!==undefined && !validRecord(read.result)) {
            fail('The saved profile is damaged. Keep this data and test a backup in another profile.');
            return;
          }
          stopped=true;
          db.close();
          resolve(writing?next:read.result);
        };
      } catch { fail(); }
    };
  });
}
