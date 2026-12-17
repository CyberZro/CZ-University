// BEGIN subjects.mjs
// Each topic starts with three diagnostic items, then three applied cases.
// Item fields are prompt, answer, two distractors and feedback.
export const newTracks = {
  ai: {
    name: 'AI evaluation',
    topics: [
      {
        id: 'aisplit',
        title: 'Keep a fair test set',
        lesson: 'Imagine a model that tags campus help tickets. Use training examples to fit it, validation examples to choose a version and a reserved test set to estimate performance. Decide what must be new in real use. If you need to handle new conversations, keep an entire thread on one side of each split.',
        hint: 'What information about the test cases could have reached the team before the final score?',
        items: [
          ['Which examples should guide a choice between two model settings?', 'Validation examples', 'Reserved test examples', 'Only examples the model memorized', 'Validation supports repeated design decisions. Picking the best test score makes the test part of development.'],
          ['Why reserve examples until the model design is fixed?', 'To estimate performance on unseen cases', 'To increase the training set size', 'To guarantee every future answer', 'A test estimates performance for comparable cases. Even a perfect score leaves uncertainty about new conditions.'],
          ['What is data leakage in an evaluation?', 'Using information unavailable when making a real prediction', 'Measuring how often predictions fail', 'Keeping a record of model versions', 'A ticket closure code might reveal its category. That code does not exist when a new ticket arrives.'],
          ['Your photo project has 12 crops per original image. You need to recognize new originals. How should you split them?', 'Keep all crops of each original together', 'Shuffle the crops independently', 'Place the sharpest crop of each image in the test set', 'Sibling crops share visual detail. A model could recognize a familiar scene even if the exact crop is new.'],
          ['You want to forecast next month’s room bookings. Which trial mirrors deployment?', 'Fit on earlier months and predict a later month', 'Randomly mix days from all months', 'Use the final booking total as an input', 'A chronological trial prevents later reservations from informing an earlier prediction. Features must also exist at forecast time.'],
          ['A team rewrites its prompt after every test failure. How can it get a fresh estimate?', 'Freeze the prompt and use a new reserved sample', 'Rename the old test set and rerun it', 'Discard cases the prompt still misses', 'The old cases now guide development. Renaming them keeps the same bias, while removing failures hides it.'],
        ],
      },
      {
        id: 'aimetrics',
        title: 'Measure the mistakes that matter',
        lesson: 'A model flags duplicate library records for review. Precision asks how many flags were correct. Recall asks how many actual duplicates were found. Count correct flags, false alarms and misses separately. A high overall score can hide a total failure on rare cases.',
        hint: 'Choose the denominator first. Is the question about all flags, all actual duplicates or all records?',
        items: [
          ['What does precision measure for a duplicate detector?', 'The share of flags that are true duplicates', 'The share of duplicates found', 'The share of all records reviewed', 'Precision starts with the flagged records. A false alarm increases that denominator without adding a correct flag.'],
          ['Which error directly reduces recall when the number of real duplicates is fixed?', 'Missing a real duplicate', 'Flagging an extra unique record', 'Reviewing an extra record manually', 'Recall divides duplicates found by all real duplicates. Extra false alarms alone lower precision.'],
          ['A detector labels every record unique. Only 1% are duplicates. What happens?', '99% accuracy and zero duplicate recall', '99% recall and 1% accuracy', 'Perfect precision and recall', 'It gets the common cases right and misses every duplicate. There are no positive predictions from which to estimate precision.'],
          ['Of 20 essays flagged for missing citations, reviewers confirm 15. What is flag precision?', '75%', '25%', '15%', 'Fifteen correct flags divided by 20 flags gives 75%. The other 25% are false alarms among the flags.'],
          ['A test collection contains 30 damaged scans. The model finds 24 and also flags 16 clean scans. What is recall?', '80%', '60%', '100%', 'It finds 24 of 30 damaged scans. The 16 clean scans affect precision, which is 24 of 40 flags, or 60%.'],
          ['Two models each find 40 of 50 mislabeled specimens. A raises 45 flags and B raises 80. Review time per flag is equal. Which saves time at the same recall?', 'A, with five false alarms', 'B, with 40 false alarms', 'Both require the same review time', 'Both reach 80% recall. A asks for 35 fewer reviews because it raises fewer false alarms.'],
        ],
      },
      {
        id: 'aiground',
        title: 'Check claims against sources',
        lesson: 'For a project assistant, split each answer into claims you can verify. Match each claim to a passage that supports its scope, date and conditions. Record what the source leaves open. A relevant document can still fail to support the answer.',
        hint: 'Read the proposed claim literally. Which word, date or condition goes beyond the passage?',
        items: [
          ['What makes a source useful evidence for a specific claim?', 'A passage supports the claim under the stated conditions', 'Its title shares a keyword', 'Its summary sounds confident', 'A shared keyword helps retrieval. To verify the claim, compare its meaning with the actual passage.'],
          ['A handbook omits weekend opening hours. What can an assistant conclude from that document alone?', 'Weekend hours are unspecified', 'The building closes every weekend', 'Weekday hours apply on weekends', 'Omission leaves both schedules possible. Report the gap and identify where to verify the hours.'],
          ['Why check each part of a multi-part answer?', 'One citation can support only some of its claims', 'Every sentence must cite a different document', 'Shorter sentences are always accurate', 'One paragraph may prove a deadline while saying nothing about the fee. Check both claims independently.'],
          ['The studio guide says “Members may reserve a desk for up to two hours.” Which answer preserves the rule?', 'Members can book a desk for at most two hours', 'Everyone can reserve a desk for two hours', 'Members must book exactly two hours', '“Everyone” expands eligibility. “Exactly” turns a maximum into a required duration.'],
          ['A calendar lists a demo on May 9. An undated flyer says May 12. No version order is available. What should the project bot do?', 'Show the conflict and request confirmation', 'Prefer the later event date automatically', 'Present both as separate demos', 'An event date does not establish publication order. Two conflicting dates alone do not establish two events.'],
          ['A report says 18 of 24 volunteers finished a workshop. A draft claims “75% of students passed.” What edit is supported?', '75% of volunteers finished the workshop', '75% of students attended the workshop', '18 volunteers passed an exam', 'The arithmetic is valid, but the group and outcome changed. Finishing a workshop gives no exam result.'],
        ],
      },
      {
        id: 'aidrift',
        title: 'Monitor changing inputs',
        lesson: 'A captioning model may work well on lectures and struggle with group discussions. Track the mix of inputs and the error rate within each group. When the total changes, check whether the mix shifted, performance changed within groups or both. Keep reviewed examples for comparison.',
        hint: 'Compare the same kind of input across time, then look at how much each group contributes to the total.',
        items: [
          ['Which observation directly shows a change in the input mix?', 'Group recordings rise from 10% to 40% of uploads', 'A model file gets smaller', 'A reviewer changes shifts', 'The share of recordings changed. You still need quality measurements to learn whether the change matters.'],
          ['What can a shift in input types establish by itself?', 'The model now sees a different mix of cases', 'The model now makes more errors', 'The model needs immediate retraining', 'New cases can be easier or harder. Use reviewed examples before drawing a conclusion about accuracy.'],
          ['Why report the number of cases beside each group’s error rate?', 'A few cases can make a rate unstable', 'Equal group sizes guarantee fair labels', 'More samples always reduce the error rate', 'One error in two cases gives 50%. That estimate is far less precise than 500 errors in 1,000 comparable cases.'],
          ['Scans fail 20% of the time and typed pages fail 2%. Both rates stay fixed as scans rise from 10% to 50% of pages. What happens to overall failures?', 'The rate rises from 3.8% to 11%', 'The rate stays at 3.8%', 'The rate falls to 2%', 'Weight each error rate by its share of pages. More scans raise the total even when both group rates stay fixed.'],
          ['A new subtitle release improves the overall score but worsens captions for seminars. What should the review include?', 'Compare both releases on the same labeled seminar clips', 'Publish only the overall score', 'Compare new seminars with old lectures', 'A paired comparison holds the clips constant. Comparing different formats would mix the release effect with input difficulty.'],
          ['A feedback button shows fewer complaints after moving into a menu. How should you check whether answers improved?', 'Have reviewers score comparable random samples from both periods', 'Count the lower complaint total as proof', 'Review only answers that drew a complaint', 'Fewer users may find the button. An independent sample includes silent failures as well as reported ones.'],
        ],
      },
    ],
  },
  systems: {
    name: 'Systems reliability',
    topics: [
      {
        id: 'sysqueue',
        title: 'Find a bottleneck',
        lesson: 'Follow a project submission through upload, conversion and review. Each stage has a sustainable completion rate. In a simple pipeline where each job visits every stage once, the slowest stage limits throughput. A queue absorbs a burst, but a sustained excess of arrivals creates a growing backlog.',
        hint: 'Use the same time unit throughout. Count arrivals and completions over the same interval.',
        items: [
          ['Which measure describes throughput?', 'Jobs completed per minute', 'Seconds spent on one job', 'Jobs waiting right now', 'Throughput counts completions over time. A waiting count measures backlog and a duration measures latency.'],
          ['A queue receives more jobs than it finishes every minute. No jobs leave by other means. What follows?', 'The backlog grows', 'The backlog stays fixed', 'Each job takes less time', 'Every extra arrival remains in the queue or in service. Faster processing would need a separate explanation.'],
          ['What can a larger queue do without changing processing capacity?', 'Hold more jobs during a short burst', 'Increase sustained completion rate', 'Guarantee shorter waits', 'More space can delay overflow. If demand stays above capacity, a larger queue also fills eventually.'],
          ['A poster pipeline accepts 90 files per hour, converts 30 and publishes 60 at capacity. Every file needs all stages. What limits sustained output?', 'Conversion at 30 per hour', 'Publishing at 60 per hour', 'Intake at 90 per hour', 'Publishing has spare capacity because conversion can supply only 30 files per hour.'],
          ['A busy print queue starts with 12 waiting jobs. Over four minutes, 36 arrive and 24 leave the queue for printing. How many are waiting?', '24 jobs', '12 jobs', '48 jobs', 'Start with 12, add 36 and subtract 24. The difference between arrivals and departures alone gives only the change.'],
          ['After a burst, 60 requests remain. New work arrives at 10 per minute and workers finish 15 per minute. At steady rates, when will the backlog clear?', '12 minutes', '4 minutes', '6 minutes', 'Only five completions per minute reduce the backlog. Four minutes assumes all new arrivals stop.'],
        ],
      },
      {
        id: 'sysretry',
        title: 'Make retries safe',
        lesson: 'A submission service can save a file and lose its reply. A client timeout then leaves the outcome unknown. Give each intended submission a stable operation ID. Have the service record that ID and the effect together, reject conflicting reuse and return the recorded result on a matching retry.',
        hint: 'Imagine the first request succeeded but its response never arrived. What would the second request change?',
        items: [
          ['What does a client timeout tell you about a save operation?', 'The client did not receive a result in time', 'The server discarded every change', 'The server definitely saved the file', 'The request or the response may have been delayed. A status lookup can distinguish outcomes if the service records them.'],
          ['Which operation is idempotent when repeated with no other changes?', 'Set the title to “Draft”', 'Append “Draft” to the title', 'Increase the revision count by one', 'Setting the same title leaves the same final value. Appending and incrementing add another effect each time.'],
          ['What should an operation ID identify?', 'One intended action across all its attempts', 'Every action by the same person', 'Each network attempt independently', 'A per-attempt ID hides duplicates. A per-person ID can merge separate legitimate actions.'],
          ['A seat booking times out. The service supports safe retries by booking ID. What should the client send?', 'The same booking details and ID', 'The same details with a fresh ID', 'A second booking under a different name', 'A fresh ID represents another booking. The original ID lets the service return the existing reservation if it succeeded.'],
          ['Two workers check for a missing request ID at the same time. Both then award a point. Which design closes the gap?', 'Enforce a unique ID and award the point in the same transaction', 'Check twice before writing', 'Wait a random delay before checking', 'A delay may reduce collisions but cannot rule them out. An atomic transaction lets only the winning insert award a point.'],
          ['A client repeats a saved order ID with a different item count. How should a duplicate handler respond?', 'Reject the conflict and leave the original order intact', 'Silently return the original receipt as success', 'Create a second order automatically', 'Reusing an ID with changed details is ambiguous. Compare the saved request with the new one before returning a prior result.'],
        ],
      },
      {
        id: 'sysbudget',
        title: 'Set a reliability target',
        lesson: 'Define a good event from a user’s point of view. A project might require 99% of valid uploads to finish within five seconds over seven days. The remaining 1% is the error budget. Define eligible attempts, the time window and how failures count before reading the results.',
        hint: 'Write down the eligible total and the good-event rule. Each eligible event can use at most one unit of the budget.',
        items: [
          ['Which target specifies a measurable user outcome and time window?', '99% of valid saves finish within two seconds over 30 days', 'Save operations should feel fast', 'Keep average CPU usage low', 'The target names eligible events, a success condition, a percentage and a window. CPU usage can help diagnose a miss.'],
          ['For a 98% good-event target, what fraction of eligible events may be bad?', '2%', '98%', '0.2%', 'Subtract the target from 100%. The budget counts all eligible events that miss the rule.'],
          ['A target requires a successful response within three seconds. Which event meets it?', 'A successful response in two seconds', 'An error in one second', 'A successful response in four seconds', 'Speed and success both matter here. Fast errors still fail the user.'],
          ['A weekly report has 2,000 valid attempts and a 99.5% target. How many bad attempts fit the budget?', '10', '100', '1,990', 'The allowed fraction is 0.005. Multiplying by 2,000 gives 10 bad attempts or 1,990 required good ones.'],
          ['A dashboard records 14 errors and nine slow events. Four events are both. How many distinct events miss a fast-success target?', '19', '23', '27', 'Add the two counts and subtract the four shared events once. Counting them twice would exaggerate the impact.'],
          ['A fixed review period has a budget of 40 misses. The team has counted 32. A planned change would add 12 more. What is the projected outcome?', 'Four misses over budget', 'Eight misses under budget', 'Twelve misses over budget', 'The projection is 44 against 40 allowed. Eight is the remaining budget before the proposed change.'],
        ],
      },
      {
        id: 'sysrestore',
        title: 'Prove a recovery plan',
        lesson: 'For a class archive, define how long readers can wait for service and how much recent work they can afford to lose. These are the recovery time objective (RTO) and recovery point objective (RPO). Rehearse in an isolated copy, time the full restoration and verify that readers can open the expected records.',
        hint: 'Measure downtime forward from the interruption. Measure missing history backward from the interruption to the last recoverable point.',
        items: [
          ['Which question defines a recovery time objective?', 'How long can the service stay unavailable?', 'How much recent history may be lost?', 'How large is the backup file?', 'RTO sets a time limit for restoring service. Backup size can influence the duration but does not define the target.'],
          ['Which statement describes a recovery point objective?', 'Lose at most 15 minutes of recent updates', 'Resume service within 15 minutes', 'Run the restore script for 15 minutes', 'RPO limits the age of the recoverable data at the interruption. Time spent restoring concerns RTO.'],
          ['What gives direct evidence that an archive can be recovered?', 'Restore a separate copy and open sample records', 'Read a successful backup notification', 'Count stored archive files', 'A completed backup can omit required data. A recovery drill checks whether the restored application can actually use it.'],
          ['Editing stops at 10:00. The newest recoverable state is 09:40. The project allows 15 minutes of data loss. How did it perform?', 'It missed the target by five minutes', 'It met the target with five minutes spare', 'It missed the target by 20 minutes', 'The gap is 20 minutes. Only five of those minutes exceed the 15-minute allowance.'],
          ['A service stops at 14:00. Files return at 14:18, but readers can open them only at 14:33. The service target is 30 minutes. What happened?', 'It missed by three minutes', 'It met the target in 18 minutes', 'It met the target in 15 minutes', 'The user-visible recovery took 33 minutes. File restoration was an intermediate milestone.'],
          ['A restored gallery lists every image title but shows blank thumbnails. What should the drill team do next?', 'Verify media files and their links in the isolated copy', 'Declare recovery complete from the row count', 'Replace the working gallery with the test copy', 'Titles may live in a database while images live elsewhere. Check that dependency before declaring success or changing the live system.'],
        ],
      },
    ],
  },
}

