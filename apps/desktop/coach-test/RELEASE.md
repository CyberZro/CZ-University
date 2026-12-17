# Personal study release checks

**Decision — hold for native and user acceptance.** A passing frontend build is one part of release evidence. Keep course records and personal practice distinct. No automatic deployment or publication is configured by this change.

For each candidate record the commit, build identifier, OS and WebKit versions, reviewer, date, result, sanitized evidence and outstanding issue. Record an unavailable test as unverified. Stop release on a failing check. Avoid learner data, credentials and live course records in all technical test fixtures.

| Area | Required evidence |
|---|---|
| Reproducibility | Clean checkout, lockfile-based frontend build, Rust format, lint, locked tests, desktop shell checks, dependency review, inventory checks and SBOM from the existing manual workflow |
| Storage | Confirm encrypted profile restart, interrupted or concurrent write, wrong password, modified backup rejection, empty-store restore, date rollover and rating deletion. Verify no raw values enter logs, crash details or screenshots |
| Course restore | Restore a valid current snapshot on a disposable database. Reject an older snapshot missing a live tombstone and a row with residual content. Verify the original database and attachments survive rejection. Reconcile an unavailable live ledger independently |
| Desktop | Exercise the packaged app on the target Linux host with WebKitGTK. Confirm asset loading, isolated practice origin, upgrade persistence, download and import dialogs, route locking and course time reads. Exercise unavailable IPC, offline restart, disk full and corrupt storage |
| Accessibility | Keyboard-only onboarding through completion, focus recovery on errors, screen reader labels and dynamic announcements, 200% zoom, narrow layout, forced colors, reduced motion and each supported skin |
| Calendar | Gap, repeated hour, travel, leap day, device clock changes, reserve exhaustion, movement after conflicts and end of plan with a remaining balance. Compare every move with its original commitment |
| AI | With the model absent, all core steps work. With an approved local model, independently rate factual accuracy, source support, latency and fallback rates on all 16 lessons. Verify cancellation, misleading paraphrases, ambiguous requests and isolation from notes, grades and actions |
| Content | Instructor review of correct options, explanations, transfer rubrics, equivalent difficulty and accessibility across tracks. Ensure repeats do not inflate first-attempt performance |
| Outcomes | Run a consented pilot with a baseline, delayed unseen cases and follow-up. Report participation, attrition, self-assessment bias, assistance, confidence calibration, time burden and uncertainty separately from simulation outcomes |
| Distribution | Verify signed installer and checksum, clean install, upgrade, offline launch, uninstall behavior and rollback to the prior trusted build with an independently verified backup. Obtain a release decision and publish only on authorization |

## What the automated checks establish

- The coach suite uses synthetic records and real WebCrypto. Its SQLite tests verify that the read-only predicates in the native source reject missing tombstones, identity mismatches, retained file pointers, lingering free text and retained rating values. The native tests must still prove lock, quarantine and swap behavior.
- The browser walkthrough checks a compiled desktop route and a standalone session with all nonlocal requests blocked. It covers profile creation, keyboard focus, interrupted setup, partial recovery, teaching, note preview, rehearsal, portfolio evidence, backup rejection, restoration, profile deletion and unavailable calendar handling. It also exercises cross-window locking, passphrase changes, backup inspection, card creation and deletion, forced colors, a draft surviving rating expiration, and recovery after a simulated storage denial. The bundled webview must be tested separately.
- Mocked language-model contracts cover consent, allowed input, response restrictions, cancellation, timeout and fallback. Model availability and answer quality require evaluation on the intended device.

The automated boundary checks inspect desktop policy, read-only calendar routing and local module resolution. They exercise a narrow set of known regressions. They cannot prove a packaged app has no unexpected network or filesystem access.

## Recovery drill

1. In a disposable profile, create a plan, leave one case open, save a note, enter a rating and export. Record only synthetic identifiers and expected counts.
2. Restore into an empty origin. Confirm the plan, case, notes, hours and portfolio. Verify the absence of ratings and the reset of optional consent. Repeat with a wrong passphrase and a modified copy, confirming no installation.
3. In a separate disposable course database create and verify a snapshot, erase a synthetic note, then attempt a stale restore. Confirm refusal before quarantine and verify the current database is intact. Repeat with a post-erasure snapshot and inspect all attachment and tombstone references.
4. If any check fails, preserve a sanitized failure report and keep the prior trusted release. Revert the feature commits on a review branch if needed. Code rollback does not remove local profiles or exported copies.

## Remaining boundaries

The personal profile is protected in web storage. A transactional, audited native profile store and joint encrypted course backup have not been implemented. Native snapshot files still need volume encryption. Old exports and lost live ledgers require separate handling. No native generative runtime, automatic off-device notifications, certification claim or signed package is provided here.
