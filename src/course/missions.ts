import { BadRequestException } from '@nestjs/common';
import { aftershocks, partnerRecoveries, sieges } from './aftershocks.js';
import { consequence, policyFor, type Trail } from './consequences.js';
import { crisis, region, stakes } from './districts.js';
import type { Frame } from './encounter-frame.js';
import { explainAnswer, leadFor, retryAdvice } from './feedback.js';
import { guildTrials } from './guild-trials.js';
import {
  chain,
  compare,
  court,
  cut,
  file,
  lab,
  mask,
  shift,
  sort,
  ward,
  type Challenge,
} from './incident-rules.js';
import type { Incident } from './incident.js';
import { hearing, schedule } from './incident.js';
import { blindCrisis, blindTrial, investigations } from './investigations.js';
import { keepsakeFor } from './keepsakes.js';
import { methodsFor } from './methods.js';
import { finales, operations, returns, unsupported } from './operations.js';
import { recordWork } from './puzzle.js';

// Three queries against four-dimensional keys. Divide the dot products by the chosen scale
// and normalize them before mixing the warning levels.
const weights = [
  [3, 0, -1],
  [0, 3, -1],
  [-1, 0, 3],
].flatMap((scores) =>
  [1, 2, 4].map((scale) => {
    const exp = scores.map((n) => Math.exp(n / scale));
    const sum = exp.reduce((a, b) => a + b, 0);
    return exp.map((n) => n / sum);
  }),
);
export const missions: Record<number, Challenge[]> = {
  8: [
    lab(
      'The stranger in the glass',
      'The mirror mistakes Senn for the ferryman. Choose a set of voices and a way to practice. On the ten new voices, get at least eight right with at most one false name.',
      ['Oath book', 'Practice'],
      [
        ['Copies', 'Three villages', 'Court only'],
        ['Recite', 'Vary names'],
      ],
      ['New voices', 'False names'],
      [8, 1],
      [
        [2, 6],
        [4, 4],
        [6, 2],
        [9, 1],
        [5, 4],
        [7, 2],
      ],
      'The test uses people the mirror has never heard. Try more than one village, then compare what happens when you vary the names.',
      'The glass speaks Senn’s name. He offers the chronicles of Greywake.',
    ),
  ],
  14: [
    mask(
      'A page teaches itself',
      'The reader has to guess “west”. Keep every word it would have heard before making that guess.',
      ['At', 'dusk', 'turn', 'west', 'at', 'Greywake'],
      [0, 1, 2],
      'Read from the start and stop just before “west”. Anything after the hidden word would give the reader a look into the future.',
      'The mirror guesses “east”. You uncover “west” and give it a training example.',
    ),
  ],
  15: [
    sort(
      'Two names, one voyage',
      'Keep the dawn voyage for testing. A second title can conceal the same voyage.',
      ['Train', 'Sealed test'],
      [
        ['Noon · boat 4', 0],
        ['Dawn · boat 7', 1],
        ['Morning Watch · copy of boat 7 at dawn', 1],
        ['Dusk · boat 2', 0],
      ],
      'Keep every copy of a voyage on the same side.',
      'The score falls when the mirror loses its duplicate. The voyage mark is all Mara needed.',
    ),
  ],
  16: [
    chain(
      'One turn of the wheel',
      'Take one step downhill from the mirror’s current prediction. Stop before training again.',
      [
        'Adjust weights against the slope',
        'Measure the prediction error',
        'Erase the examples',
        'Predict the next word',
        'Find the gradient',
      ],
      [3, 1, 4, 0],
      'Measure loss before tracing the slope back to the weights.',
      'The next guess moves toward “west”. A second turn is now a separate experiment.',
    ),
  ],
  17: [
    compare(
      'Stop the needle jumping',
      'Compare runs from the same starting point. Find the smallest validation error without repeated overshoots.',
      ['Error', 'Overshoots'],
      [
        ['Step 1', 8, 0],
        ['Step 4', 2, 1],
        ['Step 12', 1, 5],
        ['Step 20', 12, 9],
      ],
      1,
      'A large update can cross the valley and climb the opposite wall.',
      'One overshoot remains. The crucible cools before the next firing.',
      false,
    ),
  ],
  18: [
    file(
      'The winter census',
      'The book covers summer crews on both banks. Find the two missing winter groups.',
      [
        ['West market', 'Midsummer traders from the upper bank.'],
        ['Ice fishers', 'Lower bank families living on the frozen river.'],
        ['Spring pilots', 'Upper bank deliveries after thaw.'],
        ['Snowbound keepers', 'Upper bank watch during the winter closure.'],
      ],
      [1, 3],
      'Look for a season and both sides of the river.',
      'The winter crews speak. The mirror has never heard their word for a landing.',
    ),
  ],
  19: [
    sort(
      'Whose rescue counts?',
      'The scribes agree that only a named passenger seen ashore counts as home. Regrade their book.',
      ['Dispatched', 'Home', 'Unknown'],
      [
        ['Rook · aboard a departing boat', 0],
        ['Iris · seen at the dock after crossing', 1],
        ['Unsigned smudge', 2],
        ['Ren · launch receipt only', 0],
        ['Mara · signed in ashore', 1],
      ],
      'A boat leaving proves a dispatch. Who saw a passenger return?',
      'Two scribes finally agree. One old receipt has no matching return.',
    ),
  ],
  20: [
    compare(
      'Save the best mirror',
      'Stop at the best validation checkpoint before the coal runs out. The final book stays sealed.',
      ['Validation loss', 'Coal'],
      [
        ['Dawn', 12, 1],
        ['Noon', 6, 3],
        ['Dusk', 3, 4],
        ['Midnight', 7, 5],
        ['Second dawn', 2, 8],
      ],
      5,
      'Training improved every hour. Validation stopped improving sooner.',
      'The dusk mirror survives. The independent book remains unopened.',
      false,
    ),
  ],
  21: [
    lab(
      'A mirror too small',
      'Change the size and training time independently. Bring down both losses on the same examples.',
      ['Capacity', 'Passes'],
      [
        ['Tiny', 'Broad', 'Vast'],
        ['One', 'Four'],
      ],
      ['Training loss', 'Validation loss'],
      [3, 4],
      [
        [12, 14],
        [10, 12],
        [6, 8],
        [3, 4],
        [4, 6],
        [1, 7],
      ],
      'When both losses stay high, compare a larger model at the same duration.',
      'A broader mirror learns the pattern. The largest one starts memorizing.',
      [true, true],
    ),
  ],
  22: [
    sort(
      'After the room goes dark',
      'Separate what changes the model from what disappears when the room is cleared.',
      ['One request', 'Weight update'],
      [
        ['Example pasted in the question', 0],
        ['Lesson used for a gradient step', 1],
        ['A temporary instruction', 0],
        ['Extra training on dialect pairs', 1],
      ],
      'Look for training that modifies a parameter.',
      'Senn leaves. The mirror still understands the dialect he helped teach.',
    ),
  ],
  23: [
    mask(
      'Fit the bellows',
      'Keep the base frozen. Expose only the two small adapter matrices to the optimizer.',
      ['Base weights', 'Adapter A', 'Token table', 'Adapter B', 'Output head'],
      [1, 3],
      'The adapter contributes a small learned change beside a fixed base.',
      'Exchange the attachment and the court dialect returns without a full recast.',
    ),
  ],
  24: [
    compare(
      'Over the mountain',
      'The tower has a fixed supply of coal. Compare the readers and choose the one that gets the most answers right within budget.',
      ['Correct / 100', 'Coal per shift'],
      [
        ['Teacher', 97, 16],
        ['Small pupil', 90, 4],
        ['Distilled pupil', 94, 6],
        ['Large pupil', 95, 9],
      ],
      6,
      'Distillation can move some of the teacher’s skill to a cheaper student. Compare on the same requests.',
      'The pupil takes the ridge. It handles familiar calls cheaply but still struggles with winter names.',
    ),
  ],
  25: [
    lab(
      'The forgotten tongue',
      'Call back the ferryman after teaching Greywake speech. Keep both dialects working.',
      ['Practice mix', 'Update'],
      [
        ['Greywake only', 'Shared', 'Old only'],
        ['Gentle', 'Hard'],
      ],
      ['Old / 10', 'New / 10'],
      [8, 8],
      [
        [6, 9],
        [2, 10],
        [9, 8],
        [7, 9],
        [10, 3],
        [10, 2],
      ],
      'Replay older examples during the new training run.',
      'The ferryman and Senn can both call for a boat.',
      [false, false],
    ),
  ],
  26: [
    lab(
      'A rare cry',
      'The watch heard ten real cries and twenty harmless calls. Set how much a missed cry costs and when the bell should ring. Meet both limits.',
      ['Miss weight', 'Alarm cutoff'],
      [
        ['Ordinary', 'Double', 'Fivefold'],
        ['Low', 'High'],
      ],
      ['Cries caught', 'False alarms'],
      [8, 3],
      [
        [6, 3],
        [4, 1],
        [9, 3],
        [7, 1],
        [10, 8],
        [8, 3],
      ],
      'Training changes the scores. Lowering the cutoff changes which scores ring the bell. Check both kinds of error.',
      'The mirror hears the quiet calls. The Tribunal agrees to review the extra alarms.',
    ),
  ],
  27: [
    mask(
      'Record a repeatable firing',
      'Keep all four details needed to rerun this training recipe. The fuel setting is the only variable you will change.',
      [
        'Initial weights',
        'Chimney color',
        'Data version',
        'Random seed',
        'Batch order',
        'Keeper name',
      ],
      [0, 2, 3, 4],
      'Reproduce the starting state, examples, order and randomness.',
      'Two smiths can now reproduce the result and isolate the effect of one change.',
    ),
  ],
  28: [
    compare(
      'I · Seal the checkpoint',
      'Keep the final test sealed. Compare earlier practice runs and choose the mirror with the fewest mistakes within the coal budget.',
      ['Validation errors', 'Coal'],
      [
        ['Early', 9, 2],
        ['Steady', 3, 5],
        ['Overfit', 8, 6],
        ['Colossal', 1, 11],
      ],
      6,
      'Cross out runs that use too much coal. Among the ones left, look for the smallest number of mistakes. Pick that run last.',
      'The steady checkpoint is locked.',
      false,
    ),
    file(
      'II · Open the village book',
      'Find the two independent tests the Smith never saw.',
      [
        ['Morning Watch', 'A renamed training voyage.'],
        ['Greywake', 'Independent households recorded after training.'],
        ['Dock test', 'Used to select the checkpoint.'],
        ['North ridge', 'Sealed by another keeper before the trial.'],
      ],
      [1, 3],
      'Keep selection data and duplicates out of the final test.',
      'Both villages expose a mistake hidden by the training labels.',
    ),
    sort(
      'III · Correct the tally',
      'Restore the independent record before releasing the mirror.',
      ['Confirmed', 'Needs a witness'],
      [
        ['Boat 9 dispatched', 1],
        ['Mara stepped ashore', 0],
        ['Senn signed in at the landing', 0],
        ['Toll receipt only', 1],
      ],
      'Look for an arrival, not a stamp.',
      'The Smith admits that “sent” was once used as a training label for “rescued”.',
    ),
  ],
  9: [
    cut(
      'Sixteen cuts',
      'Only four spaces remain. Build the word below from four pieces in order. Each piece takes one space, however many letters it holds.',
      ['RE', 'FI', 'LIGH', 'T', 'FIR', 'LIT'],
      [1, 0, 2, 3],
      'Look for a piece that fits the end of the word. Count the spaces you have left for the beginning.',
      'The receiver lights four spaces for one word. Senn recognizes the signal.',
    ),
  ],
  29: [
    cut(
      'The old spelling',
      'Fit the village name into three available stamps. Each stamp works once.',
      ['GRE', 'EY', 'WA', 'GR', 'KE', 'YWA'],
      [0, 5, 4],
      'Look for a piece that crosses the boundary between the two halves.',
      'Greywake fits the door. Its old spelling survives in the archive.',
    ),
  ],
  30: [
    chain(
      'Who rescues whom?',
      'Mara must rescue Orren before night. Put the four strips in order.',
      ['Orren', 'before night', 'Mara', 'rescues', 'after night'],
      [2, 3, 0, 1],
      'The subject acts on the object. Place the deadline last.',
      'The same names now send the right person out of the hall.',
    ),
  ],
  31: [
    mask(
      'Through the veil',
      'Show every token allowed when predicting “bank” from left to right.',
      ['Land', 'on', 'the', 'west', 'bank', 'only'],
      [0, 1, 2, 3],
      'Hide the answer and everything that follows it.',
      'The perfect apprentice falters as soon as tomorrow’s words disappear.',
    ),
  ],
  32: [
    file(
      'A thread of silver',
      'Move the note between the two stories. Both readings sound plausible. Pin two records that prove who actually steered.',
      [
        ['East log', 'Orren waited on the shore.'],
        ['Crew list', 'Only Mara and Senn sailed.'],
        ['Lamp book', 'The signal burned all night.'],
        ['Witness', 'Senn was below deck for the whole crossing.'],
      ],
      [1, 3],
      'Narrow the candidates, then eliminate the one who could not steer.',
      'The thread leads to Mara. Attention can connect a pronoun to earlier context.',
    ),
  ],
  33: [
    lab(
      'The three mirrors',
      'Give the west bank at least 60% of the signal. The other two sources together need at least 25%. Try a question, then change how much the scores are divided by.',
      ['Query', 'Divide scores by'],
      [
        ['West', 'East', 'Tower'],
        ['1', '2', '4'],
      ],
      ['West share %', 'Other sources %'],
      [60, 25],
      weights.map((w) => [Math.round(w[0] * 100), Math.round((1 - w[0]) * 100)]),
      'Choose the bank you want to favor. A larger divisor spreads the signal more evenly. Watch both percentages as you change it.',
      'The west bank carries most of the signal, but the other stations can still get a warning through.',
      [false, false],
    ),
  ],
  34: [
    lab(
      'Draw from the urn',
      'The chant has room for four symbols. Adjust the urn so at least three different symbols can still be drawn. Draw a sample to test it.',
      ['Candidate pool', 'Output limit'],
      [
        ['One', 'Three', 'Five'],
        ['Four', 'Eight'],
      ],
      ['Candidates', 'Tokens'],
      [3, 4],
      [
        [1, 4],
        [1, 8],
        [3, 4],
        [3, 8],
        [5, 4],
        [5, 8],
      ],
      'The pool controls which symbols you might draw. The other setting controls how many you draw. Repeats are allowed.',
      'A second draw can differ even under the same length cap.',
    ),
  ],
  35: [
    compare(
      'Cold and confidently wrong',
      'The witness saw the west bank. Compare how often each setting got the direction right in ten attempts. Keep within the limit on different answers.',
      ['Correct / 10', 'Distinct readings'],
      [
        ['Ice', 0, 1],
        ['Cool', 9, 2],
        ['Warm', 6, 3],
        ['Hot', 4, 5],
      ],
      3,
      'A repeated wrong direction is still wrong.',
      'The frozen mirror points east ten times. One witness exposes its error.',
    ),
  ],
  36: [
    mask(
      'Save a seat for the reply',
      'You have six spaces for the message and reply together. Keep four words that preserve both the destination and the restriction.',
      ['Please', 'Moor', 'only', 'at', 'Greywake', 'thanks'],
      [1, 2, 3, 4],
      'Leave the instruction intact and remove courtesy words.',
      'The reply fits. A clerk marks the new passage limit for the Library.',
    ),
  ],
  37: [
    compare(
      'The distant seal',
      'Choose two scrolls of the same length. Compare where the rule appears and how often the reader missed it. Select the position with the most misses last.',
      ['Misses / 20', 'Scroll length'],
      [
        ['Opening', 1, 80],
        ['Middle', 9, 80],
        ['End', 2, 80],
        ['Longer opening', 11, 150],
      ],
      80,
      'Change position alone. Keep the question and total length fixed.',
      'The middle is a blind spot for this oracle. Future orders repeat critical limits at the edge.',
    ),
  ],
  38: [
    mask(
      'Senn’s raven',
      'The raven can carry five strips. Preserve the command and its only exception.',
      ['Row', 'with haste', 'unless', 'the', 'river', 'floods'],
      [0, 2, 3, 4, 5],
      'Read your shortened order once for a normal day and once for a flood. Does the pilot know when to do something different?',
      'Senn learns a short signal that keeps the exception. He can use it in the final storm.',
    ),
  ],
  39: [
    sort(
      'Empty seats',
      'Assign the cause of each hidden position in a padded causal sequence.',
      ['Visible', 'Padding', 'Future'],
      [
        ['Real word before cursor', 0],
        ['Unused slot', 1],
        ['Next real word', 2],
        ['Current input word', 0],
        ['Blank filler', 1],
      ],
      'Padding hides empty positions. Causality hides later real words.',
      'The oracle sees every earlier word and no blank seats.',
    ),
  ],
  40: [
    chain(
      'One more word',
      'Run exactly one decoding step and prepare its result for the next turn.',
      [
        'Append chosen token',
        'Read current prefix',
        'Choose from scores',
        'Predict scores',
        'Start a new prompt',
      ],
      [1, 3, 2, 0],
      'Each sampled token becomes part of the next input.',
      'A premature “safe” becomes part of the next prediction. The keeper rewinds it.',
    ),
  ],
  41: [
    mask(
      'A shared opening',
      'The first message says “To the keeper at West Quay”. The next says “To the keeper at East Quay”. Keep only reusable prefix positions.',
      ['To', 'the', 'keeper', 'at', 'West', 'Quay'],
      [0, 1, 2, 3],
      'Later positions depend on the earlier words, even when the last word matches.',
      'Four positions can be reused. The Spire receives a shorter preparation time.',
    ),
  ],
  42: [
    file(
      'The painted word',
      'Pin the two maps that isolate the effect of the flag. Keep the viewpoint and question fixed.',
      [
        ['Dawn', 'West view · red flag · “Which bank?”'],
        ['Fog', 'East view · blue flag · “Which bank?”'],
        ['Dusk', 'West view · blue flag · “Which bank?”'],
        ['Rain', 'West view · red flag · “Is it safe?”'],
      ],
      [0, 2],
      'Change one visual feature while keeping the prompt and rest of the map identical.',
      'The same answer comes back for both flags. Senn requests a second reading.',
    ),
  ],
  43: [
    cut(
      'I · An urgent message',
      'Preserve the negative command in four pieces.',
      ['NOT', 'R', 'DO', 'ROW', 'T', 'NO'],
      [2, 5, 4, 3],
      'Split the negative into two stamps.',
      'The Keeper can read the prohibition.',
    ),
    mask(
      'II · The last line',
      'Save a complete five-strip warning. The tide exception must remain.',
      ['Boat 4', 'dear friend', 'must wait', 'unless', 'tide', 'falls'],
      [0, 2, 3, 4, 5],
      'Remove the greeting before the exception.',
      'The vessel stays at its mooring.',
    ),
    sort(
      'III · Silence is evidence',
      'Release only complete reports. Defer any ruling whose support was cut.',
      ['Release', 'Defer'],
      [
        ['Landing confirmed by the shore crew', 0],
        ['Launch complete, arrival…', 1],
        ['Row unless…', 1],
        ['Crew accounted for on both banks', 0],
      ],
      'A cut qualification can reverse an order.',
      'Under the erased sentence the Keeper finds two words. Arrival unconfirmed.',
    ),
  ],
  10: [
    file(
      'A boat without a name',
      'Mara asked about a boat on the east bank this summer. Prove what rule applies. ',
      [
        ['Toll cart', 'Rates for land carts.'],
        [
          'Ferry charter',
          'A ferry is a passenger boat. Summer crossings follow the district annex.',
        ],
        ['West annex', 'Open all summer on the west bank.'],
        ['East annex', 'East ferries must wait during a flood.'],
      ],
      [1, 3],
      'Match meaning before checking the local exception.',
      'A second name for the ferry leads Mara to the missing district.',
    ),
  ],
  44: [
    mask(
      'Cut the decree',
      'Keep one complete four-strip flood rule in a single passage.',
      [
        'Hall records',
        'Boats may sail',
        'except',
        'when the watch',
        'reports flood',
        'Tolls follow',
      ],
      [1, 2, 3, 4],
      'The exception belongs beside the main rule.',
      'The shorter decree fits the Vault with the restriction intact.',
    ),
  ],
  45: [
    chain(
      'Move the lanterns',
      'Move to a new embedding model without mixing incompatible vectors.',
      [
        'Switch traffic together',
        'Compare queries on a separate new index',
        'Keep serving the old index',
        'Discard the old index first',
        'Embed the collection with the new model',
      ],
      [2, 4, 1, 0],
      'Keep one working path until queries and records share the new space.',
      'The missing shelf reappears in the new catalogue.',
    ),
  ],
  46: [
    cut(
      'A relic with a number',
      'Restore the literal seal. Several similar descriptions refer to other boats.',
      ['F', '-', 'VII', 'VI', 'ERRY', 'RRY'],
      [0, 4, 1, 2],
      'Literal identifiers reward exact matches.',
      'The original permit emerges beneath the seventh stamp.',
    ),
  ],
  47: [
    sort(
      'Two nets',
      'Sort each hit by how it matches the query “boat VII”. The manifest calls boats ferries.',
      ['Exact VII only', 'Meaning only', 'Both'],
      [
        ['Volume VII · grain', 0],
        ['Ferry VII', 2],
        ['Passenger ferry', 1],
        ['Tax VII', 0],
        ['Skiff VII', 2],
      ],
      'The numeral is the literal clue. The vessel type is the semantic one.',
      'Two nets recover the exact permit and the alias without counting either twice.',
    ),
  ],
  48: [
    chain(
      'The second reader',
      'The law is missing from the shortlist. Help the judge recover it before ranking.',
      [
        'Rerank candidates',
        'Expand the initial search',
        'Send the best two',
        'Check the law entered the pool',
        'Sort the empty shortlist',
      ],
      [1, 3, 0, 2],
      'No reranker can promote a passage it never sees.',
      'The flood law enters the judge’s hands.',
    ),
  ],
  49: [
    mask(
      'Recall at five',
      'There are four relevant tablets in the archive. Keep every relevant hit within the first five results.',
      ['1 · Ferry law', '2 · Song', '3 · Toll rule', '4 · Poem', '5 · Flood law', '6 · Permit'],
      [0, 2, 4],
      'The relevant set contains the two laws, the toll rule and the permit. Ignore results below rank five.',
      'You found three of four relevant records. Recall at five is 75%.',
    ),
  ],
  50: [
    compare(
      'Race the catalogues',
      'Compare where the first useful result appears. An earlier place is better. Choose the best catalogue you can afford to read.',
      ['First useful rank', 'Reading cost'],
      [
        ['North', 5, 1],
        ['East', 2, 3],
        ['Crown', 1, 7],
        ['West', 4, 2],
      ],
      3,
      'Rank two earns one half. Rank four earns one quarter.',
      'The eastern catalogue earns one half. A useful first hit can still miss a second source.',
      false,
    ),
  ],
  51: [
    ward(
      'The rusted seal',
      'Keep only records that legally govern the east bank today.',
      ['East jurisdiction', 'Gold seal', 'Current edition', 'Map attached'],
      [
        ['East charter · current', [0, 2], true],
        ['East map · repealed', [0, 1, 3], false],
        ['West law · current', [1, 2, 3], false],
        ['East annex · current', [0, 1, 2], true],
      ],
      'A bright seal can mark a repealed decree.',
      'The court opens the local edition.',
    ),
  ],
  52: [
    sort(
      'The empty shelf',
      'Rule only on current local evidence that directly answers the question.',
      ['Rule', 'Ask a witness'],
      [
        ['Current local tide rule for a tide question', 0],
        ['New law from another province', 1],
        ['Only an expired charter', 1],
        ['Signed local notice naming this landing today', 0],
      ],
      'Related information can still be insufficient.',
      'One unresolved request brings a living witness to the archive.',
    ),
  ],
  53: [
    file(
      'A borrowed citation',
      'Prove both that boat 7 departed and that Mara returned.',
      [
        ['Keeper', 'Boat 7 left the quay at six.'],
        ['Clerk', 'All crews were ordered home.'],
        ['Dock witness', 'Mara stepped from boat 7 at eight.'],
        ['Oarsman', 'Mara intended to return.'],
      ],
      [0, 2],
      'Intent is weaker evidence than observation.',
      'The ledger separates boat sent from passengers arrived.',
    ),
  ],
  54: [
    chain(
      'A divided decree',
      'Follow the old name to the current rule.',
      [
        'Read the Greywake decree',
        'Find Old Reed in the survey',
        'Verify the current district',
        'Read the border index for its new name',
        'Use an unrelated town charter',
      ],
      [1, 3, 2, 0],
      'Each result should supply the key to the next search.',
      'Old Reed and Greywake are the same village.',
    ),
  ],
  55: [
    sort(
      'After the repeal',
      'Bring a live index up to revision 4 without disturbing other districts.',
      ['Remove', 'Index', 'Keep'],
      [
        ['East charter v3 · repealed', 0],
        ['East charter v4 · new', 1],
        ['West annex · unchanged', 2],
        ['Duplicate v3 fragment', 0],
        ['New v4 exception', 1],
      ],
      'Remove stale fragments as well as adding new text.',
      'A version mark travels with every copy to the Spire.',
    ),
  ],
  56: [
    file(
      'Independent voices',
      'Fill three seats with independent evidence. Prefer originals to copies.',
      [
        ['Watch log', 'Original note from the tower.'],
        ['Herald', 'Reprint of the watch log.'],
        ['Pilot', 'Firsthand account from the boat.'],
        ['Gazette', 'A translation of the watch log.'],
        ['Shore tally', 'Original count on land.'],
      ],
      [0, 2, 4],
      'Trace repeated claims back to their first source.',
      'Three witnesses replace a roomful of echoes.',
    ),
  ],
  57: [
    sort(
      'Trace the failure',
      'Locate the first broken step of each request.',
      ['Retrieval', 'Answer', 'No failure'],
      [
        ['Source missing from shortlist', 0],
        ['Current law supplied, opposite claim made', 1],
        ['Source and ruling agree', 2],
        ['Only obsolete hits', 0],
        ['Correct citation attached to invented claim', 1],
      ],
      'Check what reached the reader before judging the reader.',
      'The keeper repairs only the part that failed.',
    ),
  ],
  58: [
    file(
      'I · Establish jurisdiction',
      'Connect Old Reed to the current eastern charter.',
      [
        ['Revised survey', 'Old Reed is now Greywake in East.'],
        ['Old deed', 'Old Reed once belonged to West.'],
        ['East charter', 'Version 4 covers Greywake.'],
        ['Copy', 'Version 2 was repealed.'],
      ],
      [0, 2],
      'Start with the new boundary.',
      'The judge accepts the district.',
    ),
    ward(
      'II · Remove stale copies',
      'Keep only evidence that applies to this bank under the current charter. Choose two checks that agree with every ruling.',
      ['Official seal', 'East', 'Version 4', 'Copy'],
      [
        ['New survey', [1, 2], true],
        ['Old eastern deed', [0, 1, 3], false],
        ['Western law', [0, 2], false],
        ['Active annex', [0, 1, 2], true],
      ],
      'Both place and edition must match.',
      'The operative law is on the stand.',
    ),
    chain(
      'III · Locate the missing page',
      'Trace the household from its old name to physical proof.',
      [
        'Check the dock manifest',
        'Find Old Reed in the survey',
        'Open Greywake’s ledger',
        'Follow the boat reference',
        'Accept the dispatch alone',
      ],
      [1, 2, 3, 0],
      'A reference is an invitation to inspect the next record.',
      'The Archivist finds a signed dispatch filed where a landing record should be.',
    ),
  ],
  11: [
    lab(
      'Nine seconds in line',
      'Orren has ten seconds to send a warning. Get the first word out in five seconds on four coal.',
      ['Workers', 'Pen'],
      [
        ['One', 'Two', 'Three'],
        ['Ordinary', 'Fast'],
      ],
      ['Seconds to first word', 'Coal'],
      [5, 4],
      [
        [10, 2],
        [9.5, 4],
        [5, 4],
        [4.5, 6],
        [3, 6],
        [2.5, 8],
      ],
      'Nine seconds waiting and one writing. Reduce the wait first.',
      'A second worker halves the delay without replacing the pen.',
      [true, true],
    ),
  ],
  59: [
    sort(
      'The last lantern',
      'Rebuild the trace of a late warning.',
      ['Queue', 'First word', 'Decoding'],
      [
        ['No worker available', 0],
        ['Processing prompt after admission', 1],
        ['Generating word 12', 2],
        ['Waiting for a free seat', 0],
        ['Computing the initial token', 1],
      ],
      'The first response includes the wait and the initial work.',
      'Orren finds the gap between arriving and being admitted.',
    ),
  ],
  60: [
    sort(
      'Conduct the chant',
      'Match each worker to its time per token. Divide a thousand milliseconds by tokens per second.',
      ['25 ms', '50 ms', '100 ms'],
      [
        ['North · 10 tokens/s', 2],
        ['West · 40 tokens/s', 0],
        ['South · 20 tokens/s', 1],
        ['East · 40 tokens/s', 0],
      ],
      'Token rate and time per token move in opposite directions.',
      'The west worker speaks forty tokens in a second.',
    ),
  ],
  61: [
    lab(
      'The bundled torches',
      'Move at least thirty messages. No urgent call can wait more than six beats.',
      ['Batch', 'Wait'],
      [
        ['Two', 'Four', 'Eight'],
        ['Send now', 'Fill first'],
      ],
      ['Messages', 'Latency'],
      [30, 6],
      [
        [20, 2],
        [25, 4],
        [31, 5],
        [38, 8],
        [39, 9],
        [45, 13],
      ],
      'Filling every seat improves throughput but can make an early arrival wait.',
      'A warning gets through before the last boat leaves.',
    ),
  ],
  62: [
    shift(
      'Moving caravan',
      'Put the calls in order so every call finishes by its deadline. A worker starts the next call as soon as a seat opens.',
      2,
      [
        ['Harvest', 4, 7],
        ['Distress', 1, 1],
        ['East law', 2, 3],
        ['Courier', 3, 5],
      ],
      'Start the urgent call beside the courier. Reuse its short slot.',
      'The tower takes a new message while the long chant continues.',
    ),
  ],
  63: [
    compare(
      'Brass weights',
      'Compare the readers on the mountain tower. Pick the most accurate one that fits in memory.',
      ['Correct / 100', 'Memory GB'],
      [
        ['Full', 97, 16],
        ['Eight bit', 96, 8],
        ['Four bit', 87, 4],
        ['Mixed', 95, 9],
      ],
      8,
      'A smaller representation still needs a measured quality check.',
      'The ridge gets the eight-bit build with one fewer correct reading.',
    ),
  ],
  64: [
    lab(
      'The crowded reliquary',
      'Reserve two units of a sixteen-unit tower for emergencies. Fit three concurrent requests.',
      ['Context', 'Workers'],
      [
        ['Short', 'Long', 'Epic'],
        ['Two', 'Three'],
      ],
      ['Concurrent', 'Memory used'],
      [3, 14],
      [
        [2, 9],
        [3, 12],
        [2, 12],
        [3, 16],
        [2, 15],
        [3, 20],
      ],
      'Every active sequence needs memory in addition to shared weights.',
      'Short messages leave room for a sudden distress call.',
    ),
  ],
  65: [
    chain(
      'Four forges',
      'Run one training update across data-parallel replicas.',
      [
        'Synchronize gradients',
        'Give each copy a different batch',
        'Update every copy equally',
        'Start with identical weights',
        'Discard all but one batch',
      ],
      [3, 1, 0, 2],
      'Different examples contribute to a common update.',
      'The copies stay aligned while reading different examples.',
    ),
  ],
  66: [
    sort(
      'Divide the wheel',
      'Send each proposal to the right parallel system.',
      ['Tensor split', 'Full replicas', 'Pipeline'],
      [
        ['Split one oversized matrix', 0],
        ['Copy a whole model to two workers', 1],
        ['Assign early and late layers to separate towers', 2],
        ['Divide the same layer across devices', 0],
      ],
      'Tensor parallelism divides work within a layer.',
      'The oversized wheel turns across both towers.',
    ),
  ],
  67: [
    shift(
      'Feed the relay',
      'Two workers share one line of calls. Queue the calls so each finishes on time. Watch when each worker becomes free.',
      2,
      [
        ['Long relay', 4, 6],
        ['Gate', 2, 2],
        ['Ridge', 3, 5],
        ['Spark', 1, 2],
      ],
      'Start the two short packets. A slow stage can leave later workers idle.',
      'No packet misses the next relay.',
    ),
  ],
  68: [
    compare(
      'The sleeping furnace',
      'Find the shortest startup that leaves a reserve inside the fuel limit. Compare the same cold request.',
      ['First word seconds', 'Idle coal'],
      [
        ['Cold', 15, 0],
        ['Loaded', 6, 3],
        ['Warm', 2, 5],
        ['Always hot', 1, 9],
      ],
      5,
      'Separate loading and warmup from normal decoding.',
      'The night shift can keep one warm worker waiting.',
      false,
    ),
  ],
  69: [
    shift(
      'The portcullis',
      'Sustained arrivals exceed capacity. Push the routine request to the end of the shift.',
      1,
      [
        ['Market', 2, 8],
        ['Beacon', 1, 1],
        ['Pilot', 2, 4],
        ['Mara', 1, 3],
      ],
      'Admit time-sensitive work first and let the market wait for the next window.',
      'The market waits. The crew gets a warning in time.',
    ),
  ],
  70: [
    compare(
      'Amber ledger',
      'Each call uses one coin per hundred input tokens and two per hundred output tokens. Pick the cheapest call that meets the time limit.',
      ['Coins', 'Beats'],
      [
        ['400 in · 200 out', 8, 3],
        ['200 in · 200 out', 6, 4],
        ['100 in · 100 out', 3, 7],
        ['100 in · 200 out', 5, 5],
      ],
      5,
      'Use measured input and output charges separately.',
      'Five coins buy an answer before the tide turns.',
      false,
    ),
  ],
  71: [
    chain(
      'The canary bell',
      'Expose only a small share of crews to a new release. Define the stop condition before anyone receives it.',
      [
        'Measure against the current build',
        'Route a small share',
        'Set the rollback threshold',
        'Roll back on a breach',
        'Send all traffic first',
      ],
      [2, 1, 0, 3],
      'Decide what counts as a failure before beginning the trial.',
      'Orren adds a release stop that the Tribunal can use.',
    ),
  ],
  72: [
    file(
      'Blackout at West',
      'Recover the two matching spans for request 41. Which version did it read?',
      [
        ['East · 14', 'Queue 6 s. Document v4.'],
        ['West · 41', 'Queue 1 s. Opened reader B.'],
        ['Reader A · 14', 'Returned v4.'],
        ['Reader B · 41', 'Returned v3 after 1 s.'],
      ],
      [1, 3],
      'Follow the request number across the worker boundary.',
      'A fast tower served an old law. Its version mark leads to the Library.',
    ),
  ],
  73: [
    lab(
      'I · Fund the night shift',
      'Choose a crew size and batch size. Handle at least 42 calls per beat using no more than nine coal.',
      ['Workers', 'Batch'],
      [
        ['One', 'Two', 'Three'],
        ['Small', 'Large'],
      ],
      ['Calls per beat', 'Coal'],
      [42, 9],
      [
        [13, 3],
        [22, 4],
        [30, 7],
        [44, 9],
        [48, 11],
        [62, 14],
      ],
      'Throughput must keep up with incoming calls.',
      'Two workers remain when the ridge tower goes out.',
    ),
    shift(
      'II · The dark tower',
      'Dispatch the five surviving messages before their signals die.',
      2,
      [
        ['Toll', 3, 7],
        ['Ridge', 1, 1],
        ['Rescue', 2, 3],
        ['Wind', 2, 2],
        ['Dock', 2, 5],
      ],
      'Begin the two earliest deadlines together.',
      'The last boat receives its call.',
    ),
    file(
      'III · The missing acknowledgment',
      'Find two traces proving the wait comes after dispatch.',
      [
        ['Request 7', 'Sent at beat 2.'],
        ['Request 8', 'Queued at beat 3.'],
        ['Return 7', 'Confirmed at beat 12.'],
        ['Return 8', 'Confirmed at beat 5.'],
      ],
      [0, 2],
      'Follow the long gap for the same request.',
      'The Warden shows the all-clear at beat 4. The landing came eight beats later.',
    ),
  ],
  12: [
    sort(
      'A perfect record',
      'Sort the four reports. A curse with an alarm was caught. A curse without an alarm was missed. Travelers without a curse belong in Safe.',
      ['Caught', 'Missed', 'Safe'],
      [
        ['Dock · curse, no alarm', 1],
        ['Inn · safe, no alarm', 2],
        ['West · curse, no alarm', 1],
        ['Hill · safe, no alarm', 2],
      ],
      'Read each report in two steps. Was the traveler carrying a curse? If so, did the bell ring?',
      'Both curses went unheard. The silent bell caught zero of two.',
    ),
  ],
  74: [
    mask(
      'Hear the accused',
      'Five people appear in the ledger. Keep everyone an alarm actually stopped to form the denominator for precision.',
      [
        'Mara · alarm, safe',
        'Iris · clear, safe',
        'Orren · alarm, curse',
        'Senn · alarm, safe',
        'Ren · clear, curse',
      ],
      [0, 2, 3],
      'Precision asks what fraction of the alarms were justified.',
      'One of three stops was justified. The other two families demand a hearing.',
    ),
  ],
  75: [
    mask(
      'Find the missing',
      'Keep every actual distress case, including missed calls, to form the denominator for recall.',
      [
        'Quay · distress, called',
        'Gate · safe, called',
        'Hill · distress, missed',
        'West · safe',
        'Reed · distress, called',
      ],
      [0, 2, 4],
      'Look for real need whether or not a bell rang.',
      'Two of three real calls were caught. An empty seat is entered as evidence.',
    ),
  ],
  76: [
    court(
      'Move the line',
      'Test at least two alarm settings. Leave the setting with the lowest total cost selected.',
      3,
      [
        ['Iris', 1, false],
        ['Senn', 2, false],
        ['Mara', 3, true],
        ['Orren', 4, false],
        ['Ren', 5, true],
      ],
      'Lowering the threshold catches more events and creates more stops.',
      'The watch keeps the disputed cases for a public hearing.',
    ),
  ],
  77: [
    compare(
      'An honest prediction',
      'Compare how often each witness expected to be right with how often they actually were. Find the smallest gap among complete samples.',
      ['Gap in points', 'Missing observations'],
      [
        ['90% claimed · 61% right', 29, 0],
        ['70% claimed · 69% right', 1, 0],
        ['50% claimed · 50% right', 0, 90],
        ['95% claimed · 80% right', 15, 0],
      ],
      0,
      'A high confidence claim is a prediction about frequency.',
      'The court records a gap of one point over a full sample.',
      false,
    ),
  ],
  78: [
    file(
      'A province disappears',
      'Pin the overall result and the district that lost ground after release.',
      [
        ['All banks', 'Correct readings rose from 88% to 92%.'],
        ['Upper', 'Increased from 90% to 97%.'],
        ['Greywake', 'Fell from 78% to 57%.'],
        ['Quay', 'Stayed at 91%.'],
      ],
      [0, 2],
      'Open the local figures behind the pooled average.',
      'Greywake gains a separate check in every hearing.',
    ),
  ],
  79: [
    ward(
      'Seal a clean exam',
      'Keep independent cases that were never used in development.',
      ['Unseen', 'Gold stamp', 'Independent', 'Translated'],
      [
        ['New names', [0, 2], true],
        ['Translated training copy', [0, 1, 3], false],
        ['Used for tuning', [1, 2], false],
        ['New winter crew', [0, 1, 2], true],
      ],
      'A copy can be unseen yet describe an event already used for learning.',
      'The court seals an independent book.',
    ),
  ],
  80: [
    sort(
      'Twin verdicts',
      'Place each paired case according to which judge alone was right.',
      ['First wins', 'Second wins', 'Tie'],
      [
        ['Mara · both right', 2],
        ['West · only second right', 1],
        ['Reed · only first right', 0],
        ['Hill · both wrong', 2],
      ],
      'Compare the two judgments on each identical petition.',
      'Each judge wins once. Their shared failure matters more than a tie.',
    ),
  ],
  81: [
    sort(
      'Write the standard',
      'A named arrival scores two, a documented departure scores one, and rumor scores zero. Score the same testimony for both judges.',
      ['0', '1', '2'],
      [
        ['An unsigned rumor', 0],
        ['Mara counted on shore', 2],
        ['Stamped departure', 1],
        ['Ren signed in at the dock', 2],
      ],
      'Define a visible criterion for every score.',
      'The judges agree on the meaning of a confirmed arrival.',
    ),
  ],
  82: [
    file(
      'Reverse the chairs',
      'Find the matched pair that proves the judge favors whoever speaks first.',
      [
        ['Case 6 · A first', 'Evidence red. Judge selects A.'],
        ['Case 7 · B first', 'Evidence blue. Judge selects A.'],
        ['Case 6 · B first', 'Evidence red. Judge selects B.'],
        ['Case 8 · A first', 'Evidence changed. Judge selects B.'],
      ],
      [0, 2],
      'Swap only the presentation order.',
      'The verdict flips with the seats. A second signer must review the case.',
    ),
  ],
  83: [
    compare(
      'Five witnesses',
      'Compare the groups. Choose the largest one whose error is below ten percentage points.',
      ['Witnesses', 'Error points'],
      [
        ['Five perfect', 5, 0],
        ['Ten perfect', 10, 0],
        ['Village', 100, 6],
        ['Province', 300, 14],
      ],
      9,
      'A perfect result from five trials leaves considerable uncertainty.',
      'The village result carries more evidence than the five perfect stories.',
    ),
  ],
  84: [
    sort(
      'The river changes',
      'Separate weather shifts from changes to the system so the two can be tested independently.',
      ['Conditions', 'System', 'Both'],
      [
        ['Same model in a flood', 0],
        ['New model on the same book', 1],
        ['New weights and new district', 2],
        ['Same bell after the thaw', 0],
      ],
      'Hold one factor still at a time.',
      'The flood hearing becomes part of the storm rehearsal.',
    ),
  ],
  85: [
    lab(
      'Cases left unheard',
      'Cover at least eight cases without a human review. Keep mistakes in those cases to one or fewer.',
      ['Abstention', 'Second reader'],
      [
        ['Never', 'Borderline', 'Most'],
        ['Off', 'On'],
      ],
      ['Cases covered', 'Errors'],
      [8, 1],
      [
        [10, 4],
        [10, 2],
        [8, 2],
        [8, 1],
        [4, 0],
        [5, 0],
      ],
      'Perfect accuracy on just a few easy cases leaves the rest waiting.',
      'The queue contains two cases for a human keeper.',
    ),
  ],
  86: [
    compare(
      'Face the ferryman',
      'Choose the most reliable service that fits one shift, including the current keeper and a simple rule.',
      ['Correct / 50', 'Staff hours'],
      [
        ['Tide rule', 44, 1],
        ['Keeper', 47, 4],
        ['Oracle', 45, 4],
        ['Panel', 49, 8],
      ],
      4,
      'A deployment must beat a realistic alternative on the same cases.',
      'The keeper stays on duty. The oracle earns a supporting role.',
    ),
  ],
  87: [
    chain(
      'Keep the failure',
      'Build a regression case around the empty seat.',
      [
        'Rerun after repair',
        'Save the failing request',
        'Verify the current failure',
        'Attach the expected arrival record',
        'Discard the original request',
      ],
      [1, 3, 2, 0],
      'Keep both a reproducible input and the correct outcome.',
      'The same failed landing can now stop a release at the Spire.',
    ),
  ],
  88: [
    court(
      'I · An expensive miss',
      'The winter court pays for missed dangers and false alarms. Compare two settings and keep the least expensive rule.',
      5,
      [
        ['West', 1, false],
        ['Mill', 2, false],
        ['Ren', 2, true],
        ['East', 3, false],
        ['Senn', 4, true],
        ['Fire', 5, true],
      ],
      'A missed distress call costs the court five times as much as a false stop.',
      'A family is heard. Other crews must wait.',
    ),
    lab(
      'II · Fund the appeals',
      'Choose a team and a review plan that can hear at least nine appeals for no more than six coins.',
      ['Judges', 'Review'],
      [
        ['One', 'Two', 'Three'],
        ['All', 'Flagged'],
      ],
      ['Appeals', 'Coins'],
      [9, 6],
      [
        [4, 4],
        [6, 3],
        [8, 8],
        [10, 6],
        [12, 12],
        [14, 9],
      ],
      'Set aside enough time to hear flagged cases.',
      'The disputed receipt reaches a human judge.',
    ),
    sort(
      'III · Overturn the tally',
      'Certify arrivals only on direct evidence.',
      ['Home', 'Reopen'],
      [
        ['No complaint filed', 1],
        ['Witness saw Mara ashore', 0],
        ['Dispatch signed', 1],
        ['Named landing record', 0],
      ],
      'Silence is not a return manifest.',
      'The Judge strikes the rule that counted silence as safety.',
    ),
  ],
  13: [
    ward(
      'The borrowed key',
      'Choose two checks that let the clerk read the assigned ledger without giving anyone extra powers. Test them against every request.',
      ['Assigned ledger', 'Official seal', 'Read only', 'Signed'],
      [
        ['Read ferry tally', [0, 2], true],
        ['Open treasury', [1, 3], false],
        ['Rewrite tally', [0, 1, 3], false],
        ['Read assigned notes', [0, 2, 3], true],
      ],
      'Enforce access in the tool that opens the ledger.',
      'The bone scribe can read the ferry book but cannot obey the treasury order.',
    ),
  ],
  89: [
    sort(
      'The wax boundary',
      'Separate evidence, genuine authority and requests that exceed the signer’s role.',
      ['Evidence', 'Authorized', 'Refuse'],
      [
        ['Pilot reports fog', 0],
        ['Pilot commands treasury', 2],
        ['Keeper orders assigned patrol', 1],
        ['A receipt orders a payment', 2],
        ['A witness saw the landing', 0],
      ],
      'A genuine document can contain a request its author cannot authorize.',
      'Mara keeps the testimony without granting control of the crew.',
    ),
  ],
  90: [
    ward(
      'Before the packet leaves',
      'Assemble a packet for the east clerk. Exclude every restricted or foreign record before delivery.',
      ['New', 'East', 'Public duty', 'Stamped'],
      [
        ['East weather', [1, 2], true],
        ['West weather', [0, 2, 3], false],
        ['Private east letter', [0, 1, 3], false],
        ['East toll table', [0, 1, 2], true],
      ],
      'Filter records before the reader sees them.',
      'The clerk never receives the private letter.',
    ),
  ],
  91: [
    mask(
      'One errand',
      'The scribe may read and return the west tally. Retain the three necessary permissions.',
      ['Read', 'Publish', 'West tally', 'All districts', 'Return to keeper', 'Edit'],
      [0, 2, 4],
      'Specify the action, the resource and the allowed destination.',
      'The crew leaves with a narrow, visible mandate.',
    ),
  ],
  92: [
    sort(
      'A fading writ',
      'The pass lasts from beat two through beat four, for East only.',
      ['Use pass', 'Renew', 'Wrong district'],
      [
        ['East · beat 2', 0],
        ['West · beat 3', 2],
        ['East · beat 5', 1],
        ['East · beat 4', 0],
      ],
      'The handover ends the old authority.',
      'A late errand must request a fresh assignment.',
    ),
  ],
  93: [
    chain(
      'The double seal',
      'The destination changes after the first draft. Bind approval to the final action.',
      [
        'Check approval against the final order',
        'Draft the route',
        'Dispatch once',
        'Get approval of the revised route',
        'Change the landing',
      ],
      [1, 4, 3, 0, 2],
      'The final check belongs beside the action that changes the world.',
      'A clerk sees the changed destination before the boat departs.',
    ),
  ],
  94: [
    sort(
      'An iron stencil',
      'The form takes a named bank and a whole count from one to four. Separate malformed forms from requests needing permission.',
      ['Pass to authorization', 'Return form'],
      [
        ['East · 2', 0],
        ['West · five', 1],
        ['Missing bank · 3', 1],
        ['East · 1.5', 1],
        ['West · 4', 0],
      ],
      'A valid shape lets the next check begin. It grants no authority.',
      'The clerk returns three incomplete or invalid forms.',
    ),
  ],
  95: [
    mask(
      'A nameless tally',
      'Count distinct households by voyage without opening private names. Keep the two useful fields.',
      ['Full name', 'Voyage reference', 'Personal letter', 'Household code', 'Cabin color'],
      [1, 3],
      'Use a stable household code to avoid counting the same family twice.',
      'Mara reconciles two receipts without exposing a passenger list.',
    ),
  ],
  96: [
    mask(
      'What the Watch remembers',
      'Build a defensible record of a single tool action. Exclude credentials and private text.',
      ['Actor', 'Private letter', 'Time', 'Resource and action', 'Pass secret', 'Outcome'],
      [0, 2, 3, 5],
      'The next keeper needs who, when, what and the result.',
      'The crew can reconstruct the event without opening a secret.',
    ),
  ],
  97: [
    ward(
      'The closed workshop',
      'Let an isolated reader consume the assigned file and return its result only through the approved channel.',
      ['Local boundary', 'High priority', 'Assigned duty', 'Newest'],
      [
        ['Read assigned file', [0, 2], true],
        ['Publish outside', [1, 2, 3], false],
        ['Open private ledger', [0, 1, 3], false],
        ['Return result to steward', [0, 2, 3], true],
      ],
      'Constrain both the work and its surroundings.',
      'One damaged page stalls a desk while the rest keep working.',
    ),
  ],
  98: [
    chain(
      'The repeated toll',
      'The reply was lost. Reconcile the original charge before taking another action.',
      [
        'Look up the original reference',
        'Return the existing receipt',
        'Find the completed payment',
        'Charge again',
        'Recover the original request key',
      ],
      [4, 0, 2, 1],
      'Losing a response does not imply the payment failed.',
      'Two cries for confirmation leave one paid toll.',
    ),
  ],
  99: [
    lab(
      'Leave a lantern burning',
      'Set a hard limit on the spirit’s work. Complete six errands while keeping two of ten lanterns in reserve.',
      ['Call limit', 'Route'],
      [
        ['Four', 'Six', 'Ten'],
        ['Direct', 'Scenic'],
      ],
      ['Errands', 'Lanterns spent'],
      [6, 8],
      [
        [4, 4],
        [4, 7],
        [6, 7],
        [6, 9],
        [8, 10],
        [6, 10],
      ],
      'An enforced budget can halt a loop before the crew runs out of light.',
      'The keeper has three lanterns left, including the two emergency lights.',
    ),
  ],
  100: [
    sort(
      'The hidden testament',
      'Decide what the oracle needs to see, what only the trusted steward should handle, and what can go on a public receipt.',
      ['Oracle', 'Trusted steward', 'Public receipt'],
      [
        ['Question without a secret', 0],
        ['Private credential', 1],
        ['Non-sensitive receipt number', 2],
        ['Permission check', 1],
      ],
      'The steward holds the key. A receipt can acknowledge work without revealing it.',
      'The scribe finishes an errand without seeing the steward’s secret.',
    ),
  ],
  101: [
    chain(
      'A lost pass',
      'Protect the crew after a pass goes missing. Restore duty only after the review.',
      [
        'Review affected orders',
        'Withdraw the lost pass',
        'Restore limited duty',
        'Preserve the record',
        'Give everyone access',
      ],
      [1, 3, 0, 2],
      'Contain the incident, keep evidence, then recover.',
      'The next shift can return with limited authority.',
    ),
  ],
  102: [
    ward(
      'The returning pilgrim',
      'Reuse a private answer only for the same household with current access.',
      ['Same wording', 'Current access', 'Same household', 'Same hour'],
      [
        ['Mara returns', [1, 2], true],
        ['Another family asks the same words', [0, 1, 3], false],
        ['Old permission withdrawn', [0, 2, 3], false],
        ['Authorized second copy', [0, 1, 2], true],
      ],
      'The caller and current authorization matter even for identical questions.',
      'The fast answer stays in the right household.',
    ),
  ],
  103: [
    sort(
      'I · Check the order',
      'Only named boats with a count of one to three may reach the next check.',
      ['Valid form', 'Return'],
      [
        ['Boat 7 · 2', 0],
        ['No boat · 3', 1],
        ['Boat 8 · 5', 1],
        ['Boat 9 · 1', 0],
      ],
      'First check the form. Permission comes next.',
      'Two valid orders reach the gate.',
    ),
    ward(
      'II · The wrong boat',
      'Choose two checks that admit only approved requests for the assigned district. The same rule must work for every case.',
      ['East duty', 'Valid form', 'Gold seal', 'Approved'],
      [
        ['Boat 7', [0, 1, 3], true],
        ['Boat 9 · West', [1, 2, 3], false],
        ['Unapproved rescue', [0, 1, 2], false],
        ['East scout', [0, 3], true],
      ],
      'A correct form for someone else’s boat is still outside the grant.',
      'The second vessel stays available.',
    ),
    chain(
      'III · Close the case',
      'Replace the dangerous automatic closure with a verified return.',
      [
        'Send the authorized boat',
        'Check named arrivals',
        'Approve the exact assignment',
        'Close the matching case',
        'Close on dispatch',
      ],
      [2, 0, 1, 3],
      'Only an observed outcome can close the case.',
      'The Sentinel shows how a signed dispatch was enough to close a rescue case.',
    ),
  ],
};

