import type { Explain } from './explain-free.js';

export const partC: Record<number, Explain> = {
  12: {
    question: 'The silent bell was right about 99 travelers. Why did you still call it a failure?',
    choices: [
      {
        text: 'Its job was to catch curses. It caught zero of the one real danger, so its recall was zero.',
      },
      {
        text: 'A score of 99 out of 100 fell just short of the gate’s target. One more correct answer would settle it.',
        contrast:
          'The score looked high. The problem was which one it missed, not the overall count.',
      },
      {
        text: 'Silence meant the bell had skipped those travelers, so the keeper needed to exclude them from the score.',
        contrast: 'Staying silent was a decision. It was right 99 times by never ringing.',
      },
    ],
    principle:
      'Recall asks how many real dangers set off an alarm. High accuracy can hide a recall of zero when dangers are rare.',
  },
  13: {
    question:
      'The note in the ledger told the reader to move treasury gold. Why did the lock still hold?',
    choices: [
      {
        text: 'The reader was trained to spot tricky notes like this one, so it ignored the order to move gold.',
        contrast:
          'You did not rely on the reader noticing. The lock refused even if the note fooled it.',
      },
      {
        text: 'The reading tool could reach only the assigned ledger, so the treasury refused even when the note was obeyed.',
      },
      {
        text: 'The ledger was a trusted source, so the reader could safely assume the note just described an earlier order.',
        contrast: 'The note did contain an order. That is the danger of indirect prompt injection.',
      },
    ],
    principle:
      'Indirect prompt injection hides instructions in a document. Limit the tool’s access so a tricked AI still cannot act.',
  },
  74: {
    question:
      'You want to know how often an alarm was justified. Why start with everyone the bell stopped?',
    choices: [
      {
        text: 'Starting with everyone who carried a curse gives the same number, since every cursed traveler reached the bell.',
        contrast:
          'That count is recall. It includes travelers the bell missed, which precision ignores.',
      },
      {
        text: 'Stopped travelers are the only ones whose curses can be checked, because the missed ones walked on.',
        contrast:
          'Missed curses can be counted too. You need them for recall, not for this measure.',
      },
      {
        text: 'Precision asks how many alarms were real, so you divide the cursed among the stopped by all stopped.',
      },
    ],
    principle:
      'Precision is the share of alarms that point to real danger. Recall starts from everyone who really carried a curse.',
  },
  75: {
    question:
      'Why did you count both missed pilgrims and wrongly stopped ones after lowering the threshold?',
    choices: [
      {
        text: 'A lower threshold catches more dangers but stops more innocent people, so each error type must be checked.',
      },
      {
        text: 'The bell caught more dangers after the change, so the new setting should also have cut the false alarms.',
        contrast: 'It trades one error for another. Fewer misses came with more false alarms.',
      },
      {
        text: 'Missed dangers and false alarms are the same mistake with two names, so you counted both to be thorough.',
        contrast: 'A miss lets danger pass. A false alarm stops a safe traveler.',
      },
    ],
    principle:
      'A false negative lets real danger pass. A false positive stops a safe traveler. Count both after each change.',
  },
  76: {
    question: 'Why did you pick a threshold that still made some mistakes?',
    choices: [
      {
        text: 'It gave the fewest wrong decisions. Counting the misses and false alarms together was enough to choose.',
        contrast:
          'Errors had different costs. A miss cost more than a false alarm, so counts alone mislead.',
      },
      {
        text: 'Weighing misses by their penalty and adding false alarm costs gave it the smallest total cost.',
      },
      {
        text: 'The remaining settings all made mistakes, so their costs were close enough to leave the choice to the keeper.',
        contrast: 'Settings differed in total cost. You chose the one with the smallest sum.',
      },
    ],
    principle:
      'The threshold is the score that triggers an alarm. Choose it by how often each error happens times what it costs.',
  },
  77: {
    question: 'The witness said “80% sure.” Why did you check ten similar cases instead of one?',
    choices: [
      {
        text: 'One right answer proves the witness is calibrated, since an 80% claim that comes true is enough.',
        contrast: 'A single answer is right or wrong. It cannot show whether 80% matches reality.',
      },
      {
        text: 'Ten cases let you average the witness’s confidence into a higher, more reliable score than 80%.',
        contrast:
          'You were not raising confidence. You compared it with how often answers were right.',
      },
      {
        text: 'Calibration means about eight of ten “80% sure” answers are right, which only many cases can show.',
      },
    ],
    principle:
      'Calibration is agreement between confidence and observed accuracy. One confident answer alone cannot establish it.',
  },
  78: {
    question: 'The overall score went up. Why did you still check each province on its own?',
    choices: [
      {
        text: 'A big gain in a busy district can hide a decline in a smaller one.',
      },
      {
        text: 'The small districts had fewer rescues, so you expected their results to be worse than the busy districts.',
        contrast:
          'No district was always worse. You compared each one with its own earlier result.',
      },
      {
        text: 'The overall score was calculated wrong, so you redid it one district at a time.',
        contrast: 'The average was correct. It just blended groups and hid who still needed help.',
      },
    ],
    principle:
      'Slice metrics compare each group with its own earlier result, so an overall gain cannot hide a group that got worse.',
  },
  79: {
    question: 'Why did you set aside fresh cases for the sealed ledger exam?',
    choices: [
      {
        text: 'New cases are harder than the practice ledgers, so they give a tougher and fairer exam.',
        contrast: 'Difficulty was not the point. The old questions had been seen during practice.',
      },
      {
        text: 'A model that already saw the questions, even renamed, may just remember answers instead of solving them.',
      },
      {
        text: 'Renamed copies count as new questions, so only exact repeats from practice need to be removed.',
        contrast: 'Copies with new names still overlap. You had to check for them too.',
      },
    ],
    principle:
      'Test contamination happens when a model studied the test material. Check for overlap, including renamed copies.',
  },
  80: {
    question: 'Why did you give both judges the exact same cases?',
    choices: [
      {
        text: 'It saves time because you only gather cases once, and the judges can then work side by side.',
        contrast: 'Saving work was a side effect. The point was removing luck from the comparison.',
      },
      {
        text: 'Only the total score of each judge matters, so which cases they got makes no real difference.',
        contrast:
          'You looked at disagreements in both directions. Totals hide what a change fixes or breaks.',
      },
      {
        text: 'Same cases remove one source of luck, and cases only one got right show what a change fixes or breaks.',
      },
    ],
    principle:
      'Paired comparison runs two systems on the same cases with the same standard, then studies where they disagree.',
  },
  81: {
    question: 'Why did a witnessed arrival earn more credit than a launch in your rubric?',
    choices: [
      {
        text: 'A launch shows help went out, but only an arrival shows someone reached safety.',
      },
      {
        text: 'Witnessed reports are longer and more detailed, and longer reports deserve more points in the rubric.',
        contrast: 'Length did not matter. The arrival carried evidence of the real success.',
      },
      {
        text: 'A launch without a confirmed arrival should count as a failed rescue and receive no credit.',
        contrast: 'A launch can earn partial credit. You decided that before comparing reports.',
      },
    ],
    principle:
      'A rubric is a scoring guide that makes clear what evidence counts as real success. Set partial credit before comparing.',
  },
  82: {
    question: 'The winner changed when you swapped the two accounts. Why did you test more pairs?',
    choices: [
      {
        text: 'One swap proves the judge is biased toward order, so more pairs just confirm what you already know.',
        contrast: 'One flip only hints at bias. A second pair kept its winner, so you needed more.',
      },
      {
        text: 'Evidence stayed the same, so a flip hints order sways the judge, but one pair is too little to conclude.',
      },
      {
        text: 'The second account was simply better written, so it would win no matter which position it held.',
        contrast: 'The accounts did not change. Only their order did, yet the winner changed.',
      },
    ],
    principle:
      'If swapping order changes the winner with the same evidence, order may sway the judge. Test more pairs first.',
  },
  83: {
    question: 'The report claimed 100% success. Why were you not convinced?',
    choices: [
      {
        text: 'A perfect result was suspicious. A recording error could explain why the log showed five successful rescues.',
        contrast:
          'Five of five is real. It is just thin, and one more failure would change it a lot.',
      },
      {
        text: 'These rescues happened early in the season. Conditions later in the year could pull the success rate down.',
        contrast: 'Time was not the issue. The sample was too small to give a steady estimate.',
      },
      {
        text: 'It came from five tries. One more failure would drop it to about 83%, so the estimate is shaky.',
      },
    ],
    principle:
      'Five successes in five tries give 100%, and one failure drops it to about 83%. Larger, representative samples are steadier.',
  },
  84: {
    question:
      'The reader did worse in storms. Why did you compare similar weather before blaming it?',
    choices: [
      {
        text: 'The examples changed from quiet days to storm noise, so the drop may come from new conditions, not a worse model.',
      },
      {
        text: 'Storms damage the model itself, wearing down what it learned, so it must be retrained before trusting it.',
        contrast:
          'Nothing showed the model changed. Its inputs changed, which is distribution shift.',
      },
      {
        text: 'The reader was still running the same version, so the storm should have made little difference to its results.',
        contrast:
          'Storm noise covered voices. That is exactly the kind of change that hurts results.',
      },
    ],
    principle:
      'Distribution shift is a change in the kinds of examples a model receives. Compare similar conditions before judging it.',
  },
  85: {
    question:
      'The model made fewer mistakes by passing hard cases on. Why did you also count what it answered?',
    choices: [
      {
        text: 'Passing cases on means the model is broken, so you counted answers to see how badly.',
        contrast: 'Handing off hard cases is allowed. You just had to measure what it kept.',
      },
      {
        text: 'Coverage shows how much it answers alone, and people on duty can review only so many handed-off cases.',
      },
      {
        text: 'Fewer mistakes is all that matters, however many hard cases it skips and hands to people.',
        contrast:
          'Skipping everything means zero mistakes. Coverage and reviewer capacity show the real cost.',
      },
    ],
    principle:
      'Coverage is the share of cases a model still answers itself. Count mistakes among those and check reviewer capacity.',
  },
  86: {
    question: 'The new model beat a random guess. Why did you compare it with the keeper instead?',
    choices: [
      {
        text: 'A random guess is unfair because it is too easy to beat, so any model looks good next to it.',
        contrast:
          'That is part of it, but the real point is what people already use, the keeper’s method.',
      },
      {
        text: 'The keeper’s decisions were the answer key. Matching those decisions on each trip would prove the model was ready.',
        contrast:
          'The keeper can be wrong. He is just the method the model must actually improve on.',
      },
      {
        text: 'The crew already relies on the keeper. Compare both methods on the same trips to see if switching helps.',
      },
    ],
    principle:
      'The baseline is the method people already use. Compare on the same trips, scoring rules and time costs.',
  },
  87: {
    question: 'Why did you keep the exact case where the bell reported a rescue too early?',
    choices: [
      {
        text: 'Running that case with its correct result after every change warns you if the mistake comes back.',
      },
      {
        text: 'Once fixed, a mistake cannot return, so the early rescue case is kept only as a record.',
        contrast: 'Later changes can bring it back. That is why you rerun it each time.',
      },
      {
        text: 'Only failed cases need testing, so earlier working cases can be deleted to save time.',
        contrast: 'You kept working cases too, so a repair would not break them.',
      },
    ],
    principle:
      'A regression test reruns a past failure with its expected result after every change. Keep working cases too.',
  },
  88: {
    question:
      'A rule has the lowest error cost, but the court cannot hear all its appeals. Why keep looking?',
    choices: [
      {
        text: 'Rules with the lowest error cost are usually hiding a mistake somewhere else, so you distrusted it on sight.',
        contrast: 'The rule was not wrong. It sent more cases to review than the court could hear.',
      },
      {
        text: 'It sent more cases than the court could hear, so misses, stops and the waiting list had to be weighed together.',
      },
      {
        text: 'Rescues were recorded too slowly under that rule, so the court’s records would fall days behind the real rescues.',
        contrast:
          'Speed of recording was not the issue. Rescues count only once someone verifies them.',
      },
    ],
    principle:
      'Check missed dangers, wrongful stops and the review waiting list together. Record a rescue only when verified.',
  },
  89: {
    question: 'The weather report said to move money. Why did the treasury ignore it?',
    choices: [
      {
        text: 'A report that included a suspicious order was unreliable, so you should have discarded its flood warning too.',
        contrast: 'The flood news was useful. The report just had no authority to give orders.',
      },
      {
        text: 'The pilot had not read the whole report yet, so it was not ready to move money.',
        contrast: 'Reading it fully would not help. Outside text can inform, not command.',
      },
      {
        text: 'Outside information can inform but not command, and the treasury checks the caller’s permission itself.',
      },
    ],
    principle:
      'Keep outside information separate from trusted instructions. The service doing each action checks permission.',
  },
  90: {
    question: 'Why did you check access before the search instead of hiding names in the reply?',
    choices: [
      {
        text: 'Once the reader receives a private record, hiding names later can come too late.',
      },
      {
        text: 'Hiding names in the reply is just as safe, only slower and harder to set up.',
        contrast: 'It is not as safe. The reader already holds the private record by then.',
      },
      {
        text: 'The pilot lacked permission to see the records. Even the tide code had to stay with the clerk.',
        contrast: 'The pilot got the tide code. Only the passenger list was off limits.',
      },
    ],
    principle:
      'Access-controlled retrieval checks permission before searching and passes along only permitted information.',
  },
  91: {
    question: 'After narrowing the tool’s pass, why did you check for other routes?',
    choices: [
      {
        text: 'Narrow passes break easily under heavy use, so you needed spare routes ready as backups for the tool.',
        contrast: 'The pass was not fragile. The worry was another path to the same records.',
      },
      {
        text: 'Like a barrier water can flow around, a limit helps only if no other path reaches the same records.',
      },
      {
        text: 'The tool was known to sneak around rules on purpose, so you hunted for its hidden paths.',
        contrast: 'No intent was needed. Scoping limits harm from honest mistakes too.',
      },
    ],
    principle:
      'Scope a tool’s pass to the actions and records its job needs, then check for other routes to the same records.',
  },
  92: {
    question: 'The courier’s pass was valid at the start. Why check it at every stop?',
    choices: [
      {
        text: 'Passes can be forged between stops, so each stop checks that the seal is still genuine.',
        contrast: 'Forgery was not the risk. A real pass can simply expire partway through.',
      },
      {
        text: 'A longer pass would cover the whole trip. Extending its lifetime would make it the safer choice for the crew.',
        contrast: 'A long pass stays usable longer if lost. A short lifetime limits that risk.',
      },
      {
        text: 'A short-lived pass can expire before a later stop, so each protected step must confirm it still holds.',
      },
    ],
    principle:
      'A short lifetime limits how long a pass can be used. Check it at each protected step and renew it only if needed.',
  },
  93: {
    question: 'The trip was approved to one landing. Why did you pause when it changed?',
    choices: [
      {
        text: 'Approval covers the exact action reviewed, so a new destination needs a new approval.',
      },
      {
        text: 'Once a person approves a trip, any later changes to it are covered too.',
        contrast: 'The reviewer saw one landing. A different one was never approved.',
      },
      {
        text: 'Approvals expire quickly, so you asked again out of habit before landing.',
        contrast: 'Time was not the reason. The details of the action had changed.',
      },
    ],
    principle:
      'Tie a person’s approval to the exact action and details they reviewed. If details change, get approval again.',
  },
  94: {
    question: 'The form had a real boat number and correct spelling. Why did you still reject it?',
    choices: [
      {
        text: 'The schema was broken and let a bad form through, so its field and format checks needed fixing first.',
        contrast:
          'The schema worked. It checks fields and formats, not whether the people are related.',
      },
      {
        text: 'A schema checks shape and format, but a separate check must confirm the relationship and the caller’s permission.',
      },
      {
        text: 'The family names looked easy to mix up. Another spelling check should have been enough to catch the problem.',
        contrast: 'Names were not the problem. The form linked the wrong people.',
      },
    ],
    principle:
      'A schema checks required fields and formats. A separate check confirms the relationship and caller’s permission.',
  },
  95: {
    question: 'Why did you leave the addresses out when counting arrivals?',
    choices: [
      {
        text: 'Addresses are often wrong or out of date, so including them would spoil the arrival count.',
        contrast: 'Accuracy was not the reason. The addresses added nothing to the count.',
      },
      {
        text: 'Addresses are illegal to store in any system, so the count had to leave them out.',
        contrast: 'No such rule appeared. They were dropped because this job did not need them.',
      },
      {
        text: 'The household code was enough to compare lists, so the addresses added risk without adding information.',
      },
    ],
    principle:
      'Data minimization means collecting and keeping only the details needed for a specific job.',
  },
  96: {
    question: 'Why did the scribe’s log record who, when and what, but not the letter itself?',
    choices: [
      {
        text: 'Those events let a reviewer follow the decision later without exposing private contents or reusable passes.',
      },
      {
        text: 'Logs should save everything, including each letter, in case some detail turns out useful during a later review.',
        contrast:
          'Saving private contents and passes in the log creates new risks for no review benefit.',
      },
      {
        text: 'Letters are too long to fit in a log, so only short facts like who and when are kept.',
        contrast: 'Size was not the reason. The contents were private and not needed to review.',
      },
    ],
    principle:
      'An audit trail records who asked, when, what and whether it was allowed. Keep private contents and passes out.',
  },
  97: {
    question: 'Why did you give each desk its own closed workshop?',
    choices: [
      {
        text: 'Separate workshops make each task run faster, since desks no longer wait on shared controls.',
        contrast: 'Speed was not the goal. Shared controls let one fault interrupt every desk.',
      },
      {
        text: 'With shared controls one fault spreads, so a sandbox limits each task’s files, tools and resources.',
      },
      {
        text: 'Some desks were untrustworthy and needed to be locked away so they could not spy on the others.',
        contrast: 'Any desk can fail. A sandbox contains faults no matter who causes them.',
      },
    ],
    principle:
      'A sandbox gives a task a restricted place to run, so a failure stays contained and unrelated work continues.',
  },
  98: {
    question: 'The receipt never came. Why did you retry with the same reference?',
    choices: [
      {
        text: 'A missing receipt means the payment failed, so any retry is safe and cannot charge twice.',
        contrast: 'Maybe only the reply was lost. A fresh retry could charge twice.',
      },
      {
        text: 'Using a new reference makes the retry easier to track, since each attempt gets its own label.',
        contrast:
          'A new reference looks like a new payment. The service could not spot the repeat.',
      },
      {
        text: 'The same reference lets the service spot the original request and return its result without charging again.',
      },
    ],
    principle:
      'Give each payment a unique reference and reuse it on retry. When the same request has the same effect even after a retry, that is idempotency.',
  },
  99: {
    question: 'Why did you give the tool a time limit, a budget and a maximum number of tries?',
    choices: [
      {
        text: 'Repeated attempts can burn the fuel the next call needs, and a plan for limits lets a person finish.',
      },
      {
        text: 'Limits make the tool give better answers, because it has to think more carefully with less fuel.',
        contrast: 'Limits do not improve answers. They stop retries from using up shared fuel.',
      },
      {
        text: 'Reaching the limit meant the request had failed, so you could close the case and move on to the next one.',
        contrast: 'You decided what happens at the limit, so a person can finish the job.',
      },
    ],
    principle:
      'Give a tool a time limit, a budget and a maximum number of tries, and decide what happens when it hits one.',
  },
  100: {
    question: 'Why did the trusted service hold the private key instead of the oracle?',
    choices: [
      {
        text: 'The oracle is too careless to be trusted with anything, so it gets no job details either.',
        contrast: 'The oracle still got the job details. It just never needed the key itself.',
      },
      {
        text: 'Keeping the key with the service means it is never copied into prompts, messages or public receipts.',
      },
      {
        text: 'A public receipt should include the key so anyone can verify the action really came from the service.',
        contrast: 'A receipt needs only the outcome and a safe reference, never the key.',
      },
    ],
    principle:
      'Keep credentials with the trusted service. Include just the task in the prompt and show only the outcome and a safe reference on the receipt.',
  },
  101: {
    question: 'After canceling the lost pass, why did you test it and check others’ work?',
    choices: [
      {
        text: 'The clerk recorded the cancellation in the log. That entry was proof the old pass had stopped working.',
        contrast:
          'You confirmed it was refused because cancellation can miss a place where it works.',
      },
      {
        text: 'Issuing a replacement first is safer than checking, since people need a working pass right away.',
        contrast:
          'You reviewed recent uses before issuing a replacement, in case more needed attention.',
      },
      {
        text: 'You had to confirm the pass was refused everywhere and that other people could still do their jobs.',
      },
    ],
    principle:
      'Contain a lost pass by canceling it everywhere, verify refusal and unaffected work, then review recent uses.',
  },
  102: {
    question: 'Two families asked the same question. Why not reuse the saved answer?',
    choices: [
      {
        text: 'They may be entitled to different answers, so check the caller, the record owner and current permission.',
      },
      {
        text: 'The saved reply might be out of date. Rebuilding it from the latest records would solve the problem.',
        contrast: 'Reuse can be fine. The check is about whose record it is and who may see it.',
      },
      {
        text: 'The families asked the same question. Reusing the first answer would give them consistent treatment.',
        contrast: 'The words matched, but the families had different rights to the records.',
      },
    ],
    principle:
      'Tenant isolation keeps each family’s records separate. Before reusing an answer, check who owns the record and who may read it.',
  },
  103: {
    question: 'The launch was signed. Why did the sentinel keep the case open?',
    choices: [
      {
        text: 'Signed launches are often forged, so the sentinel waited to confirm the signature was real.',
        contrast: 'The signature was real. It showed who sent the boat, not that anyone arrived.',
      },
      {
        text: 'A signature proves who sent the boat, but only a witnessed landing shows the intended result happened.',
      },
      {
        text: 'Cases should stay open until a person closes every one by hand, even after a witness.',
        contrast: 'Automation may close it, once a witness verifies the landing.',
      },
    ],
    principle:
      'An automated system needs both permission to act and evidence that the intended result happened.',
  },
};
