import { newChallenges } from './subjects.mjs';

export const literacy = [
  {
    id:'rates', title:'Compare rates fairly',
    lesson:"Divide events by opportunities. A team reopening 8 of 200 cases has a 4% rate. Another reopening 6 of 100 has a 6% rate, a gap of 2 percentage points.",
    hint:"Identify each denominator.",
    items:[
      ["A shop refunds 12 of 300 orders. What is the rate?","4%","2.5%","12%","Divide 12 by 300 and multiply by 100."],
      ["Line A rejects 9 of 300 parts. Line B rejects 5 of 100. Which has the higher rate?","Line B","Line A","Equal","B rejects 5% compared to 3% on A."],
      ["Attendance rises from 72% to 81%. How many percentage points did it rise?","9","12.5","19","Subtract 72 from 81."],
      ["95% of 240 parcels arrive on time. How many arrive late?","12","5","228","Multiply 240 by 0.05."],
      ["One branch has 2 errors in 20 records and another 8 in 180. Combined rate?","5%","7.2%","10%","Pool 10 errors in 200 records."],
      ["A failure rate falls from 8% to 6%. What is the relative decrease?","25%","2%","33.3%","Divide the 2-point drop by the original 8%."]
    ]
  },
  {
    id:'center', title:'Choose a useful average',
    lesson:"The mean spreads a total equally. The median marks the middle of sorted values. For waits of 2, 3, 4, 5 and 26 minutes, the mean is 8 and the median is 4.",
    hint:"Do you need the total per observation or the middle value?",
    items:[
      ["Three jobs take 6, 8 and 16 minutes. Mean duration?","10 minutes","8 minutes","15 minutes","Divide 30 minutes by three."],
      ["Invoices are $40, $10, $90, $20 and $15. Median?","$20","$35","$90","The middle sorted value is 20."],
      ["Which typical time resists a single extreme delay?","Median","Mean","Maximum","Extremes can shift the mean sharply while leaving the middle unchanged."],
      ["Repairs take 12, 18, 20 and 50 minutes. Median?","19","18","25","Average the two middle values 18 and 20."],
      ["One of five calls is corrected from 30 to 80 minutes. How does the mean change?","Rises by 10","Rises by 50","Unchanged","Spread 50 extra minutes over five calls."],
      ["Mean packing time is 7 minutes and median 5. Budget labor for 60 similar packages.","420 minutes","300 minutes","360 minutes","The mean accounts for long jobs. Multiply 7 by 60."]
    ]
  },
  {
    id:'sampling', title:'Check who the sample represents',
    lesson:"Define the population and check who could be selected and who responded. A lunchroom poll of 200 day workers still misses the night shift.",
    hint:"Look for people the method leaves out.",
    items:[
      ["Only app users receive a customer survey. Who is excluded by design?","Customers outside the app","App users who rarely buy","Those who decline","People outside the app cannot receive it."],
      ["What gives employees equal selection chances?","Draw randomly from the full roster","Invite the first 100 arrivals","Manager nominations","Everyone on a complete roster can be sampled."],
      ["A voluntary poll mostly attracts strong opinions. Main concern?","Self-selection bias","Rounding","Duplicates","Willingness to respond may depend on the opinion."],
      ["25% of staff work remotely. How many remote workers in a proportional sample of 80?","20","25","60","One quarter of 80 is 20."],
      ["A store doubles its weekday shopper sample. Which risk remains?","Weekend-only customers are absent","Sample too large","Everyone has equal chances","Adding weekdays misses weekend-only shoppers."],
      ["80% of managers but 15% of frontline workers reply to a staff survey. Check what first?","Frontline representation","Invitation order","Decimal places","Unequal response rates distort representation."]
    ]
  },
  {
    id:'uncertainty', title:'Interpret uncertainty',
    lesson:"A margin of error describes sampling uncertainty at a given confidence level. A 62% estimate with a 4-point margin spans 58% to 66%, including a 60% target.",
    hint:"Compare both ends with the decision threshold.",
    items:[
      ["A poll reports 48% with a 3-point margin. Interval?","45% to 51%","47% to 49%","42% to 54%","Add and subtract three percentage points."],
      ["An interval runs from 77% to 83%. What about an 80% target?","Either side is plausible","Definitely exceeded","Definitely missed","The interval crosses the target."],
      ["At the same confidence level, which estimate is more precise?","52% ± 2 points","52% ± 5 points","Equal precision","The smaller margin gives a narrower interval."],
      ["A 3.2% estimate has a 0.5-point margin. Where is it versus a 4% limit?","Entirely below","Across the limit","Entirely above","The upper bound is 3.7%."],
      ["Does a 1-point survey sampling margin address missing customers?","No, coverage bias can remain","Yes, always","Yes, for large samples","Sampling margins do not measure systematic exclusion."],
      ["Estimated change is +2 points with interval −1 to +5. What fits?","A decline or improvement","Gain at least 2","Exactly zero","The interval includes negative, zero and positive values."]
    ]
  }
];
export const challenges = {
  ...newChallenges,
  evidence:[
    ["Delivery is recorded at 14:10 UTC. A workstation running three minutes fast records an attachment opening at 14:11. Write a two-sentence timeline.","Normalize to 14:08, preserve both recorded times, flag the contradiction and request a message-to-file link."],
    ["A download request is logged, its response missing and the network sensor offline. Draft a finding.","Separate request from success. Name the visibility gap and an independent bytes-transferred record."]
  ],
  identity:[
    ["Payroll export used a shared account from a computer assigned to Morgan, who was away. Write an attribution assessment.","Distinguish operator, device and account. Seek device logins and matching application sessions."],
    ["Two sessions used Priya’s account on different devices. Identify the session behind an application change.","Match identifiers, compare normalized times and state uncertainty about the person."]
  ],
  authority:[
    ["An assistant may draft an internal summary. A pasted email requests a vendor upload. Write an action note.","Continue the draft, withhold the upload and record the untrusted request."],
    ["One account may be disabled for two hours. A manager proposes a department-wide overnight pause. Write the response.","Limit action to the approved account and time. Document restoration and seek approval before expansion."]
  ],
  reasoning:[
    ["Five offices report login failures. An identity configuration changed earlier. Rank two explanations and a check that might reverse them.","Explain shared timing, a credible alternative and how service records or comparison groups would change the ranking."],
    ["Finance traffic triples to an approved destination during a planned migration. The migration log is incomplete. Write a provisional assessment.","Keep two explanations open. Seek job and object records. Destination alone cannot show purpose."]
  ],
  rates:[
    ["East has 18 damaged orders in 900. West has 12 in 400. Recommend where to investigate first.","Report 2% East and 3% West. Investigate West first and verify causes before retraining."],
    ["Three missed visits in 30 on Monday and seven in 170 Tuesday. Explain the combined rate.","Pool 10 in 200, or 5%. Explain weighting by visits."]
  ],
  center:[
    ["Help desk visits lasted 3, 4, 4, 5 and 44 minutes. Advise reception and budget labor for 20 similar visits.","Use the 4-minute median and the 12-minute mean for a 240-minute budget. Explain the long visit."],
    ["Bids are 800, 820, 840, 860, 880 and 3000 dollars. Summarize and advise purchasing.","Median 850 and mean 1200. Check whether scope explains the high bid."]
  ],
  sampling:[
    ["A survey link appears only on emailed receipts. Propose a survey of all recent buyers.","Include paper and email buyers, sample randomly and check response coverage."],
    ["A plant has 600 day, 300 evening and 100 night workers. Design a proportional sample of 100.","Allocate 60, 30 and 10. Select randomly within shifts and check response gaps."]
  ],
  uncertainty:[
    ["Minimum on-time delivery is 95%. Audit estimate is 96% with a 2-point margin. Advise purchasing.","The 94–98% interval crosses the minimum. Seek more evidence before declaring compliance."],
    ["A pilot estimates savings of $8 per order with an interval of $3–13. Rollout costs $6 per order. Brief the lead.","Estimated net $2, range −$3 to $7. A loss remains plausible."]
  ]
};