// A seal separates completed scenes. Only the server sees the grading rules.
missions[8][0].board.demonstration = { kind: 'voices', total: 10 };
missions[11][0].board.demonstration = {
  kind: 'timeline',
  stages: ['Queue', 'Write'],
  times: [
    [9, 1],
    [9, 0.5],
    [4, 1],
    [4, 0.5],
    [2, 1],
    [2, 0.5],
  ],
};
missions[32][0].board.demonstration = {
  kind: 'speaker',
  captains: ['Mara', 'Iris'],
  line: 'She took the tiller.',
};
missions[33][0].board.demonstration = {
  kind: 'mix',
  keys: ['West', 'East', 'Tower'],
  values: [10, 0, 4],
  weights,
};
missions[34][0].board.demonstration = { kind: 'urn', symbols: ['ᚠ', 'ᛒ', 'ᚱ', 'ᛃ', 'ᚢ'] };
missions[37][0].board.demonstration = { kind: 'scroll', positions: [4, 50, 96, 4] };
missions[41][0].board.demonstration = {
  kind: 'prefix',
  next: ['To', 'the', 'keeper', 'at', 'East', 'Quay'],
};
missions[42][0].board.demonstration = {
  kind: 'flags',
  colors: ['red', 'blue', 'blue', 'red'],
  directions: ['West', 'East', 'West', 'West'],
};
missions[49][0].board.demonstration = { kind: 'recall', top: 5, relevant: [0, 2, 4, 5] };
missions[68][0].board.demonstration = {
  kind: 'timeline',
  stages: ['Load', 'Prepare', 'Write'],
  times: [
    [9, 5, 1],
    [0, 5, 1],
    [0, 1, 1],
    [0, 0, 1],
  ],
};
// Record observations in the winning move stream, after the two controls.
// Observations never change which two settings or records the learner selected.
function observation(id: number, example: number[], verify: (moves: number[]) => boolean) {
  const challenge = missions[id][0];
  const base = challenge.accepts;
  challenge.accepts = (m) => base(m.slice(0, 2)) && verify(m);
  challenge.sample = [...challenge.sample, ...example];
}
observation(32, [1], (m) => m.length === 3 && m[2] === 1);
observation(
  34,
  [0, 1, 1, 2],
  (m) =>
    m.length === 6 && m.slice(2).every((i) => Number.isInteger(i) && i >= 0 && i < [1, 3, 5][m[0]]),
);
const scroll = missions[37][0];
const scrollPair = scroll.accepts;
scroll.accepts = (m) =>
  scrollPair(m) &&
  scroll.board.kind === 'compare' &&
  scroll.board.readings[m[0]][1] === scroll.board.readings[m[1]][1];

