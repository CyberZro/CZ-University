# CZ University personal study coach

Open **Mission Control → Open private study coach** or follow the private study links in Daily Classroom, Calendar or Settings / Recovery. Desktop study uses the selected theme. The standalone page in the built assets uses the CyberZro dark palette. Leaving the desktop route locks the profile. This is a single-learner pilot. Formal course records, grades and sealed assessments remain separate.

## The study loop

1. Create a passphrase of at least 12 characters. Choose Incident analysis, Data literacy, AI evaluation or Systems reliability. Specify a goal, weekdays, start date, time zone and one 5–180 minute window. The plan must fit between 06:00 and 22:00 local time. Every fifth available window stays free for recovery.
2. Answer 12 questions. A skipped item and an uncertain response carry different information. The planner uses all four topic profiles to choose the initial order. Review capacity, shortfall against a 480-hour reference, the first five blocks and dated milestones before accepting. You can edit the schedule without losing answers for the same subject.
3. Set your coaching style and optional reminders. Four voluntary check-ins cover mental focus, physical energy, emotional capacity and subject confidence. A 1 or 2 on a capacity measure can suggest rest or a cap of 10 or 35 minutes. Confidence changes the cue. It never grants credit or predicts correctness. Time suggestions are editable.
4. Today explains the recommendation, shows your next checkpoint and offers a worked example. Surprise cases are off by default. When enabled, they sample eligible topics at block start from 08:00 through 19:59. One offer per block, two per day, 20-minute cooldown. The daily review budget is 15 minutes, three per opened case with at least five minutes left for the lesson. The learner reports actual time. A canceled block preserves the last check-in.
5. Review shows placement feedback, practice history, prediction and help status, disputed results, and a four-item rehearsal using previously exposed material. Reviews move through 1, 3, 7, 21 and 60 day intervals. A confident miss moves forward, with week-old backlog protected. Exposure history survives plan changes. Repeats and assisted answers stay separate from new unaided evidence.
6. Mentor shows the public lesson, provides an optional topic match and lets the learner correct a simulated student's mistake. The role swap uses known placement material. A text or Markdown excerpt must be short, previewed and saved explicitly. It is rendered as literal text. Only notes selected for this request may influence the local matcher.
7. Weekly compares planned and recovered work, confident errors and first attempts. Submit a practical response before seeing its criteria. Each case requires a separate qualifying session of at least five minutes and at least 24 hours after both that session and any prior submission on the topic. Self-reviews and project evidence are personal records. They do not certify competence.

| Horizon | Milestones |
|---|---|
| 30 days | Explain a principle and apply it to a new case |
| 60 days | Identify the deciding fact, compare answers and write a decision |
| 90 days | Reconstruct, repair, defend and hand off a decision |
| 180 days | Build a case study and revise it after feedback |
| One year | Integrate topics, revisit a past decision and present a capstone |

The one-year end is the local anniversary, with February 28 used for a February 29 start in a common year. The end is exclusive. The four tracks have 16 topics, 48 placement questions, 48 practice variants and 32 practical checks combined. Long plans reuse material. The original curriculum manifests and sealed exams are untouched.

## Turning notes into recall cards

Save a topic note in Mentor. In Review, open **Create a card from a saved note**, choose a topic, and write a question and answer. You can copy the note into the answer before saving. Study the card from memory before revealing the answer. **Again** puts it back tomorrow. **Recalled** uses intervals of 3, 7, 14, 30 and 60 local days. A changed card returns to today's queue. The limit is 40 cards per active plan.

These self-ratings never affect grades or the independent practice statistics. A card is a separate copy of its text. Editing the original note leaves the copy intact. Erasing the note removes its linked cards. Archiving a plan removes both. Old backup files keep their own copies.

Weekly’s confidence replay compares average predictions with accuracy on the **same** first-attempt answers. It excludes hints, repeats, disputed cases and unanswered confidence prompts. The four voluntary personal ratings do not enter this calculation.

## Calendar and privacy

