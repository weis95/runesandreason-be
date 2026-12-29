/**
 * Familiar errands teach instruction-writing. Each brief has one sound
 * instruction and two that fail in a way people commonly get wrong
 * (Zamfirescu-Pereira et al., "Why Johnny Can't Prompt", CHI 2023).
 * The correct index stays on the server until the familiar returns.
 */
export type Flaw = 'vague' | 'negative' | 'example' | 'source' | 'noise' | 'format';

export const flawNames: Record<Flaw, string> = {
  vague: 'No clear goal',
  negative: 'Only “do not” rules',
  example: 'No example to follow',
  source: 'Nothing to check against',
  noise: 'Buried in clutter',
  format: 'No shape for the answer',
};

interface Option {
  text: string;
  /** What the familiar brought back. */
  result: string;
  flaw?: Flaw;
  /** Why it turned out this way, two lines at most. */
  why: string;
}
export interface Errand {
  id: string;
  /** A quest the player must have finished to receive this errand. */
  after: number;
  title: string;
  brief: string;
  options: [Option, Option, Option];
}

export const errands: Errand[] = [
  {
    id: 'flood-summary',
    after: 0,
    title: 'Flood reports for the ferry master',
    brief:
      'Six watchmen sent flood reports tonight. The ferry master must decide by dawn whether to sail.',
    options: [
      {
        text: 'Read the reports and tell me about the flood.',
        result:
          'The flood is a serious natural event. Water levels vary along the river. Several watchmen mentioned rain.',
        flaw: 'vague',
        why: 'The instruction never said who reads the answer or what they must decide, so the familiar wrote about floods in general.',
      },
      {
        text: 'Summarize the six reports for the ferry master, who must decide by dawn whether to sail. Give the highest water level, where it was seen and whether it is rising. End with SAIL or HOLD and one reason.',
        result:
          'Highest: 3.1 m at Senn’s Weir, rising 20 cm an hour (reports 2 and 5). The lower bank is steady. HOLD: the crossing passes the weir within the hour.',
        why: 'It named the reader, the decision, the facts that matter and the shape of the answer, so the familiar had nothing to guess.',
      },
      {
        text: 'Do not be long. Do not guess. Do not leave out the important reports. Do not use difficult words.',
        result: 'Water is high. Some places more. Be careful.',
        flaw: 'negative',
        why: 'Four rules about what to avoid and none about what to produce. The familiar played safe and said almost nothing.',
      },
    ],
  },
  {
    id: 'witness-labels',
    after: 1,
    title: 'Sort the witness accounts',
    brief: 'Forty witness accounts must be sorted into seen, heard and rumour before the hearing.',
    options: [
      {
        text: 'Label each account as seen, heard or rumour. For example: “I watched the bell rope swing” is seen. “The miller told me it swung” is heard. “Folk say it swings at night” is rumour. Return one label per line.',
        result:
          '1 seen · 2 heard · 3 rumour · 4 seen … all forty labelled. Account 17 (“my cousin saw it”) is heard, matching the miller example.',
        why: 'Three short examples showed exactly where the lines fall. The familiar copied the pattern even on the hard cases.',
      },
      {
        text: 'Label each account as seen, heard or rumour.',
        result: 'Account 17, “my cousin saw it”: seen. Account 22, “everyone knows”: heard.',
        flaw: 'example',
        why: 'Without examples the familiar drew its own lines. A cousin’s sighting is second-hand, but nothing showed it that.',
      },
      {
        text: 'Witnesses are important in any hearing, and the river court has a long history going back to the first ferry charter, which was signed in a dry year when the bell was cast from three older bells. Please label the accounts as seen, heard or rumour.',
        result:
          'Several accounts mention the charter. Accounts about the bell’s casting are labelled seen. Others are unclear.',
        flaw: 'noise',
        why: 'The task was buried under history. The familiar treated the charter and the casting as part of the job.',
      },
    ],
  },
  {
    id: 'ledger-check',
    after: 2,
    title: 'Check the toll ledger',
    brief:
      'The toll keeper says forty-two crossings were paid last week. The ferry log is on the shelf.',
    options: [
      {
        text: 'How many crossings were paid last week?',
        result: 'Forty-two crossings were paid last week.',
        flaw: 'source',
        why: 'With no source named, the familiar repeated the number it had heard. Nothing was checked.',
      },
      {
        text: 'Count the paid crossings for last week in the ferry log only. If the log and the toll keeper’s figure of forty-two disagree, list the dates that differ and say which record each comes from.',
        result:
          'The log shows thirty-nine paid crossings. Three tolls dated Thursday have no matching crossing in the log.',
        why: 'It named the record to trust and asked for a comparison, so the familiar could catch the gap instead of repeating the claim.',
      },
      {
        text: 'Check the ledger and let me know.',
        result: 'The ledger looks tidy and the handwriting is clear. Most entries are in ink.',
        flaw: 'vague',
        why: '“Check” never said for what. The familiar checked neatness, not the count.',
      },
    ],
  },
  {
    id: 'harbour-notice',
    after: 6,
    title: 'Post the harbour notice',
    brief: 'A forged seal is circulating. Captains need a notice they can act on at the quay.',
    options: [
      {
        text: 'Write a notice about the forged seal.',
        result:
          'A seal has been forged. This is a serious matter. Everyone should be aware of seals and their importance.',
        flaw: 'format',
        why: 'No reader and no shape, so the familiar wrote an essay. A captain at the quay needs steps.',
      },
      {
        text: 'Write a notice for captains at the quay, under 60 words. Use three numbered steps: how to spot the forged seal, what to do with the papers, and who to tell.',
        result:
          '1 A true seal has seven waves; the forgery has six. 2 Hold the papers and do not load. 3 Tell the harbour clerk at the bell house.',
        why: 'A reader, a length and three named steps. The familiar filled a frame instead of inventing one.',
      },
      {
        text: 'Do not mention the old seal. Do not alarm anyone. Do not use more than a page. Do not name suspects.',
        result: 'Please be mindful of documents. Thank you.',
        flaw: 'negative',
        why: 'Every rule was a restriction. The safest notice that breaks none of them says nothing useful.',
      },
    ],
  },
  {
    id: 'storm-route',
    after: 3,
    title: 'Plan the storm route',
    brief:
      'Two boats must reach the tower before the storm. The pilot has the tide table and the shoal chart.',
    options: [
      {
        text: 'Plan a route for both boats to reach the tower before 21:00 using only the tide table and the shoal chart. Give each leg with its depth, and mark any leg below 1.5 m.',
        result:
          'Leg 1 Quay to Reedbank, 2.4 m. Leg 2 Reedbank to Narrows, 1.2 m, marked: wait for the 19:40 tide. Leg 3 Narrows to tower, 3.0 m.',
        why: 'It named the deadline, the only sources to use and the danger to flag, so the familiar found the shallow leg.',
      },
      {
        text: 'Get the boats to the tower safely and quickly. Use your best judgement.',
        result:
          'Take the shortest line across the shoals. It is quickest and the boats are sturdy.',
        flaw: 'source',
        why: '“Your best judgement” gave no chart to check. The familiar optimized for speed and ignored depth.',
      },
      {
        text: 'Plan the route. The storm is coming, the crew is tired, the lamps need oil, Mara is worried about her mother, the tower bell was recast last spring and the cook wants to know about supper.',
        result:
          'Supper should be early. The lamps need two flasks of oil. The route passes the tower.',
        flaw: 'noise',
        why: 'The real request was one word among six worries. The familiar answered the easiest ones.',
      },
    ],
  },
  {
    id: 'grader-rubric',
    after: 4,
    title: 'Grade the apprentices',
    brief:
      'Twelve apprentices wrote answers about the tide rule. The master wants them graded fairly.',
    options: [
      {
        text: 'Grade the answers.',
        result: 'Answer 3: B+. Answer 7: good effort. Answer 9: 7/10.',
        flaw: 'format',
        why: 'No scale and no criteria, so every grade used a different scale and none can be compared.',
      },
      {
        text: 'Grade each answer from 0 to 3. One point each for: naming the tide rule, giving the flood exception, and citing the ledger. Example: “Cross at low tide unless in flood, per the ledger” scores 3. Return the score and the missing point.',
        result:
          'Answer 3: 2, missing the ledger. Answer 7: 3. Answer 9: 1, missing the exception and the ledger.',
        why: 'A fixed scale, three named criteria and a worked example made the grades consistent and explainable.',
      },
      {
        text: 'Grade each answer from 0 to 3 on how well it explains the tide rule.',
        result: 'Answer 3: 3. Answer 7: 2. Answer 9: 3. (Answers 3 and 9 are long.)',
        flaw: 'example',
        why: 'A scale with no criteria or example. The familiar rewarded length because nothing said what “well” means.',
      },
    ],
  },
];

export function errandById(id: string) {
  return errands.find((e) => e.id === id);
}