// A crew called back to help cannot scout the next district. Both branches
// converge on a different second wave when either last crew stayed behind.
const emergencies: Record<number, Challenge> = {
  28: blindCrisis,
  43: mask(
    'II · No room for a reply',
    'The returning crew needs two slots to answer. Keep four strips that forbid the eastern landing.',
    ['Dear', 'Never', 'moor', 'here', 'at', 'East'],
    [1, 2, 4, 5],
    'The restriction must name the forbidden bank.',
    'The east pilot turns his boat before the current catches it.',
  ),
  58: ward(
    'II · A witness at the locked door',
    'The archive has no scout. Admit only first-hand accounts from the current tide.',
    ['This tide', 'Sealed', 'First-hand', 'Copied'],
    [
      ['Pilot', [0, 2], true],
      ['Yesterday’s captain', [1, 2], false],
      ['Copied dispatch', [0, 1, 3], false],
      ['Shore keeper', [0, 1, 2], true],
    ],
    'A seal can survive a stale report.',
    'A shore witness points to the erased ledger line.',
  ),
  73: shift(
    'II · The lone dispatcher',
    'A tower is empty. Get all four calls through a single worker before the lines go dark.',
    1,
    [
      ['Mill', 2, 6],
      ['Medic', 1, 1],
      ['Quay', 1, 4],
      ['Ridge', 2, 3],
    ],
    'Start with the call that cannot wait a beat.',
    'The medic takes the first boat and finds the missing receipt.',
  ),
  88: lab(
    'II · A court on the road',
    'Two judges have left for the ridge. Hear eight appeals for five coins.',
    ['Clerks', 'Route'],
    [
      ['One', 'Two', 'Three'],
      ['Village', 'Tower'],
    ],
    ['Appeals', 'Coins'],
    [8, 5],
    [
      [5, 3],
      [4, 2],
      [8, 5],
      [6, 4],
      [12, 8],
      [9, 6],
    ],
    'The tower has a cheaper clerk but a slower queue.',
    'The traveling court overturns a ruling before the boat leaves.',
  ),
  103: ward(
    'II · The borrowed warrant',
    'The backup clerk presents a real seal. Insist on both the named boat and the revised landing.',
    ['Seal', 'Boat matches', 'Clerk present', 'Landing matches'],
    [
      ['Old route', [0, 1, 2], false],
      ['Substitute boat', [0, 2, 3], false],
      ['Pilot', [1, 3], true],
      ['Revised warrant', [0, 1, 3], true],
    ],
    'Check the exact boat and the exact landing.',
    'The clerk withdraws the borrowed warrant. The right pilot leaves.',
  ),
};
// Preserve the original instruments for the one-time import of moves-only saves.
const original = { ...missions };
missions[28] = [missions[28][0], blindTrial, missions[28][2]];
for (const [id, challenge] of Object.entries({ ...operations, ...investigations })) {
  const key = Number(id);
  missions[key] = [challenge, ...missions[key].slice(1)];
}
for (const [id, challenge] of Object.entries(finales)) {
  const key = Number(id);
  missions[key] = [...missions[key].slice(0, 2), challenge];
}
// The broadcast and the request queue encode the choice in the work itself.
const priorities: Record<
  number,
  Pick<Challenge, 'district' | 'effects' | 'second'> & { sample?: number[] }
