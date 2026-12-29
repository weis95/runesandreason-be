import type { Explain } from './explain-free.js';

export const partB: Record<number, Explain> = {
  10: {
    question:
      'Your search for “boat” turned up a “ferry” rule. Why did you still check that passage before trusting it?',
    choices: [
      {
        text: 'A search by meaning links similar words, but a close phrase can still be a rule for another bank or season.',
      },
      {
        text: 'A search by meaning is unreliable, so its results are usually wrong and every passage it returns needs a full recheck.',
        contrast:
          'Finding “ferry” for “boat” was useful. The risk was only that the passage might not apply here.',
      },
      {
        text: 'The word “ferry” meant a different kind of vessel than the boat you asked about, so the match itself was a mistake.',
        contrast:
          'The words meant the same idea. The question was whether the rule fit this bank and season.',
      },
    ],
    principle:
      'Retrieval-augmented generation gives an AI a passage to help it answer. Check the passage before trusting the reply.',
  },
  11: {
    question:
      'You waited nine seconds for a clerk and one for the first word. Why would writing the rest faster leave that wait unchanged?',
    choices: [
      {
        text: 'Writing faster would shorten the whole wait, since the same clerk who writes quickly also writes the first word sooner.',
        contrast:
          'Only one of the ten seconds came after a clerk was free. The queue was the main delay.',
      },
      {
        text: 'The ten seconds ended with the first word. Writing the rest happens after that.',
      },
      {
        text: 'The office waits ten seconds before it can release the first word. The clerk uses that delay to finish the reply.',
        contrast:
          'The wait was nine seconds in line plus one of work. A shorter queue would change it.',
      },
    ],
    principle:
      'Time to first token is how long you wait before a reply begins. Queue time counts, so writing the rest faster leaves it unchanged.',
  },
  44: {
    question: 'Why did you keep “Cross at dawn” and “except in flood” in the same passage?',
    choices: [
      {
        text: 'Keeping both lines together gave the reader fewer passages to search, so it could find the rule more quickly.',
        contrast:
          'A faster search could still miss the flood warning if it sat in a separate passage.',
      },
      {
        text: 'The warning made the record more likely to appear in a search for dawn crossings, even on dry days.',
        contrast:
          'The warning tells the reader when the rule changes. It adds no new words about dawn.',
      },
      {
        text: 'A search can fetch one passage and miss the next, so a rule cut from its exception reads as always true.',
      },
    ],
    principle:
      'Where you split a document matters. Keep related lines together or fetch the neighboring passage too.',
  },
  45: {
    question: 'You searched for “boat” and found an entry about a “ferry”. Why did that work?',
    choices: [
      {
        text: 'Each text becomes a list of numbers, and similar meanings land near each other even when the words differ.',
      },
      {
        text: 'The search kept a hidden list of synonyms for the harbor and quietly swapped “boat” for “ferry” before looking.',
        contrast: 'No word list was used. Nearness of meaning in the numbers made the match.',
      },
      {
        text: 'The closest entry had the same meaning, so the search had already verified the details for you.',
        contrast: 'A nearby entry is only a lead. You still checked its details before deciding.',
      },
    ],
    principle:
      'An embedding represents text as a list of numbers. Similar meanings often land near each other.',
  },
  46: {
    question: 'You need the permit for FERRY-VII. Why search for the exact number?',
    choices: [
      {
        text: 'A search by meaning would leave out the numbered ferries, since the numbers are not ordinary words.',
        contrast: 'A search by meaning might also return FERRY-VI. That is a different boat.',
      },
      {
        text: 'FERRY-VI and FERRY-VII look almost identical but are different permits, so one character decides it.',
      },
      {
        text: 'An exact match is more reliable for these records, so the crew should use it even for descriptions of the boat.',
        contrast:
          'Meaning search found “ferry” for “boat” elsewhere. Exact search wins when a single character matters.',
      },
    ],
    principle: 'Use an exact search when a single character matters, such as a permit number.',
  },
  47: {
    question: 'One record showed up in both nets. Why did you count it as one source?',
    choices: [
      {
        text: 'Both searches found the same record, so it adds a lead but is still a single source.',
      },
      {
        text: 'Records caught in both nets are suspicious, likely duplicates or errors, so they should count for less.',
        contrast:
          'Nothing was wrong with it. Being found twice just does not make it two witnesses.',
      },
      {
        text: 'Only the exact net counts as proof, so the copy found by the meaning search was simply dropped.',
        contrast:
          'Both nets were kept because together they give more leads. Neither was discarded.',
      },
    ],
    principle:
      'Hybrid search combines exact matches with matches by meaning to get more leads. A record found twice is still one source.',
  },
  48: {
    question:
      'The second reader could not raise the missing passage. Why did you fix the first search instead?',
    choices: [
      {
        text: 'The second reader was set up badly, so it skipped over the missing passage while sorting the list it was given.',
        contrast: 'It worked fine. It can only reorder results the first search actually found.',
      },
      {
        text: 'A second pass only reorders what the first search found, so a passage never found cannot be moved up.',
      },
      {
        text: 'The second reader had pushed the useful passage too far down the list. Removing that step would bring it back.',
        contrast:
          'Reranking can move a useful passage up the list. It just cannot add one that is missing.',
      },
    ],
    principle:
      'Reranking compares search results more closely with the question. It changes the order, not what was found.',
  },
  49: {
    question: 'The fourth permit sat in sixth place. Why did it count as missed?',
    choices: [
      {
        text: 'It was the least useful of the four permits, so the clerk did not count it toward the score.',
        contrast: 'All four permits mattered. It was missed only because of where it ranked.',
      },
      {
        text: 'Sixth place means the search was broken, since a working search puts every useful permit at the top.',
        contrast: 'The search did find it. The limit of five is what cut it off.',
      },
      {
        text: 'The clerk stops at five, so three of four permits seen gives recall at five of 75%.',
      },
    ],
    principle:
      'Recall at k counts how much useful evidence appears in the first k results. Three of four in the top five is 75%.',
  },
  50: {
    question: 'Why did the search score half a point when its first useful record was second?',
    choices: [
      {
        text: 'Reciprocal rank gives one point for first place, half for second, so it shows where help starts.',
      },
      {
        text: 'Half of the useful records were missing from the list, so the search lost half its point for them.',
        contrast:
          'Reciprocal rank ignores missing records. It only scores the place of the first useful one.',
      },
      {
        text: 'The second record was judged only half as useful as a perfect one, so it earned half a point.',
        contrast: 'Usefulness was not graded. The score comes from its position on the list.',
      },
    ],
    principle:
      'Reciprocal rank gives one point if the first useful result comes first, half if it comes second and a third if it comes third.',
  },
  51: {
    question: 'The rusted order matched every word of the request. Why did you filter it out?',
    choices: [
      {
        text: 'The rust showed the order was old. The clerk should have used the date to rule it out.',
        contrast: 'Age alone was not the reason. Its status showed it had been withdrawn.',
      },
      {
        text: 'Its district, date and status showed it was withdrawn, so matching words did not make it apply.',
      },
      {
        text: 'Matching every word of the request means it was a copy someone made, not a real order.',
        contrast: 'It was a real order. It simply no longer applied, as its metadata showed.',
      },
    ],
    principle:
      'Metadata such as district, date and status lets a search keep wrong or withdrawn rules out of the answer.',
  },
  52: {
    question:
      'Why did you leave the shelf empty instead of answering with the rule from the other bank?',
    choices: [
      {
        text: 'The rule sounded relevant but did not settle this case, so you said what was missing and asked for it.',
      },
      {
        text: 'Any answer is better than none, so a close rule from the other bank should still fill the shelf.',
        contrast:
          'A rule from the wrong bank could mislead. Withholding an unsupported answer was safer here.',
      },
      {
        text: 'The rule from the other bank was false, an old error, so no one on either shore should rely on it.',
        contrast: 'It may be true there. It just did not apply to this case.',
      },
    ],
    principle:
      'Abstaining means withholding an answer the evidence cannot support, and saying what is missing.',
  },
  53: {
    question: 'The departure record was real. Why could it not prove when Mara arrived?',
    choices: [
      {
        text: 'The dock clerk might have entered the wrong time. A second departure record could confirm when Mara arrived.',
        contrast: 'The record was genuine. It just spoke about leaving, not arriving.',
      },
      {
        text: 'The clerk had recorded Mara by name, so one more stamp would make the record valid for both ends of the trip.',
        contrast:
          'Naming her is not enough. The citation must support the specific claim and time.',
      },
      {
        text: 'It shows when the boat left, not when she landed, so you needed landing evidence and matching clocks.',
      },
    ],
    principle:
      'A useful citation supports the exact claim being made, including the person and time.',
  },
  54: {
    question:
      'Why did you keep both the old-name record and the district record in the final answer?',
    choices: [
      {
        text: 'Neither record alone reaches the rule, and keeping both lets another reader check each step.',
      },
      {
        text: 'The district record backed up the old-name record. Two witnesses to the same fact made the answer stronger.',
        contrast: 'The number was not the point. Each record supplied one link in the chain.',
      },
      {
        text: 'The district record was enough by itself, and the old-name record was just extra detail.',
        contrast: 'Without the old name, you could not know which district covered the village.',
      },
    ],
    principle:
      'A multi-hop search joins evidence in several steps. Keep each reference so the path can be checked.',
  },
  55: {
    question:
      'The law was edited, yet the search still showed the old rule. Why did refreshing the index fix it?',
    choices: [
      {
        text: 'The edit to the law did not save properly, so refreshing simply gave the scribes a second chance to store it.',
        contrast:
          'The law was changed. The search looked in the prepared index, which still held the old entry.',
      },
      {
        text: 'The search reads a prepared index, not the law itself, so an edit stays hidden until the index is refreshed.',
      },
      {
        text: 'The search prefers older rules, so new ones rank lower until a refresh resets the order and lifts them up.',
        contrast: 'Ranking was not the issue. The new version was not in the index at all.',
      },
    ],
    principle:
      'A search system often uses a prepared index. Refresh it after a change and check the version the reader gets.',
  },
  56: {
    question: 'Three reports agreed. Why did you still look for another witness?',
    choices: [
      {
        text: 'Three is too few to be sure, and gathering more copies of the report would make the account certain.',
        contrast:
          'More copies of the same report repeat the same mistake. Count is not independence.',
      },
      {
        text: 'One of the three reports had to be lying, and a fourth witness would show which one it was.',
        contrast: 'Nobody needed to lie. They were all versions of one account.',
      },
      {
        text: 'All three traced back to one observer, so they share any mistake. An independent witness gives a real check.',
      },
    ],
    principle:
      'Trace quotes, translations and summaries back to the first observer. Independent witnesses give separate checks.',
  },
  57: {
    question:
      'The right rule was in the passages but the answer misquoted it. Why did you not fix the search?',
    choices: [
      {
        text: 'The reader had the correct passage in front of it. I needed to check how it turned that passage into an answer.',
      },
      {
        text: 'The search should have put the rule first. Moving it up the list would have prevented the misquote.',
        contrast: 'If the rule was delivered, the search did its job. The mistake was in using it.',
      },
      {
        text: 'The error could have happened anywhere along the way. There was too little evidence to pick a step to fix.',
        contrast: 'Checking the passages the model received showed where it went wrong.',
      },
    ],
    principle:
      'Check the passages the model received. If the rule is missing, look at the search. If it is there, check how the model used it.',
  },
  58: {
    question: 'Why did you keep the map, the charter and the landing record linked in your answer?',
    choices: [
      {
        text: 'The map alone proved who came home to Greywake, and the other two only added color to the story.',
        contrast:
          'The map only showed Old Reed and Greywake are the same village. Only the landing record shows who came home.',
      },
      {
        text: 'The map, charter and record gave you three independent accounts of the crossing. That was enough agreement to trust it.',
        contrast: 'The count did not matter. Each source answered a different part of the claim.',
      },
      {
        text: 'Each source proved a different part, place, rule and return, so linking them lets each part be checked.',
      },
    ],
    principle:
      'A grounded answer links each claim to the source that supports it, so someone else can verify every part.',
  },
  59: {
    question:
      'Why did you split the wait for the last lantern into time in line and time preparing?',
    choices: [
      {
        text: 'Time to first token covers waiting for a worker plus the worker reading the request and making the first token.',
      },
      {
        text: 'Time to first token is only the worker’s reading time, so the line was split off to keep it out of the measure.',
        contrast: 'The clock starts when you send the request, so time in line counts too.',
      },
      {
        text: 'Time to first token includes how long all the later words take, so the lantern’s whole reply had to be split up.',
        contrast:
          'Later words are measured separately. The first token marks the end of this wait.',
      },
    ],
    principle:
      'Time to first token runs from sending a request to the first token. It includes queue time and preparation.',
  },
  60: {
    question: 'The chant ran at 40 tokens per second. Why did that mean a 25 millisecond gap?',
    choices: [
      {
        text: '40 tokens per second means each token takes 40 milliseconds, and the chant rounds that down to 25.',
        contrast: 'That mixes up rate and gap. Dividing 1,000 milliseconds by 40 gives 25.',
      },
      {
        text: 'Dividing 1,000 milliseconds by 40 tokens gives one token every 25 milliseconds once the reply starts.',
      },
      {
        text: 'The 25 milliseconds includes the wait before the first token, spread evenly across every word of the chant.',
        contrast:
          'The wait for the first token is counted separately. The gap applies only after the reply starts.',
      },
    ],
    principle:
      'Inter-token latency is the gap between tokens. 40 tokens per second means one token every 25 milliseconds.',
  },
  61: {
    question:
      'The big bundle served more calls per minute. Why did you still check the longest wait?',
    choices: [
      {
        text: 'It took longer to finish a large batch, so the tower must have served fewer callers each minute.',
        contrast:
          'The big batch did serve more calls per minute. The cost was how long one caller waited.',
      },
      {
        text: 'The longest wait is the only number that matters, so calls served per minute can be ignored.',
        contrast: 'The number served matters too. Batching is a balance between the two.',
      },
      {
        text: 'Filling a large batch can make an urgent caller wait, so more calls served can hide one long delay.',
      },
    ],
    principle:
      'Batching handles requests together. Check both how many are served and the longest wait.',
  },
  62: {
    question:
      'A finished reply freed its seat and a waiting caller took it. Why did that shorten the queue?',
    choices: [
      {
        text: 'The waiting caller started at once instead of waiting for the whole group to finish.',
      },
      {
        text: 'The other replies paused mid-sentence so the new caller could go first.',
        contrast: 'The other replies kept going. Only the freed seat was reused.',
      },
      {
        text: 'Continuous batching means no call can ever miss its deadline at all.',
        contrast:
          'A busy crew can still miss a deadline. You still check each call’s completion time.',
      },
    ],
    principle:
      'With continuous batching, a finished reply frees its seat immediately for a waiting request.',
  },
  63: {
    question:
      'The brass abacus fit the tower. Why did you test it on the same questions before choosing it?',
    choices: [
      {
        text: 'Fewer bits save memory, but rounding can change an answer, so you compared on the same questions.',
      },
      {
        text: 'The shorter numbers stored the same information. The test only needed to check that the model fit in the tower.',
        contrast:
          'Rounding the stored numbers can change answers. That is why the test was needed.',
      },
      {
        text: 'Quantization makes answers more accurate, so the test on the brass abacus measured how big the gain was.',
        contrast: 'It saves memory, not adds accuracy. The test looked for any loss in quality.',
      },
    ],
    principle:
      'Quantization stores a model’s numbers with fewer bits to save memory. Test it, since rounding can change answers.',
  },
  64: {
    question: 'The model fit when idle. Why did the reliquary run out of room during the rush?',
    choices: [
      {
        text: 'The model itself grows bigger as more people use it, so the rush swelled it past the reliquary’s room.',
        contrast: 'The model’s own block stays the same. The conversations added the extra memory.',
      },
      {
        text: 'Too many requests make the stored numbers less precise, and the extra rounding spills over the reliquary.',
        contrast:
          'Precision did not change. Memory ran out because each conversation needs its own space.',
      },
      {
        text: 'Each active conversation needs space for earlier words, which grows with reply length, on top of the model.',
      },
    ],
    principle:
      'Budget memory for the model and for each active conversation, whose saved details grow as replies get longer.',
  },
  65: {
    question:
      'Each forge worked on different examples. Why did they share their suggested changes, not just their scores?',
    choices: [
      {
        text: 'An error score cannot say which settings to change, so combining suggestions gave every copy one update.',
      },
      {
        text: 'Sharing scores would have been enough, since each forge can work out the fix from the others’ scores.',
        contrast:
          'A score shows how wrong, not what to change. The copies needed the suggested changes.',
      },
      {
        text: 'Each forge holds a different part of the model, so each must send its changes for the others to fill in.',
        contrast: 'Each forge held a full copy. They differed only in the examples they worked on.',
      },
    ],
    principle:
      'In data-parallel training, copies of a model learn from different examples and combine their suggested changes.',
  },
  66: {
    question:
      'Why did splitting the wheel across devices let a calculation run that fit on none of them alone?',
    choices: [
      {
        text: 'Each device ran a full copy of the wheel on different examples, so together they covered more of the work.',
        contrast:
          'That is data parallelism. Here one calculation was split, with each device doing a part.',
      },
      {
        text: 'Each device did part of the calculation and the pieces were combined, so each needed room for only its share.',
      },
      {
        text: 'The devices took turns running the whole calculation, each one resting while another held the full wheel.',
        contrast:
          'Taking turns still needs one device to hold all of it. They worked on pieces instead.',
      },
    ],
    principle:
      'Tensor parallelism gives each device part of a large calculation and combines the pieces afterward.',
  },
  67: {
    question: 'Work piled up at one relay. Why did that handoff slow the whole tower?',
    choices: [
      {
        text: 'The first stage had to wait for the second to finish every request before it could take the next one.',
        contrast:
          'The first stage could start new requests. The pileup came from the slow stage it handed to.',
      },
      {
        text: 'Each relay added a delay. Passing requests through more stages would slow the whole tower by that amount.',
        contrast:
          'Pipelines let stages work on different requests at once. Trouble comes when one stage is much slower.',
      },
      {
        text: 'One stage took much longer than the other, so finished work waited at the handoff before moving on.',
      },
    ],
    principle:
      'In a pipeline, stages pass work along. If one stage is much slower, work piles up at that handoff.',
  },
  68: {
    question:
      'The new furnace was slow on its first request but fine after. Why did you measure startup separately?',
    choices: [
      {
        text: 'A new worker must load the model first, a cold start, while later requests use the worker already ready.',
      },
      {
        text: 'The new furnace was faulty, so its first answer was slow until it fixed itself after warming up.',
        contrast: 'Nothing was broken. Getting ready, like loading the model, simply takes time.',
      },
      {
        text: 'Every request on that furnace pays the same startup delay, so it was measured once and added to each.',
        contrast: 'Later requests reused the ready worker. Only the first one paid for startup.',
      },
    ],
    principle:
      'A cold start is the time a new worker needs, such as loading the model, before its first answer.',
  },
  69: {
    question:
      'Why did closing the portcullis to some calls help urgent callers get answers on time?',
    choices: [
      {
        text: 'Keeping callers in line gave everyone a place. The crew could work through the backlog in the order calls arrived.',
        contrast:
          'Accepting everything made the queue grow, so urgent calls would have missed their deadlines.',
      },
      {
        text: 'Calls came faster than the crew could finish, so slowing new work kept the queue short for urgent ones.',
      },
      {
        text: 'Closing the portcullis makes the crew work faster, because fewer callers at the gate means less distraction.',
        contrast:
          'The crew’s speed did not change. Backpressure only controlled how much work came in.',
      },
    ],
    principle:
      'Backpressure asks senders to slow down or try later so a busy service can still answer on time.',
  },
  70: {
    question:
      'Reading costs one coin per 100 tokens. Writing costs two. Why does reading 100 and writing 200 cost five coins?',
    choices: [
      {
        text: 'Reading costs one coin. Writing two groups of 100 tokens adds four more.',
      },
      {
        text: 'All 300 tokens cost one coin per hundred, and two extra coins were a flat fee added for the exchange.',
        contrast:
          'Writing costs two coins per hundred here, so the 200 output tokens cost four, not two.',
      },
      {
        text: 'The cost depends only on the reply’s length, so the 200 written tokens set the whole price of five coins.',
        contrast: 'Reading the 100 input tokens also cost one coin. Both parts add up.',
      },
    ],
    principle:
      'Cost per request adds input and output, each at its own price. Here one plus four makes five coins.',
  },
  71: {
    question: 'Why did you send one pilot along the new route before the whole fleet?',
    choices: [
      {
        text: 'The new route was expected to fail, so sending one pilot was a way to prove the doubts right.',
        contrast: 'No one expected failure. A canary limits how many are exposed in case it does.',
      },
      {
        text: 'One pilot was enough to prove the route safe forever, so the fleet could follow without more checks.',
        contrast: 'You compared errors and delays first, then chose to expand or roll back.',
      },
      {
        text: 'A small group limits harm if the change fails, and comparing its errors and delays tells you whether to expand.',
      },
    ],
    principle:
      'A canary release gives a new version to a small group, compares it with the old one, then expands or rolls back.',
  },
  72: {
    question:
      'Averages looked healthy, yet a caller got an outdated reply. Why did the request ID find the cause?',
    choices: [
      {
        text: 'It tied that one call to its worker, version and saved answer, revealing an old reply cached along the route.',
      },
      {
        text: 'The reader had never been updated, so the request ID simply showed the old version running on every worker.',
        contrast: 'The reader was updated. The old reply was saved elsewhere along the route.',
      },
      {
        text: 'Averages would have shown the problem if you had waited longer, and the request ID just found it sooner.',
        contrast: 'Healthy averages hid this failure. Following one request was what exposed it.',
      },
    ],
    principle:
      'Observability means following one request through a service, using a request ID, to find where a failure came from.',
  },
  73: {
    question:
      'Total calls handled looked good. Why did you still check each warning’s wait and rerun with a late arrival?',
    choices: [
      {
        text: 'A high total proves every call met its deadline, so the rerun was only a formality for the record.',
        contrast: 'The total looked good while one warning still arrived too late.',
      },
      {
        text: 'A good total can hide one late warning, so you measured each wait, finish time and fuel under a changing load.',
      },
      {
        text: 'Fuel use is the only thing that matters once totals are high, so the rerun was mainly a fuel test.',
        contrast: 'Fuel was one check. Each call’s wait and finish time mattered as much.',
      },
    ],
    principle:
      'Check capacity, cost and each call’s deadline together, and test again when the workload changes.',
  },
};