The desktop can opt in to reading occupied course times through the existing typed calendar operation. Only start and end timestamps enter the coach. The accepted plan stores excluded dates. Checks repeat on acceptance, session start and accepted moves. An unavailable connected calendar blocks those actions until retry or explicit disconnection. A read is a snapshot. No native reservation is written and external calendars are never queried.

Calendar keeps original commitments, skipped or unconfirmed time and accepted moves visible. Record outside minutes for past windows. Move only the remaining balance to a free reserve after reviewing it. No extension or piling missed minutes onto the next day. Today checks reminders while visible. An optional ICS download contains future study times with a generic title and no alerts. Importing it elsewhere can share those times and does not enable synchronization.

The private profile occupies one IndexedDB record per origin. Each write uses a fresh 12-byte AES-GCM IV, revision-bound additional data, a random 16-byte salt per profile and a non-extractable key derived by PBKDF2-SHA256 with 600,000 iterations. Concurrent changes abort a stale transaction. Reopen before retrying. Only the latest personal ratings are retained. They expire logically after 48 hours and are cleared on subsequent use. Archiving clears personal topic notes, cards and ratings but preserves evidence and exposure history. Deletion is logical. An unlocked device, compromised origin or rollback of the entire store remains a risk.

### Recovery

Use Privacy → Save encrypted backup. The versioned .czstudy file includes private notes, active recall cards, archived plans, project work and practical answers. It omits personal check-in ratings. Keep it secure and delete old copies separately. It can restore previously deleted content. There is no password reset.

Use **Check a backup without restoring it** to verify its passphrase, authentication tag, plan structure, history and scheduling invariants without installing it. The active profile stays in place. Backups support up to 8 MiB, 256 archived plans and 20,000 entries per history. Privacy warns when a limit is close. No record is discarded automatically to make a backup fit.

**Change private passphrase** verifies the current passphrase and commits a replacement with a fresh key and salt. Save and verify a new backup afterward. Existing files still need their previous passphrase. Other open views on the same origin lock after a passphrase change or deletion when browser messaging is available. A stale window cannot overwrite a changed record.

Restore only to an empty profile with the original passphrase. A wrong password, invalid authentication tag, inconsistent plan or file over 8 MiB fails before installation. A concurrent profile creation aborts installation. Optional AI, calendar access, surprises and reminders need a new decision after restore. Back up and test recovery in a separate empty profile before clearing a device.

Course SQLite backups do **not** include this profile. Keep course snapshots and attachments on an encrypted volume. The native guard compares a locked live ledger with the verified candidate before a swap. With no readable live ledger, later deletions require independent reconciliation. See [the restore runbook](../../../docs/runbooks/backup-restore.md).

### Model boundaries

The opt-in local multinomial naive Bayes matcher uses a small topical vocabulary alongside lesson text. It returns a lesson ID or abstains. The fixed regression set covers two questions per topic, synonyms, ambiguous unrelated questions, model-off behavior and mocked model failures. Results reflect these authored examples only. The separate optional generative panel requires an installed browser LanguageModel reporting available and an explicit click for each request. It sends only the public lesson, title and hint, accepts one bounded sentence, shows its source and labels it unverified. Strict filters can reject useful responses. A local model can still produce misleading text. Unavailable support, timeouts, cancellations and invalid responses leave the worked example usable. No API key, HTTP endpoint, model fetch, agent tool authority, official mutation or remote reminder is added. The browser adapter does not connect to a local llama.cpp server.

## Verification and release

From the desktop package, the ordinary test command includes the coach Node suite before Vitest. Use a clean pinned install. Run typecheck, lint, tests and the production frontend build. The optional browser test requires Python Playwright and a trusted installed Chromium. Set CHROMIUM_PATH to its executable if needed. After building, run `python3 -I coach-test/browser_check.py`. It uses a temporary profile, synthetic data, a fixed clock, intercepted local assets and locally ignored screenshots. It fails on unexpected network requests, missing assets and unhandled page exceptions.

The 12-week simulation covers calendar arithmetic, time conservation, exposure labels and review budgets. It cannot measure retention. See [release checks](RELEASE.md) before any deployment.