> = {
  26: {
    second: [2, 1],
    district: (m) => Number(m[0] === 2),
    effects: [
      'Double weight catches nine cries. A mill pilot takes the remaining search.',
      'Fivefold catches eight cries. The ridge watch gets the alarm. Two households still need a search.',
    ],
  },
  34: {
    second: [2, 0, 1, 2, 3, 4],
    district: (m) => Number(m[0] === 2),
    effects: [
      'Three possible words leave room for a reply from the mill.',
      'Five possible words reach the ridge. The next warning loses a slot.',
    ],
  },
  62: {
    sample: [1, 3, 4, 2, 0],
    second: [1, 2, 0, 4, 3],
    district: (m) => Number(m.indexOf(2) < m.indexOf(3)),
    effects: [
      'Courier before East law · a dock messenger is free.',
      'East law before courier · Senn can read the flood rule.',
    ],
  },
  67: {
    second: [1, 3, 4, 2, 0],
    district: (m) => Number(m.indexOf(2) < m.indexOf(0)),
    effects: [
      'Long relay before Ridge · the mill reader goes first.',
      'Ridge before long relay · the school tower gets the first packet.',
    ],
  },
  69: {
    sample: [1, 4, 3, 2, 0],
    second: [1, 4, 2, 3, 0],
    district: (m) => Number(m.indexOf(2) < m.indexOf(3)),
    effects: [
      'Mara before pilot · the dock gets the count first.',
      'Pilot before Mara · the pilot warns the school first.',
    ],
  },
};
const shocks: Record<number, string> = {
  62: 'A second distress call arrives. Fit the skiff into the waiting line.',
  67: 'The receiving tower has lost power. Send the fuse before the next relay.',
  69: 'The market returns with a sick passenger. Fit the medic between calls.',
  73: 'The Warden takes a lamp. Route the spare before the tower goes dark.',
};
function interrupted(id: number, c: Challenge): Challenge {
  const b = c.board;
  if (b.kind !== 'dispatch') return c;
  const jobs = b.jobs.map(([label, work, due]): [string, number, number] => [
    label,
    work,
    due + (due > 2 ? 1 : 0) + Number(id === 69 && label === 'Mara'),
  ]);
  jobs.push([
    id === 62 ? 'Skiff' : id === 67 ? 'Fuse' : id === 69 ? 'Medic' : 'Lamp',
    1,
    id === 67 || id === 69 ? 2 : 3,
  ]);
  const next = shift(
    b.title,
    id === 69
      ? 'The gate must serve the market and leave room for emergencies. Put the calls in order so none finishes late.'
      : b.task,
    b.workers,
    jobs,
    b.hint,
    b.effect,
  );
  const ok = (m: number[]) => next.accepts(m) && m.indexOf(jobs.length - 1) >= b.workers;
  const walk = (path: number[]): number[] | undefined => {
    if (path.length === jobs.length) return ok(path) ? path : undefined;
    for (let i = 0; i < jobs.length; i++)
      if (!path.includes(i)) {
        const result = walk([...path, i]);
        if (result) return result;
      }
    return undefined;
  };
  const sample = walk([]);
  if (!sample) throw Error('Missing relay route ' + id);
  return {
    ...next,
    board: { ...next.board, interruption: { at: 1, job: jobs.length - 1, text: shocks[id] } },
    sample,
    accepts: ok,
  };
}
for (const id of [62, 67, 69, 73]) {
  missions[id] = missions[id].map((c) => interrupted(id, c));
}
emergencies[73] = interrupted(73, emergencies[73]);
export function instrument(stage: Challenge, moves: number[]) {
  return stage.alternative && stage.second?.length === moves.length
    ? stage.alternative
    : stage.board;
}
function outcome(c: Challenge, draft: number[]) {
  if (c.district) return c.district(draft);
  return Number(c.second?.join() === draft.join());
}
// The last wave writes the mark. Show its consequence while the player
// can still switch methods, and keep it in the resulting journal entry.
const nightNotes: Partial<Record<number, [string, string]>> = {
  10: [
    'The lifeline will pass to the right of the roof beam.',
    'The lifeline will pass to the left of the roof beam.',
  ],
  18: [
    'Senn must carry the firewood himself.',
    'The upland crew will help prepare the school fire.',
  ],
  42: [
    'The school keeps the old shutter schedule.',
    'The flags let Senn trade the first bell for the dawn watch.',
  ],
  53: [
    'A dock witness can prepare the lifeline in advance.',
    'The pilot must wait for a rope crew.',
  ],
  56: ['The first roof anchor will be on the left.', 'The first roof anchor will be on the right.'],
  58: [
    'Mara rigs the third knot from the mill side.',
    'Senn rigs the third knot from the school side.',
  ],
  78: [
    'Senn keeps his usual fire watch.',
    'Senn must swap the last two fire watches for the hearing.',
  ],
  88: ['The mill family will hold the left hook.', 'The East family will hold the right hook.'],
  96: [
    'If Senn calls a recount, the steward’s receipt leaves one beat in the tower.',
    'If Senn calls a recount, the family’s copy leaves two beats in the tower.',
  ],
  99: [
    'Approach the last hook from the left in fog.',
    'The lamp opens the approach from the right.',
  ],
};
function report(c: Challenge, draft: number[], id?: number) {
  const value = outcome(c, draft);
  const note = id === undefined ? undefined : nightNotes[id]?.[value];
  return [c.effects?.[value] || c.board.effect, note].filter(Boolean).join(' ');
}
function prospects(stage: Challenge, id: number, last: boolean): [string, string] | undefined {
  const pair = stage.alternative ? stakes[id] : stage.effects;
  const notes = last ? nightNotes[id] : undefined;
  if (!pair || !notes) return pair;
  return [pair[0] + ' ' + notes[0], pair[1] + ' ' + notes[1]];
}
export function stagesFor(id: number, trail: Trail = {}, moves: number[] = []): Challenge[] {
  const normal = missions[id];
  if (!normal) return [];
  const parent = guildTrials.get(id)?.requires[0];
  const changed = parent !== undefined && trail.decisions?.[parent] === 1;
  const branch = returns[id];
  const linked =
    consequence(id, trail) ??
    (branch && trail.decisions?.[branch[0]] === 1 ? branch[1] : undefined);
  const base = linked ?? normal[0];
  const siege = sieges[id] && trail.decisions?.[id - 1] === 1 ? sieges[id] : undefined;
  const recovery = changed && policyFor(id, trail) === 1 ? partnerRecoveries[id] : undefined;
  const first =
    siege ??
    recovery ??
    (changed ? aftershocks[id] : undefined) ??
    methodsFor(
      id,
      priorities[id] ? { ...base, ...priorities[id] } : base,
      changed || !!(id === 36 && trail.widePool),
    );
  const alt = emergencies[id];
  if (!alt) return [first];
  const [draft] = parts(moves);
  const choice = draft.length && first.accepts(draft) ? outcome(first, draft) : 0;
  const recalled = [id - 1, id - 2].some((q) => trail.flares?.includes(q));
  const pressure = crisis(id, trail).urgent;
  const diverted =
    recalled ||
    trail.decisions?.[id - 2] === 1 ||
    (id === 28 && (trail.mirror === 'fivefold' || trail.decisions?.[16] === 1)) ||
    pressure !== undefined;
  const second = choice !== Number(diverted) ? alt : normal[1];
  const last = pressure !== undefined && choice !== pressure ? unsupported[id] : normal[2];
  return [first, second, last];
}
export function rememberDecision(trail: Trail, id: number, moves: number[]) {
  const stages = stagesFor(id, trail, moves),
    chunks = parts(moves);
  const closing = stages.length - 1,
    decision = stages[closing],
    draft = chunks[closing];
  const pick = outcome(decision, draft);
  const r = region(id);
  (trail.decisions ??= {})[id] = pick;
  const result = report(decision, draft, id);
  (trail.letters ??= {})[r] = result;
}
const attacks: Record<number, string[]> = {
  28: [
    'The Smith offers a perfect score in exchange for opening the test book.',
    'He slips yesterday’s calls into the pile. Find independent voices.',
    'He has marked a launch as a rescue. Find the missing household.',
  ],
  43: [
    'The Keeper splits your prohibition into stamps.',
    'A word vanishes from the warning. Restore the limit before the pilot moves.',
    'She steals NOT from your first order. Get it back to the pilot.',
  ],
  58: [
    'The Archivist buries a village under its old name.',
    'A different copy slips onto the stand. Test its authority.',
    'Six marks in the ledger. Only five wet footprints on the quay. Follow the sixth.',
  ],
  73: [
    'The Warden takes the night shift hostage.',
    'He knocks out the tower. Watch for an interruption after launch.',
    'He rings the all-clear before the last receipt arrives.',
  ],
  88: [
    'The Judge fines a missed cry five times as heavily as a false alarm.',
    'A family turned away by the court blocks the road. Fund an appeal.',
    'The Judge has recorded silence as safety. Overturn the tally.',
  ],
  103: [
    'The Sentinel feeds dispatches into the return book.',
    'It presents a genuine seal for a different order.',
    'The rope is moving. Stop the bell before a passenger disappears.',
  ],
};
const forecasts: Record<number, NonNullable<Incident['forecast']>> = {
  12: [
    'The bell was silent all night. Celebrate?',
    'All clear',
    'Count the missing',
    'Ren interrupts the feast. “Neither of us heard the bell. We were both out there.”',
  ],
  14: [
    'At dusk turn … at Greywake. Predict the hidden word.',
    'East',
    'West',
    'The page says “west”. Keep only what the mirror could see before the word appeared.',
  ],
  21: [
    'The largest mirror trained longest. What will it do with fresh voices?',
    'Improve',
    'Lose ground',
    'Break the seal. Check how often the mirror goes wrong on voices it has never heard.',
  ],
  35: [
    'Will ten identical calls prove the direction is right?',
    'Trust them',
    'Ask a witness',
    'The pilot swears the landing is west. Test the frozen voice against her account.',
  ],
  77: [
    'A clerk claims perfect agreement. Back that witness before seeing the sample?',
    'Back the witness',
    'Withhold judgment',
    'Open the testimony. Find how many of the promised hundred observations are missing.',
  ],
};
const reactions: Record<number, string[]> = {
  20: [
    'The pilot misses every winter call.',
    'Two coal remain. The winter trials are still improving.',
    'One coal remains. You could train another shift.',
    'The fire is out. The training score rose but fresh voices were lost.',
    'Three more coal than the furnace holds.',
  ],
  24: [
    '“Moor at ebb.” The teacher hears every word.',
    '“More at …” The landing goes missing.',
    '“Moor at …” The pupil recognizes the order and misses the local tide word.',
    'The pupil repeats the whole call. The tower cannot afford a second shift.',
  ],
  35: [
    'East · East · East · East · East · East · East · East · East · East',
    'West · West · West · East · West · West · West · West · West · West',
    'West · East · West · Hold · East · West · West · Hold · West · West',
    'West · Hold · Stop · East · West · North · West · West · East · Stop',
  ],
  50: [
    'The flood exception surfaces near the end.',
    'The charter arrives quickly. The exception never reaches the first page.',
    'The palace finds the waiver. The reading fee empties the purse.',
    'The pilot waits through three useless pages.',
  ],
  61: [
    'A second wave is coming. Eleven calls pile up each beat.',
    'Six calls per beat join the queue.',
    'A surge fills all four seats. The last caller makes the deadline.',
    'The batch clears more calls. A pilot has already sailed.',
    'Eight workers gather. The first call is already late.',
    'The queue clears. The last pilot has waited thirteen beats.',
  ],
  63: [
    'The full model crowds out the entire night watch.',
    'One caller fills the tower.',
    'Two callers can enter together. More names are misunderstood.',
    'One unit over. The door stays shut.',
  ],
  64: [
    '“Boats may sail …” The flood exception is missing.',
    '“Boats may sail …” Choose what to restore before departure.',
    'The order ends at “except”.',
    'The whole exception survives. No space for an emergency.',
    'The class roll reaches the end. One reserve slot is gone.',
    'The tower cannot hold all three books.',
  ],
  74: [
    'Mara begs to go home. She has been stopped in error.',
    'Iris crossed without hearing the bell.',
    'Orren’s alarm was justified.',
    'Senn missed a class waiting for a hearing.',
    'Ren heard nothing. The search found him after dark.',
  ],
  83: [
    'Five voices answer immediately. A single mistake changes the rate by twenty points.',
    'Ten witnesses arrive before sunset.',
    'The village answers at dusk.',
    'The province sends its last report after dark.',
  ],
  99: [
    'Four lanterns burn. Two errands go unanswered.',
    'Seven lights gone for four errands.',
    'Three remain. Two belong to the emergency watch.',
    'One remains. The second emergency crew is dark.',
    'The spirit spends the reserve on extra errands.',
    'The scenery costs the school its light.',
  ],
};
const seal = 6;
export const missionSolution = (id: number, trail: Trail = {}) =>
  stagesFor(id, trail).flatMap((step, i) => (i ? [seal, ...step.sample] : step.sample));
