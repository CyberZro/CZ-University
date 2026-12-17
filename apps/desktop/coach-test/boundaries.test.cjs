// Regression tripwires for the desktop boundary. These do not replace review
// of a packaged application, its webview or the behaviour of a real model.
const test=process.getBuiltinModule('node:test');
const assert=process.getBuiltinModule('node:assert/strict');
const fs=process.getBuiltinModule('node:fs');
const path=process.getBuiltinModule('node:path');
const desktop=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(desktop,file),'utf8');
const policy=source=>Object.fromEntries(source.split(';').filter(v=>v.trim()).map(rule=>{
  const [name,...values]=rule.trim().split(/\s+/);
  return [name,values];
}));

test('coach execution stays local in standalone and desktop policies',()=>{
  const settings=JSON.parse(read('src-tauri/tauri.conf.json'));
  const capability=JSON.parse(read('src-tauri/capabilities/default.json'));
  const security=settings.app.security;
  assert.equal(settings.app.withGlobalTauri,false);
  assert.deepEqual(security.capabilities,[capability.identifier]);
  assert.equal(capability.local,true);
  assert.deepEqual(capability.windows,['main']);
  assert.ok(!capability.remote);
  assert.deepEqual(capability.permissions,['core:default']);
  const html=read('public/coach/index.html');
  const isolated=policy(html.match(/Content-Security-Policy" content="([^"]+)"/i)[1]);
  const native=policy(security.csp);
  for (const p of [isolated,native]) {
    assert.deepEqual(p['script-src'],["'self'"]);
    assert.deepEqual(p['form-action'],["'none'"]);
    assert.deepEqual(p['object-src']??p['default-src'],["'none'"]);
    assert.deepEqual(p['frame-src']??p['default-src'],["'none'"]);
  }
  assert.deepEqual(isolated['connect-src'],["'none'"]);
  assert.deepEqual(native['connect-src'],['ipc://localhost']);
});

test('only one read-only native operation crosses the desktop study route',()=>{
  const route=read('src/app/screens/StudyCoach.tsx');
  assert.deepEqual([...route.matchAll(/client\.invoke\(([^)]+)\)/g)].map(m=>m[1]),["'calendar.list', { from, to }"]);
  assert.match(route,/events\.map\(\(\{ start, end \}\) => \(\{ start, end \}\)\)/);
  assert.ok(!route.includes('mountCoach(root, client'));
});

test('every bundled coach module resolves under the offline asset root',()=>{
  const root='public/coach/';
  const modules=fs.readdirSync(path.join(desktop,root)).filter(name=>name.endsWith('.mjs'));
  const visited=new Set();
  function visit(name) {
    if (visited.has(name)) return;
    visited.add(name);
    const src=read(root+name);
    assert.doesNotMatch(src,/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|eval|Function|localStorage|sessionStorage|innerHTML|outerHTML|insertAdjacentHTML|document\.write|import\s*\()\b/,name);
    assert.doesNotMatch(src,/https?:\/\/|@tauri-apps|__TAURI__|\.invoke\s*\(/,name);
    for (const [,file] of src.matchAll(/^import\s+.*?['"]([^'"]+)['"]/gm)) {
      assert.match(file,/^\.\/[\w-]+\.mjs$/);
      assert.ok(modules.includes(file.slice(2)),'Unbundled module '+file);
      visit(file.slice(2));
    }
  }
  visit('app.mjs');
  assert.deepEqual([...visited].sort(),modules.sort());
});