export const newChallenges = {
  aisplit: [
    ['A student team builds a bird-call classifier from short clips cut out of longer recordings. Design a split that tests new recording sessions and explain one misleading alternative.', 'Group all clips by session before splitting. Use separate sessions for tuning and final testing. A random clip split can leak shared background sounds.'],
    ['A timetable assistant was tuned on every example in last term’s test report. Sketch a fair comparison with a new version.', 'Freeze both versions, reserve fresh representative questions, apply the same scoring rule to both and keep the old report for development.'],
  ],
  aimetrics: [
    ['A catalog checker raises 50 flags. Reviewers confirm 35 and discover five additional errors outside the flags. Compute precision and recall. What does each tell the team?', 'Precision is 35/50 or 70% of flags confirmed. Recall is 35/(35 + 5) or 87.5% of real errors caught. The denominators refer to different groups.'],
    ['A project can review 25 marked pages per day. Model A flags 20 with 16 correct. Model B flags 40 with 24 correct. Which fits without filtering, and what information is missing for recall?', 'Only A fits the review limit. B finds more correct pages overall, but exceeds capacity. Recall requires the total number of actual problem pages, including unflagged ones.'],
  ],
  aiground: [
    ['A course note says “Two optional labs run in June.” A generated checklist says “Complete both labs by June 30 for credit.” Rewrite it and identify unsupported claims.', 'Keep the two optional June labs. The note establishes no completion requirement, credit arrangement or deadline.'],
    ['Your project bot cites a 2023 fee table for a question about this year’s materials. Draft a useful response and name the evidence needed to finish it.', 'Identify the table as historical, leave the current fee unresolved and seek the current fee schedule for the same materials and program.'],
  ],
  aidrift: [
    ['A note sorter starts receiving handwritten notes. Design a weekly report that can distinguish a change in workload from a drop in performance.', 'Track counts and shares by input type, label representative samples and compare within-type errors over time. Establish a baseline for the new type before claiming a trend.'],
    ['A translation checker reports one error in four short texts and 20 in 200 long texts. Explain what you can conclude and propose a follow-up.', 'Observed rates are 25% and 10%. Four short texts give a fragile estimate. Review more randomly sampled texts with the same rubric before concluding short texts are consistently harder.'],
  ],
  sysqueue: [
    ['A video club uploads 14 clips per hour. One converter finishes eight per hour. Starting empty, predict the backlog after three hours and evaluate adding an identical converter.', 'At steady rates 18 clips accumulate. Two independent converters can finish 16 per hour, leaving two per hour to drain the backlog if no other stage limits output.'],
    ['An editor doubles the number of file readers, but exports per hour stay flat. Design a measurement to locate the limiting stage.', 'Measure arrivals, completions and waiting jobs at each stage over the same busy period. Look for a growing upstream queue and a downstream stage running at capacity.'],
  ],
  sysretry: [
    ['A volunteer sign-up saves successfully, then loses its confirmation. Sketch the response to a retry and a test that proves the volunteer appears only once.', 'Repeat the original operation ID and details. Return the saved confirmation, verify one registration and test concurrent retries as well as the lost response.'],
    ['A student intentionally submits two identical print orders and retries the first once. Assign operation IDs and predict the final order count.', 'Give the first order and its retry the same ID. Give the second order a new ID. Expect two orders because matching content alone does not identify intent.'],
  ],
  sysbudget: [
    ['A team promises 99% of 5,000 valid searches will succeed in under one second. It sees 35 errors and 20 slow successes. Assess the target.', 'The budget is 50 misses. Errors and slow successes are disjoint, so 55 misses exceed the budget by five. The good-event rate is 98.9%.'],
    ['A project measures only completed downloads and drops timeouts from its report. Define a user-facing target that fixes this blind spot.', 'Specify a percentage and window, include all eligible download attempts in the denominator and count only successful completions within the chosen limit as good. Timeouts count as misses.'],
  ],
  sysrestore: [
    ['A catalog stops at 09:00 and returns at 09:25 with data through 08:50. The team allows 30 minutes of downtime and five minutes of lost work. Score both targets.', 'The 25-minute recovery meets RTO with five minutes spare. The ten-minute data gap misses RPO by five minutes.'],
    ['Plan an isolated recovery exercise for a journal containing articles, photos and captions. What evidence would you retain before declaring it usable?', 'Restore separate copies of text and media, verify linked examples and recent entries, record the recoverable timestamp and time until readers can use the journal, then compare both with targets.'],
  ],
}
// END subjects.mjs