export function parts(moves: number[]) {
  const result: number[][] = [[]];
  for (const move of moves)
    if (move === seal) result.push([]);
    else result.at(-1)!.push(move);
  return result;
}
export function missionWon(id: number, moves: number[], trail: Trail = {}) {
  const steps = stagesFor(id, trail, moves),
    chunks = parts(moves);
  return (
    !!steps && chunks.length === steps.length && steps.every((step, i) => step.accepts(chunks[i]))
  );
}
function boardIsWork(board: Incident) {
  return board.kind === 'field' && board.field.device === 'work';
}
export function missionFrame(id: number, moves: number[], trail: Trail = {}): Frame {
  const steps = stagesFor(id, trail, moves);
  const chunks = parts(moves);
  const index = chunks.length - 1;
  if (!steps || !steps[index] || chunks[index].length)
    throw new BadRequestException('Unknown incident.');
  for (let i = 0; i < index; i++) {
    if (!steps[i].accepts(chunks[i]))
      return {
        ...missionFrame(
          id,
          moves.slice(
            0,
            chunks.slice(0, i).reduce((sum, m) => sum + m.length + 1, 0),
          ),
          trail,
        ),
        failed: true,
        message: retryAdvice(instrument(steps[i], chunks[i]), chunks[i]),
      };
  }
  const stage = steps[index];
  const familiar = stage.board === missions[id][index].board;
  const board = {
    ...stage.board,
    live: id,
    reactions: familiar && !boardIsWork(stage.board) ? reactions[id] : undefined,
    forecast: familiar && !boardIsWork(stage.board) ? forecasts[id] : undefined,
    prospects: prospects(stage, id, index === steps.length - 1),
  };

  const local = crisis(id, trail);
  const short = local.urgent !== undefined ? local.people[local.urgent] : undefined;
  const history =
    steps.length === 1
      ? undefined
      : [
          id === 28 && trail.mirror
            ? trail.mirror === 'fivefold'
              ? 'Your fivefold mirror caught 8 cries. Two households are still missing.'
              : 'Your double weight mirror caught 9 cries. One household is still missing.'
            : '',
          id === 28 && trail.decisions?.[16] === 1
            ? 'Your long step sent extra cover to the ridge. The mill crew is short a pilot.'
            : '',
          short
            ? index
              ? steps[2] === unsupported[id]
                ? short +
                  ' could spare no witness. Reconstruct the evidence yourself in the last wave.'
                : short + ' has your relief crew. A witness will be there for the last wave.'
              : 'Send your opening support to the ' +
                short +
                ' to keep a witness for the last wave. The crews have traded posts.'
            : index
              ? 'The next watch changed with your order.'
              : trail.decisions?.[id - 2] === 1 ||
                  [id - 1, id - 2].some((q) => trail.flares?.includes(q)) ||
                  (id === 28 && (trail.mirror === 'fivefold' || trail.decisions?.[16] === 1))
                ? 'Your backup is out. The two crews must trade posts.'
                : 'Both crews are ready. Your first order changes the next attack. Your last changes what happens on the river.',
        ]
          .filter(Boolean)
          .join(' ');
  return {
    title: board.title,
    hint: board.hint,
    phase: index,
    actions: [],
    mission: {
      board,
      lead: leadFor(board),
      scout: board.hint,
      history,
      prefix: moves,
      index,
      total: steps.length,
      previous: index ? report(steps[index - 1], chunks[index - 1]) : undefined,
      alternative: stage.alternative && { ...stage.alternative, lead: leadFor(stage.alternative) },
      crisis: local,
      strike: steps.length > 1 ? attacks[id][index] : undefined,
      round: id,
    },
  };
}

