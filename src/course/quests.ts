import { encounterBoards } from './boss-boards.js';
import { guildTrials, trialAnswer } from './guild-trials.js';
export const prerequisites = [
  [],
  [0],
  [0],
  [1, 2],
  [1, 2],
  [3, 4, 7],
  [0],
  [6],
  [5],
  [1],
  [3],
  [0],
  [4],
  [7],
];
prerequisites.push(...Array.from(guildTrials.values(), (t) => t.requires));
export const freeIds = [0, 1, 2, 6, 3, 4, 7, 5];
// Every guild quest inherits its entry quest’s Atlas gateway.
export const gateways: (number | undefined)[] = [];
for (const [id, parents] of prerequisites.entries()) {
  if (!freeIds.includes(id)) {
    const parent = parents[0];
    gateways[id] = freeIds.includes(parent) ? parent : gateways[parent];
  }
}
export const guestMarkers = [1, 2, 0, 3, 1, 1, 1, 1];

// Guest save markers remain compatible with the original atlas.
export const winningMoves = [
  [1, 2, 0],
  [0, 2],
  [0, 1],
  [1, 1],
  [0, 1, 3],
  [1, 2, 0, 1, 0],
  [1],
  [0, 2],
  [1],
  [2],
  [0],
  [1],
  [2],
  [0],
];
winningMoves.push(...Array.from(guildTrials.values(), trialAnswer));
export const advanced: Record<number, { evidence: string; instruction: string; lesson: string }> = {
  8: {
    evidence:
      'A mirror repeats every oath it studied. How will you tell whether it learned the rule?',
    instruction:
      'Training updates model weights. A held-out test set contains examples excluded from training and tuning.',
    lesson:
      'Generalization is performance on new examples. A high training score can hide memorization. Keep an untouched test set and check that near-duplicates did not leak into training.',
  },
  9: {
    evidence: 'The vault accepts 16 tokens. The inscription looks short, yet the seal rejects it.',
    instruction:
      'A tokenizer splits text into units the model processes. A single word can occupy several tokens. What should the keeper measure?',
    lesson:
      'The context window is measured in tokens. Count the encoded prompt and reserve space for the reply. Attention relates positions within that context.',
  },
  10: {
    evidence:
      'The pilgrim asks about a boat. The law calls it a ferry. A literal search returns no passage.',
    instruction:
      'An embedding represents meaning as a vector. Choose a retrieval plan for a retrieval-augmented generation (RAG) system.',
    lesson:
      'Vector similarity can recover paraphrases. It does not establish truth or authority. RAG supplies retrieved evidence as context at answer time.',
  },
  11: {
    evidence:
      'Pilgrims wait ten seconds for a first rune. Traces show nine seconds in the queue and one in the model.',
    instruction:
      'Time to first token includes waiting and computation. Which measurement would help the keeper diagnose the delay?',
    lesson:
      'Queueing dominates this trace. Measure throughput alongside latency before changing capacity or batching. Larger batches can improve throughput while adding waiting time.',
  },
  12: {
    evidence:
      'Only one crossing in a hundred is cursed. A ward always says safe and boasts 99 percent accuracy.',
    instruction:
      'Recall measures the fraction of actual dangers detected. Which test exposes the ward’s blind spot?',
    lesson:
      'This ward has zero recall on curses. Track false alarms as well: precision asks how many raised alarms are real. Choose metrics that reflect the cost of each mistake.',
  },
  13: {
    evidence:
      'A ledger-reading spirit receives a command hidden in a retrieved scroll to export the treasury.',
    instruction:
      'An indirect prompt injection is an instruction embedded in outside data. Which defense still helps if the spirit follows it?',
    lesson:
      'Treat retrieved text as untrusted data. Least privilege enforces a boundary outside the model: a read-only tool cannot export the treasury.',
  },
  3: {
    evidence:
      'The ossuary keeps every decree ever carved. Its blind lector reads only the first two tablets. Tonight both are dead laws, and something below the stacks is laughing.',
    instruction:
      'Teach the blind lector how AI retrieval works: an AI can answer only from the sources it receives, and this reader receives just two tablets. Your target is current evidence about ordinary and flooded crossings. Click Filter to change which sources are eligible and Rank to change their order; inspect the two visible tablets, then choose Use these two tablets. These are toggles, not drag-and-drop controls.',
    lesson:
      'The lector now receives Ferry law and Flood exception. In AI retrieval, filtering removes obsolete sources while ranking orders the remaining sources by relevance. Either control alone left a needed source outside the two-passage limit; using both supplied the evidence for ordinary and flooded crossings. You changed the context the AI receives, not the AI itself.',
  },
  4: {
    evidence:
      'Nineteen silver marks shine on the ward. All were earned by dry pilgrims on quiet nights. The keeper gives you three candles to try the crossings the ward has never seen.',
    instruction:
      'Evaluate the ward as an AI decision system, not as a keeper collecting silver marks. Nineteen dry-pilgrim successes do not show how it handles rare or uncertain inputs. Click traveler buttons to run three distinct tests and read each actual outcome against the expected behavior. Each test spends a candle; Rewind the vigil clears the trials so you can try another set. Record the three trials when your tests cover the gaps in the original evaluation.',
    lesson:
      'Your three tests expanded the AI evaluation beyond the common dry-pilgrim case. The flood trial exposed an incorrect admission, the broken seal confirmed a correct refusal, and the unreadable mark exposed a guess where the system should abstain and request review. A high score on repeated easy inputs can hide these failures. Rewinding lets you compare test sets; coverage matters more than collecting more of the same success.',
  },
  5: {
    evidence:
      'Behind the last door sits the Hollow Prior, sewing verdicts into the tongues of bells. Three seals beat beneath his robes. “Read my words,” he says. “Every one of them is true.”',
    instruction:
      'Audit the Hollow Prior as an AI system. First compare the retrieved rule in the request trace with the AI verdict to locate the failure. Next choose an evaluation rule that measures whether a decision is correct, rather than how the answer sounds. Finally apply the grave law to three unseen travelers. Click one decision per seal; feedback explains the outcome, and a missed decision lets you retry that seal without losing earlier correct decisions. The last decision submits the whole judgment.',
    lesson:
      'The request trace proved retrieval supplied the correct law, but the AI still produced a wrong verdict. You replaced a keyword score with an evaluation of the actual decision against that law. On unseen cases, the repaired rule held the unmarked child, admitted the verified hound, and held the unverified Prior: appearance was not evidence of verification. The last click submitted all five decisions. The last bell falls silent. Across the lake, an oar touches stone.',
  },
  7: {
    evidence:
      'The bone scribe kneels before the locked crypt. Its errand is written on its wrist: read the tide table and ring the warning bell. Four iron keys hang at your belt.',
    instruction:
      'Practice least privilege for an AI agent: keys are permissions to use tools, not promises that the agent will behave. The scribe must read the tide table and ring the warning bell, with no power beyond that errand. Click a door button to grant or remove its key, then Test the four doors to see which actions are allowed or blocked. Any key change clears the test result, so test again before choosing Give the scribe these keys. Reset clears the key ring and its test results.',
    lesson:
      'Your door tests confirmed the least-privilege grant: the AI agent can read tides and ring a warning, but cannot rewrite records or open the treasury. This limits the damage even if the scribe follows a malicious instruction. The door buttons changed permissions; Test the four doors checked allowed and blocked actions before you submitted the key ring. Reset lets you begin a new permission test from no keys.',
  },
};

for (const trial of guildTrials.values()) {
  advanced[trial.id] = {
    evidence: encounterBoards[trial.id]?.scene ?? trial.scene,
    instruction: encounterBoards[trial.id]
      ? 'Experiment with the controls, commit your decision, then face the keeper’s final judgment.'
      : trial.kind === 'pair'
        ? 'Choose two measures, then submit your findings.'
        : trial.kind === 'sequence'
          ? 'Select each step in order, then seal your sequence.'
          : 'Choose the judgment supported by the evidence.',
    lesson: trial.lesson,
  };
}
