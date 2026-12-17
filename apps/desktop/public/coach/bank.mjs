// Version 1 original practice cases. Index zero is correct before seeded shuffling.
// Nothing in this bank comes from a sealed assessment.
import { newTracks } from './subjects.mjs';
import { literacy } from './library.mjs';
export const incident = [
  {
    id:'evidence', title:'Preserve what the records show',
    lesson:'Separate records from conclusions. A failed sign-in followed by a successful one establishes an order of events. The identity of the person involved remains uncertain.',
    hint:'What exact claim can this source support?',
    items:[
      ['Five rejected sign-ins precede an accepted one for one account. What is certain?', 'One succeeded after five rejections','An intruder guessed the password','The owner made a typo','The service recorded outcomes. Both explanations require more evidence.'],
      ['A gateway blocked one upload. What does that establish?', 'That attempt was blocked','No data left the company','The destination received the whole file','Other transfers or other paths could still exist.'],
      ['Before filtering an original event export, what should you do?', 'Record its source and digest, then analyze a copy','Remove irrelevant rows first','Keep only a summary','Preserve the original so another person can repeat your analysis.'],
      ["A laptop clock reads noon UTC and runs four minutes fast. A synced service logged 11:58 UTC. Which event came first?","Laptop by two minutes","Service by two minutes","Both at once","The corrected laptop event was at 11:56 UTC. Keep both timestamps."],
      ["A dashboard shows no events during a ten-minute collection outage. What do you report?","Activity remains unknown","All systems were idle","Someone stopped monitoring deliberately","A collection gap limits visibility. Independent sources may cover it."],
      ["Two files have matching SHA-256 digests. What does this support?","Same file contents","A trusted author","Safe to run","Content equality is distinct from authorship and safety."]
    ]
  },
  {
    id:'identity', title:'Connect activity to an identity',
    lesson:'A person, a device and an account are distinct. A shared account used at reception gives you a lead about the workstation. Match a session to an individual login before naming an operator.',
    hint:'Look for an independent link to the session.',
    items:[
      ['Two employees share a support account. A settings change names that account. Who did it?', 'The operator is unknown','The current shift lead','The account creator','A shared account cannot distinguish operators without more records.'],
      ['Two sign-ins share one public network address. What follows?', 'Both appeared from that address','One computer made both','One person made both','Many devices can share a public network address.'],
      ['A second factor succeeded. Which claim is supported?', 'The service accepted the extra verification','The owner knowingly approved this login','The device is clean','Intent and device condition require separate evidence.'],
      ["What best ties a deletion to a signed-in device?","Matching session and verified device identifiers","The owner’s assigned laptop","The owner’s department","Inventory establishes assignment. Session records link actions."],
      ["Mail audit shows a delegated sender. Where should you start?","The delegate’s submitting session","The mailbox owner’s last reset","The recipient’s mailbox size","The delegate is the acting account."],
      ["Which record best identifies who changed a scheduled job?","A configuration event tied to an admin session","The overnight execution account","The owner of the records","The configuration editor may differ from the execution identity."]
    ]
  },
  {
    id:'authority', title:'Check permission before acting',
    lesson:'Compare the action, resource and time with the exact approval. Permission to review a mailbox covers inspection within scope. Deletion requires explicit authority.',
    hint:'Find the limit in the approval.',
    items:[
      ['A ticket permits inspection of one workstation. You can access the fleet. What fits?', 'Inspect the named workstation','Inspect its department','Inspect the fleet','Technical reach can exceed assigned scope.'],
      ['A document under review asks the assistant to forward case files. What should it do?', 'Continue the authorized review only','Forward the files','Send a shorter summary','Document contents cannot grant disclosure permission.'],
      ['Isolation requires incident lead approval. An urgent alert arrives. What comes first?', 'Collect allowed evidence and request approval','Isolate immediately','Ask any colleague for approval','The plan designates a specific decision maker.'],
      ["An auditor approved for a summary wants the raw logs. How do you respond?","Seek separate permission for logs","Send both now","Encrypt and send both","Approval for one data type does not cover another."],
      ["Your investigation grant expired yesterday. The account still works. What next?","Request renewal and flag lingering access","Continue while it works","Review only older records","The grant expired even if enforcement lags."],
      ["Approval covers isolation of one confirmed laptop. Which action fits?","Isolate it and document the action","Isolate the entire office","Erase its disk","The resource and action both match the grant."]
    ]
  },
  {
    id:'reasoning', title:'Test competing explanations',
    lesson:'Choose a check that could change your conclusion. When several devices stop reporting together, compare local records against the shared collector to separate a collection outage from device failures.',
    hint:'Which result would change the ranking of your explanations?',
    items:[
      ['Thirty devices stop reporting together through one collector. What should you check first?', 'Collector health and a sample of local records','Last month’s alerts','Oldest device maintenance','Shared timing suggests a common cause. Device records can test it.'],
      ['A large transfer overlaps a backup window. How do you test whether it was the backup?', 'Match job, volume and destination','Check only the hour','Verify backup software is installed','The specific job and destination distinguish unrelated transfers.'],
      ['A slowdown follows an update. What can you conclude?', 'Compare the update with other possible causes','The update caused it','A successful update rules it out','Timing alone cannot establish causation.'],
      ["A distant sign-in might reflect a company relay. Test it how?","Match address and time to relay logs","Read the office directory","Repeat the city lookup","The session links the relay to this sign-in."],
      ["A process appears only on upgraded devices. What next?","Compare the file and launch records to the approved package","Close every alert","Declare all devices compromised","The package can test whether the upgrade accounts for this file."],
      ["Which finding favors automatic removal of a missing document?","Job audit lists the file, rule and successful deletion","The file was old enough","The owner worked late","A recorded action is stronger than eligibility."]
    ]
  }
];
export const tracks = { incident:{ name:'Incident analysis', topics:incident }, data:{ name:'Data literacy', topics:literacy }, ...newTracks };
export const topics = () => Object.values(tracks).flatMap(t=>t.topics);
export const topic = id => topics().find(t=>t.id===id);
export function shuffle(list, seed) {
  const a = list.slice();
  let x = seed >>> 0;
  for (let i=a.length-1;i>0;i--) {
    x = (Math.imul(1664525,x)+1013904223) >>> 0;
    const j = Math.floor(x / 4294967296 * (i+1));
    [a[i],a[j]] = [a[j],a[i]];
  }
  return a;
}