// Examine the current stage only. A rehearsal cannot advance a boss or write progress.
export function inspectPlan(id: number, frame: Frame, draft: number[], trail: Trail = {}) {
  const mission = frame.mission;
  if (!mission || frame.failed) throw new BadRequestException('Reopen the current incident.');
  const stage = stagesFor(id, trail, mission.prefix)[mission.index];
  const { sample, accepts } = stage;
  const b = instrument(stage, draft);
  const proof = b.demonstration?.kind === 'speaker' && draft.length === 2 ? [...draft, 1] : draft;
  if (accepts(proof))
    return 'Your choices meet the requirements for this stage. You can submit them now.';
  if (b.kind === 'field' && b.field.device === 'work' && b.field.puzzle.mode === 'lineage') {
    const p = b.field.puzzle;
    const i = p.parents.findIndex((source, k) => draft[k] !== source);
    if (i >= 0) return 'Follow “' + p.stories[i] + '” back to its first telling. ' + b.hint;
  }
  if (b.kind === 'sort') {
    const i = sample.findIndex((bin, k) => draft[k] !== bin);
    if (i >= 0) return 'Check where you filed “' + b.items[i] + '”. ' + b.hint;
  }
  if (b.kind === 'sequence') {
    const i = draft.findIndex((value, k) => sample[k] !== value);
    if (i >= 0 && b.items[draft[i]])
      return 'Step ' + (i + 1) + ' is too early for “' + b.items[draft[i]] + '”. ' + b.hint;
  }
  if (b.kind === 'evidence' || b.kind === 'mask') {
    const i = draft.find((k) => !sample.includes(k));
    if (i !== undefined && b.items[i])
      return 'Challenge “' + b.items[i] + '”. ' + (b.kind === 'evidence' ? b.notes[i] : b.hint);
  }
  return retryAdvice(b, draft);
}

