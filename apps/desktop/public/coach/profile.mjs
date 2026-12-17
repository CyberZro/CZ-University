import { decode, derive } from './vault.mjs';
import { backupStatus, exportProfile, importProfile } from './recovery.mjs';
import { h, p, section, title, field, input, btn } from './ui.mjs';

export async function replacementKey(record,current,next,confirmation) {
  if (!record || !current || next!==confirmation || current===next)
    throw Error('Confirm a new passphrase that differs from the current one.');
  try { await decode(await derive(current,record.salt),record); }
  catch { throw Error('Could not verify your current passphrase. Nothing changed.'); }
  return derive(next);
}

export function profileTools(s,run,getKeys,rotate) {
  const file=h('input',{type:'file',accept:'.czstudy'});
  const secret=input('password','',{autocomplete:'off',maxlength:256});
  const previous=input('password','',{autocomplete:'off',maxlength:256});
  const next=input('password','',{autocomplete:'new-password',maxlength:256});
  const repeat=input('password','',{autocomplete:'new-password',maxlength:256});
  const info=h('div',{role:'status'});
  const confirmation=h('div',{role:'status'});
  const stats=backupStatus(s);
  const changed=()=>info.replaceChildren();
  file.addEventListener('change',changed);
  secret.addEventListener('input',changed);
  return [
    section(title('Encrypted practice backup'),
      p('Includes your goals, notes, recall cards, sessions and portfolio. Personal check-in ratings are excluded. Deleting a profile does not erase old copies.'),
      p(Math.ceil(stats.bytes/1024)+' KiB of 8 MiB · '+stats.archives+' of 256 archived plans'),
      stats.nearLimit && p('You’re near a backup limit. Save and verify a copy now. Exports also support up to 20,000 entries per history.'),
      btn('Save encrypted backup',()=>run(async()=>exportProfile(getKeys(),s))),
      h('details',{},h('summary',{},'Check a backup without restoring it'),
        p('This decrypts and validates your file in memory. Your profile stays unchanged.'),
        field('Backup to check',file),field('Passphrase for this backup',secret),
        btn('Verify backup',()=>run(async()=>{
          info.replaceChildren();
          const restored=await importProfile(file.files?.[0],secret.value);
          secret.value='';
          const {sessions,archives,plan}=restored.state;
          info.replaceChildren(p('Backup verified · '+sessions.length+' current sessions · '+(archives?.length??0)+' archived plans.'),
            p(plan?'Plan starts '+plan.start+'.':'No accepted plan in this backup.'));
        })),info)),
    h('details',{},h('summary',{},'Change private passphrase'),
      p('This protects the current profile with a fresh key. Previous backup files still need the passphrase used at export.'),
      field('Current passphrase',previous),field('New passphrase · 12–256 characters',next),
      field('Repeat new passphrase',repeat),
      btn('Change passphrase',()=>run(async()=>{
        confirmation.replaceChildren();
        await rotate(previous.value,next.value,repeat.value);
        previous.value=next.value=repeat.value='';
        confirmation.replaceChildren(p('Passphrase changed. Save and verify a new encrypted backup.'));
      })),confirmation)
  ];
}
