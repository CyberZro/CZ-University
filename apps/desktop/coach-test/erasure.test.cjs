// Exercise the reviewed read-only predicates against synthetic SQLite rows.
// This checks the SQL contract. The native Rust suite owns locking and swapping.
const test=process.getBuiltinModule('node:test');
const assert=process.getBuiltinModule('node:assert/strict');
const { DatabaseSync }=process.getBuiltinModule('node:sqlite');
const { readFileSync }=process.getBuiltinModule('node:fs');
const { resolve }=process.getBuiltinModule('node:path');

const predicates=[
  "SELECT id, deletion_request_id, table_name, row_id, erased_at FROM deletion_tombstones",
  "SELECT EXISTS (SELECT 1 FROM deletion_tombstones WHERE id=?1 AND deletion_request_id=?2 AND table_name=?3 AND row_id=?4 AND erased_at=?5)",
  "SELECT EXISTS (SELECT 1 FROM notes WHERE id=?1 AND erased=1 AND body_markdown='' AND title='[REDACTED]')",
  "SELECT EXISTS (SELECT 1 FROM note_versions WHERE id=?1 AND erased=1 AND body_markdown='' AND title='[REDACTED]')",
  "SELECT EXISTS (SELECT 1 FROM attachments WHERE id=?1 AND erased=1 AND storage_ref='' AND original_filename='[REDACTED]')",
  "SELECT EXISTS (SELECT 1 FROM opt_in_reflections WHERE id=?1 AND erased=1 AND body='' AND energy_level IS NULL AND focus_level IS NULL)"
];
const guard=readFileSync(resolve(__dirname,'../../../crates/cz-storage/src/restore.rs'),'utf8')
  .replace(/\s+/g,' ');

test('live erasure identity must match in full, including request and timestamp',t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for (const sql of predicates) assert.ok(guard.includes(sql),'Review changed restore predicate: '+sql);
  db.exec("CREATE TABLE deletion_tombstones(id, deletion_request_id, table_name, row_id, erased_at)");
  const match=db.prepare(predicates[1]);
  const exists=()=>Object.values(match.get({'?1':'t1','?2':'d1','?3':'notes','?4':'n1','?5':123}))[0];
  assert.equal(exists(),0);
  db.exec("INSERT INTO deletion_tombstones VALUES ('t1','d1','notes','n1',123)");
  assert.equal(db.prepare(predicates[0]).all().length,1);
  assert.equal(exists(),1);
  for(const column of ['id','deletion_request_id','table_name','row_id','erased_at']) {
    db.exec('BEGIN');
    db.exec('UPDATE deletion_tombstones SET '+column+"='different'");
    assert.equal(exists(),0);
    db.exec('ROLLBACK');
  }
});

test('all four erasure predicates reject residual text, pointers and personal ratings',t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const cases=[
    ['notes',"title, body_markdown","'[REDACTED]', ''",["title='old'","body_markdown='old'"]],
    ['note_versions',"title, body_markdown","'[REDACTED]', ''",["title='old'","body_markdown='old'"]],
    ['attachments',"original_filename, storage_ref","'[REDACTED]', ''",["original_filename='old'","storage_ref='path'"]],
    ['opt_in_reflections',"body, energy_level, focus_level","'', NULL, NULL",["body='old'","energy_level=1","focus_level=1"]]
  ];
  for (const [index,[table,columns,values,changes]] of cases.entries()) {
    db.exec('CREATE TABLE '+table+'(id,erased,'+columns+')');
    const lookup=db.prepare(predicates[index+2]);
    const accepted=()=>Object.values(lookup.get({'?1':'r'}))[0];
    assert.equal(accepted(),0);
    db.exec("INSERT INTO "+table+" VALUES ('r',1,"+values+")");
    assert.equal(accepted(),1);
    for (const edit of ['erased=0',...changes]) {
      db.exec('BEGIN');
      db.exec('UPDATE '+table+' SET '+edit);
      assert.equal(accepted(),0);
      db.exec('ROLLBACK');
    }
  }
});