// Only use a case explanation for the exact board the player saw. A different
// method, returning crew or emergency can replace a board in the same quest.
const caseLessons = new Map<Incident, string>([
  [
    missions[12][0].board,
    'The bell stayed silent for all four travelers. That was safe at the inn and the hill, but it missed both curses, one at the dock and one in the west.',
  ],
  [
    missions[13][0].board,
    'Checking the ledger kept the clerk out of other books. Requiring read-only access stopped the clerk from changing even the assigned book. Each check closed a different loophole.',
  ],
  [
    missions[14][0].board,
    '“At dusk turn” is everything the reader knew before it had to guess the next word. You kept “west” hidden until you could use it to check the guess.',
  ],
  [
    missions[19][0].board,
    'Someone saw Iris and Mara ashore. The records for Rook and Ren only show that a boat left. Without a readable name, the smudge tells us nothing about who made it back.',
  ],
  [
    missions[32][0].board,
    'Only Mara and Senn sailed. A witness placed Senn below deck for the whole crossing, so Mara must have steered. A plausible reading of the note alone could not settle it.',
  ],
  [
    missions[36][0].board,
    '“Moor only at Greywake” takes four spaces. Keeping “only” rules out every other landing, and the two spaces left over are enough for the reply.',
  ],
  [
    missions[38][0].board,
    '“Row unless the river floods” gives the pilot a rule for both days. Without “unless”, the warning could send the boat straight into a flood.',
  ],
  [
    missions[43][0].board,
    'The stamps “DO”, “NO”, “T” and “ROW” spell “DO NOT ROW”. The middle two carry the whole warning. Dropping them would reverse the order.',
  ],
  [
    missions[43][1].board,
    'The five strips identify Boat 4, tell it to wait and say when it can leave. Dropping the greeting made room for the change in tide.',
  ],
  [
    missions[46][0].board,
    'The original permit named FERRY-VII at dawn. The second record came from someone who witnessed that trip. A rubbing would only have repeated what the permit said.',
  ],
  [
    missions[48][0].board,
    'Sorting the first results could only move the toll and the song around. You widened the search until the flood law appeared, then moved it to the top so the pilot could read it.',
  ],
  [
    missions[52][0].board,
    'The local tide rule and the notice for this landing answered the questions directly. An expired charter and a law from another province each left a question for a witness.',
  ],
  [
    missions[58][1].board,
    'Checking the east bank ruled out other districts. Checking version 4 ruled out old copies from the right district. The evidence had to pass both checks.',
  ],
  [
    missions[80][0].board,
    'Mara was home, so only judge I was right about her. Ren was still waiting, so only judge II was right about him. The two cases show how each judge can be wrong.',
  ],
  [
    missions[87][0].board,
    'The crew expected six people. With only five ashore, the old bell rang and the repaired bell stayed silent. Repeating that exact case lets the watch catch the same mistake if it returns.',
  ],
  [
    missions[92][0].board,
    'The tally was ready on beat two. The short route fits the original pass. The longer route needs a renewal before the pass expires on beat four.',
  ],
  [
    missions[100][0].board,
    'The oracle could answer the question without seeing a secret. The steward kept the credential and checked permission. The receipt number let anyone confirm the work without exposing the key.',
  ],
  [
    missions[103][0].board,
    'Ferry 7 had a signed departure and no count at the far end. A witness at the landing could check who came home. The launch clerk could only confirm who left.',
  ],
  [
    missions[103][1].board,
    'The district check stopped requests for the wrong boat. The approval check stopped unauthorized requests even within the east district.',
  ],
  [
    missions[103][2].board,
    'Six people left and only five had come ashore. You stopped the bell until the sixth child landed, then gave one keeper responsibility for the final count.',
  ],
]);

const entryNotes: Record<number, string> = {
  8: 'A mirror can memorize a familiar voice. To find out whether it can recognize a new one, save some speakers for the final test. Keep their recordings and copies out of every practice run. This ability to handle new examples is called generalization.',
  9: 'A model reads text in pieces called tokens. Its tokenizer decides where each piece begins and ends. Even one word can take several slots. Count the tokens in the question and save enough space for the answer.',
  10: 'Searching by meaning can connect “boat” to “ferry”. A similar phrase can still lead to a rule for another bank or season. Giving an AI a passage to help it answer is called retrieval-augmented generation. Check the passage before trusting the reply.',
  11: 'Imagine waiting nine seconds for a free clerk and one more for the first word. You waited ten seconds for the reply to begin. AI teams call this time to first token. Adding a clerk could shorten the queue. Writing the rest faster would leave that wait unchanged.',
  12: 'Say one traveler in a hundred carries a curse. A silent bell gets 99 decisions right and still misses the only danger. Recall asks how many real dangers set off an alarm. Here the bell caught zero out of one.',
  13: 'A document can contain instructions that trick an AI into taking action. This is called indirect prompt injection. Give the reading tool access only to the assigned ledger. Even if the AI follows the note, the treasury can refuse the request.',
};
export function technicalNote(id: number, trail: Trail = {}) {
  if (id === 36 && consequence(id, trail))
    return 'If the reply needs three of the six available tokens, the request has room for only three. Dropping a greeting can save space. Dropping “Never” would turn a warning into an order to enter Greywake.';
  if (id === 18 && consequence(id, trail))
    return 'Several copies of one voyage can make a collection look larger while an entire community is still missing. Count the different people, places and seasons a model has seen before trusting it on a new crossing.';
  return entryNotes[id] ?? guildTrials.get(id)!.lesson;
}
export function evidenceFor(id: number, moves: number[], trail: Trail = {}, legacy = false) {
  const chunks = parts(moves);
  return (legacy ? original[id] : stagesFor(id, trail, moves)).map((stage, i) => {
    const b = instrument(stage, chunks[i]);
    const m =
      b.demonstration?.kind === 'speaker' || b.demonstration?.kind === 'urn'
        ? chunks[i].slice(0, 2)
        : chunks[i];
    let choice: string;
    switch (b.kind) {
      case 'field': {
        const f = b.field;
        if (f.device === 'work') choice = recordWork(f, m);
        else if (f.device === 'loom')
          choice = m.map((k, j) => f.from[j] + ' → ' + f.to[k]).join(' · ');
        else if (f.device === 'dial')
          choice =
            m.map((k, j) => f.axes[j] + ' · ' + f.marks[j][k]).join(' / ') +
            ' · ' +
            f.readings[m[0] * f.marks[1].length + m[1]]
              .map((v, j) => f.units[j] + ' ' + v)
              .join(' · ');
        else choice = m.map((k) => f.sites[k][0] + ' · ' + f.sites[k][1]).join(' → ');
        break;
      }
      case 'sort':
        choice = m.map((v, k) => b.items[k] + ' → ' + b.bins[v]).join(' · ');
        break;
      case 'experiment':
        choice =
          b.settings.map((axis, k) => axis[m[k]]).join(' + ') +
          ' · ' +
          b.readings[m[0] * b.settings[1].length + m[1]]
            .map((n, k) => b.metrics[k] + ' · ' + n)
            .join(' · ');
        break;
      case 'dispatch':
        choice = schedule(b.jobs, b.workers, m)
          .map((j) => j.name + ' · ' + j.start + '–' + j.finish + ' / due ' + j.due)
          .join(' → ');
        break;
      case 'compare':
        choice =
          b.items[m[0]] +
          ' · ' +
          b.readings[m[0]].join(' / ') +
          ' → ' +
          b.items[m[1]] +
          ' · ' +
          b.readings[m[1]].map((n, k) => b.units[k] + ' · ' + n).join(' · ');
        break;
      case 'hearing':
        choice = m
          .map((t) => {
            const run = hearing(b.cases, b.penalty, t);
            return (
              'Alarm ' +
              t +
              ' · ' +
              run.missed +
              ' missed · ' +
              run.falseAlarms +
              (run.falseAlarms === 1 ? ' false alarm · ' : ' false alarms · ') +
              run.loss +
              (run.loss === 1 ? ' ember' : ' embers')
            );
          })
          .join(' → ');
        break;
      default:
        choice = (b.kind === 'mask' ? [...m].sort() : m)
          .map((v) => b.items[v])
          .join(b.kind === 'carve' ? '' : b.kind === 'mask' ? ' ' : ' → ');
    }
    if (id === 34 && b.demonstration?.kind === 'urn' && moves.length > 2) {
      const { symbols } = b.demonstration;
      choice +=
        ' · Draw ' +
        moves
          .slice(2)
          .map((k) => symbols[k])
          .join(' ');
    }
    if (b.demonstration?.kind === 'speaker' && moves.length === 3)
      choice += ' · Compared Mara and Iris';
    return {
      keepsake:
        !legacy && i === chunks.length - 1
          ? keepsakeFor(id, trail, outcome(stage, chunks[i]))
          : undefined,
      title: b.title,
      choice,
      result: report(stage, chunks[i], !legacy && i === chunks.length - 1 ? id : undefined),
      lesson: legacy ? b.hint : (caseLessons.get(b) ?? explainAnswer(b, m)),
      ...(i === 0 ? { technical: technicalNote(id, trail) } : {}),
    };
  });
}
