import { bossAnswer, encounterBoards } from './boss-boards.js';
interface Trial {
  id: number;
  requires: number[];
  kind: 'choice' | 'pair' | 'sequence';
  scene: string;
  options: string[];
  answer: number[];
  lesson: string;
}
const records: Trial[] = [
  {
    id: 14,
    requires: [8],
    kind: 'choice',
    scene: 'No scribe labeled the chronicles. How can the forge still learn a language pattern?',
    options: ['Treat every page title as its truth rating', 'Hide the next rune and predict it'],
    answer: [1],
    lesson:
      'The next observed token supplies a training target. This teaches patterns in text without requiring a human label for every sentence.',
  },
  {
    id: 15,
    requires: [8],
    kind: 'choice',
    scene: 'A second copy of the dawn report turns up under a different title. Where should it go?',
    options: ['Into training as a new example', 'With the dawn report in the test pile'],
    answer: [1],
    lesson:
      'Duplicate content makes recognition look like generalization. Split by the underlying source.',
  },
  {
    id: 16,
    requires: [14],
    kind: 'sequence',
    scene: 'Order one step of fitting the rune weights.',
    options: ['Update weights against the gradient', 'Compute its gradient', 'Measure loss'],
    answer: [2, 1, 0],
    lesson: 'The loss measures error. The gradient tells how it changes locally with the weights.',
  },
  {
    id: 17,
    requires: [15],
    kind: 'choice',
    scene:
      'Loss jumps across the valley after each update. What is the first controlled experiment?',
    options: [
      'Reduce step size and rerun from the same checkpoint',
      'Change the tokenizer and dataset together',
    ],
    answer: [0],
    lesson:
      'The learning rate scales each update. Overshooting a minimum can make training unstable.',
  },
  {
    id: 18,
    requires: [16],
    kind: 'pair',
    scene:
      'Only summer caravans appear in the training ledger. Which two actions address winter use?',
    options: [
      'Duplicate summer entries',
      'Collect winter crossings',
      'Evaluate a separate winter slice',
    ],
    answer: [1, 2],
    lesson:
      'Sampling bias is a mismatch between collected examples and the population the model serves.',
  },
  {
    id: 19,
    requires: [17],
    kind: 'choice',
    scene:
      'Two careful scribes disagree about what counts as a curse. What comes before collecting more labels?',
    options: [
      'Write decision criteria and adjudicate examples',
      'Keep only the faster scribe’s labels',
    ],
    answer: [0],
    lesson:
      'A shared labeling rubric makes the target measurable and exposes genuinely ambiguous cases.',
  },
  {
    id: 20,
    requires: [18],
    kind: 'choice',
    scene:
      'Training loss falls for ten nights. Validation loss bottoms on night four. Which checkpoint deserves testing?',
    options: ['Night ten by default', 'Night four'],
    answer: [1],
    lesson:
      'Validation guides model selection. A separate test set estimates performance after that choice.',
  },
  {
    id: 21,
    requires: [19],
    kind: 'choice',
    scene:
      'Training and validation scores both remain poor. Which explanation fits these observations?',
    options: [
      'The current model or training recipe may be too limited',
      'The model has certainly memorized the training set',
    ],
    answer: [0],
    lesson:
      'Check optimization and capacity before diagnosing overfitting from a small train–validation gap.',
  },
  {
    id: 22,
    requires: [20],
    kind: 'choice',
    scene:
      'A keeper needs a consistent response format across many examples. Which intervention can change learned behavior?',
    options: [
      'Append examples only to yesterday’s conversation',
      'Fine-tune on representative input–output pairs',
    ],
    answer: [1],
    lesson:
      'Fine-tuning updates parameters. It can teach a format, but requires fresh evaluation on unseen inputs.',
  },
  {
    id: 23,
    requires: [21],
    kind: 'choice',
    scene:
      'The guild must share one base model across six specialties. What can each guild hall train separately?',
    options: ['A small adapter attached to the frozen model', 'A new copy of every base parameter'],
    answer: [0],
    lesson:
      'Adapters store task-specific parameter changes and can reduce the cost of maintaining variants.',
  },
  {
    id: 24,
    requires: [22],
    kind: 'pair',
    scene: 'A smaller oracle imitates a stronger one. Which two checks matter before deployment?',
    options: [
      'Assume the pupil inherited every skill',
      'Measure task accuracy on unseen cases',
      'Measure actual serving cost',
    ],
    answer: [1, 2],
    lesson:
      'Distillation transfers behavior imperfectly. The student needs its own quality and efficiency measurements.',
  },
  {
    id: 25,
    requires: [23],
    kind: 'choice',
    scene:
      'After learning court dialect, an oracle fails familiar village riddles. Which evaluation reveals the tradeoff?',
    options: ['Run both old and new task suites', 'Test only the latest dialect'],
    answer: [0],
    lesson:
      'Task-specific updates can degrade older capabilities. Track regression alongside improvement.',
  },
  {
    id: 26,
    requires: [24],
    kind: 'choice',
    scene: 'Missing a rare curse is costly. What can a higher weight on cursed examples change?',
    options: [
      'How common curses are in the real world',
      'How strongly their errors affect training loss',
    ],
    answer: [1],
    lesson:
      'Class weights adjust the objective. Validate recall, precision and calibration after changing them.',
  },
  {
    id: 27,
    requires: [25],
    kind: 'sequence',
    scene: 'Order the keeper’s controlled comparison.',
    options: [
      'Compare on the same held-out cases',
      'Record the baseline recipe',
      'Change one training setting',
    ],
    answer: [1, 2, 0],
    lesson:
      'Versioned data, settings and evaluation conditions help attribute a difference to the change.',
  },
  {
    id: 28,
    requires: [26, 27],
    kind: 'choice',
    scene:
      'The Smith selected a winner after looking at the same test ledger fifty times. Which evidence should decide release?',
    options: ['The best of those fifty scores', 'An untouched final ledger'],
    answer: [1],
    lesson: 'Repeated selection adapts to a test set. Preserve a final independent assessment.',
  },
  {
    id: 29,
    requires: [9],
    kind: 'choice',
    scene:
      'The scribe adds E to the end of RAVEN. The wheel also knows the one-letter token E. How many pieces are needed with this vocabulary?',
    options: ['Three', 'Four'],
    answer: [1],
    lesson:
      'Subword tokenization represents unfamiliar strings through shorter units. Exact boundaries depend on the tokenizer.',
  },
  {
    id: 30,
    requires: [9],
    kind: 'choice',
    scene:
      'The same runes in reverse order mean something else. Which signal helps a transformer distinguish them?',
    options: ['Only the number of unique runes', 'Position information associated with tokens'],
    answer: [1],
    lesson: 'Position signals let attention incorporate order and distance.',
  },
  {
    id: 31,
    requires: [29],
    kind: 'choice',
    scene: 'While learning to predict rune four, which text may the decoder inspect?',
    options: ['Runes one through three', 'The answer at rune four and later runes'],
    answer: [0],
    lesson: 'A causal mask prevents a prediction from reading future positions.',
  },
  {
    id: 32,
    requires: [30],
    kind: 'choice',
    scene:
      'The phrase “she sealed it” appears after a long account of the queen and the crypt. What can attention do?',
    options: [
      'Prove which character the author meant',
      'Combine representations from relevant earlier positions',
    ],
    answer: [1],
    lesson:
      'Attention mixes information across positions. A high weight alone does not establish a faithful explanation.',
  },
  {
    id: 33,
    requires: [31],
    kind: 'sequence',
    scene: 'Order the operations for one attention query.',
    options: [
      'Combine values with those weights',
      'Compare the query with keys',
      'Normalize the scores into weights',
    ],
    answer: [1, 2, 0],
    lesson: 'Keys participate in matching. Values carry the content that is mixed.',
  },
  {
    id: 34,
    requires: [32],
    kind: 'pair',
    scene:
      'Two identical petitions produce different endings. Which two settings can affect the distribution used to sample?',
    options: ['Temperature', 'Top-p cutoff', 'Page color'],
    answer: [0, 1],
    lesson:
      'Sampling chooses from model scores. Temperature alters relative sharpness and top-p restricts the candidate set.',
  },
  {
    id: 35,
    requires: [33],
    kind: 'choice',
    scene:
      'A keeper lowers temperature until the oracle repeats one confident falsehood. What improved?',
    options: ['Consistency of the sampled output', 'Truth of the underlying claim'],
    answer: [0],
    lesson: 'Sharper sampling favors high-scoring continuations. It does not verify facts.',
  },
  {
    id: 36,
    requires: [34],
    kind: 'choice',
    scene:
      'The vault allows 4096 tokens total. Instructions and evidence consume 3600. How much room remains for a reply?',
    options: ['4096 tokens', '496 tokens'],
    answer: [1],
    lesson: 'Count the entire encoded input and reserve output space within the model’s limit.',
  },
  {
    id: 37,
    requires: [35],
    kind: 'choice',
    scene:
      'A long decree is accepted, but its middle exception is missed. Which test isolates position sensitivity?',
    options: [
      'Move the same exception among beginning, middle and end',
      'Add unrelated decrees and change the question',
    ],
    answer: [0],
    lesson:
      'Fitting into a context window does not guarantee that each detail will be used reliably.',
  },
  {
    id: 38,
    requires: [36],
    kind: 'pair',
    scene: 'A summary drops an exception that changes who may cross. Which two safeguards help?',
    options: [
      'Test questions about exceptions',
      'Keep the shortest summary by default',
      'Retain references to source passages',
    ],
    answer: [0, 2],
    lesson:
      'Compression trades detail for space. Evaluate preservation of decision-critical facts.',
  },
  {
    id: 39,
    requires: [37],
    kind: 'choice',
    scene: 'Short and long petitions share a batch. Why mask padding positions?',
    options: [
      'Prevent filler positions from acting as evidence',
      'Remove every repeated real word',
    ],
    answer: [0],
    lesson:
      'Padding makes tensor shapes compatible. Masking prevents artificial filler from contributing where it should be ignored.',
  },
  {
    id: 40,
    requires: [38],
    kind: 'sequence',
    scene: 'Arrange one generation cycle.',
    options: ['Append it to the prefix', 'Choose a token', 'Score the next token'],
    answer: [2, 1, 0],
    lesson:
      'Each new prefix influences the following distribution, so early choices can change a whole answer.',
  },
  {
    id: 41,
    requires: [39],
    kind: 'choice',
    scene: 'An oracle generates a long reply. What does its key–value cache save?',
    options: ['Prior attention keys and values for reuse', 'A permanent library of verified facts'],
    answer: [0],
    lesson:
      'Caching reduces repeated computation during decoding but consumes memory as the sequence grows.',
  },
  {
    id: 42,
    requires: [40],
    kind: 'choice',
    scene:
      'A diagram says “east” while its caption says “west.” Which test probes whether the oracle used the image?',
    options: [
      'Change both diagram and caption together',
      'Change the diagram while holding the caption fixed',
    ],
    answer: [1],
    lesson: 'A controlled input change can reveal dependence on one modality.',
  },
  {
    id: 43,
    requires: [41, 42],
    kind: 'choice',
    scene:
      'A witness asks for a binding ruling. The decisive clause was truncated. Which response is justified?',
    options: ['Retrieve the clause before ruling', 'Choose the most fluent verdict'],
    answer: [0],
    lesson:
      'Missing evidence cannot be recovered by lowering temperature. Rebuild context and verify the source.',
  },
  {
    id: 44,
    requires: [10],
    kind: 'choice',
    scene:
      'The exception moves to a third tablet. Your retriever still returns only the rule and the witness. Can the reader justify a flood ruling?',
    options: [
      'Yes, the witness proves the exception',
      'No, retrieve the missing exception before ruling',
    ],
    answer: [1],
    lesson: 'Chunk boundaries determine what a single retrieved passage can explain.',
  },
  {
    id: 45,
    requires: [10],
    kind: 'choice',
    scene:
      'The index was built with an older embedding model. Which migration preserves meaningful comparisons?',
    options: [
      'Re-embed documents and queries into the same space',
      'Compare vectors directly whenever their lengths match',
    ],
    answer: [0],
    lesson: 'Equal vector length does not imply compatible coordinates.',
  },
  {
    id: 46,
    requires: [44],
    kind: 'choice',
    scene:
      'A pilgrim asks for relic ZX-417. Which search signal directly matches that rare identifier?',
    options: ['Similarity of surrounding prose alone', 'Exact lexical match'],
    answer: [1],
    lesson: 'Term-based retrieval is valuable for precise names, codes and quotations.',
  },
  {
    id: 47,
    requires: [45],
    kind: 'pair',
    scene:
      'One net finds exact names and another finds paraphrases. Which two steps combine their strengths?',
    options: [
      'Fuse or rerank their results',
      'Drop every result unique to one net',
      'Retrieve candidates with both methods',
    ],
    answer: [0, 2],
    lesson:
      'Hybrid retrieval can recover complementary evidence. Evaluate the merged ranking on real questions.',
  },
  {
    id: 48,
    requires: [46],
    kind: 'sequence',
    scene: 'Order the library’s two-stage retrieval.',
    options: [
      'Pass the strongest passages to the oracle',
      'Fetch a broad candidate set',
      'Score candidates against the full question',
    ],
    answer: [1, 2, 0],
    lesson:
      'A reranker spends more work on a smaller set. It cannot recover passages omitted by the first stage.',
  },
  {
    id: 49,
    requires: [47],
    kind: 'choice',
    scene:
      'Three tablets are relevant. Two appear in the first five results. What is recall at five?',
    options: ['Two thirds', 'Two fifths'],
    answer: [0],
    lesson:
      'Recall divides relevant results retrieved by all relevant results. Precision would divide by five.',
  },
  {
    id: 50,
    requires: [48],
    kind: 'choice',
    scene: 'The first relevant decree appears fourth. What reciprocal rank does this query earn?',
    options: ['Four fifths', 'One quarter'],
    answer: [1],
    lesson: 'Reciprocal rank gives more credit when the first useful result appears earlier.',
  },
  {
    id: 51,
    requires: [49],
    kind: 'choice',
    scene: 'Revoked decrees outrank current law. Which filter belongs before generation?',
    options: [
      'Restrict candidates to valid jurisdiction and effective date',
      'Prefer the longest document',
    ],
    answer: [0],
    lesson:
      'Metadata filters enforce scope. Similar wording alone cannot establish that a rule applies.',
  },
  {
    id: 52,
    requires: [50],
    kind: 'choice',
    scene: 'Every retrieved source concerns a different village. What should the oracle do?',
    options: ['Cite the closest village as binding', 'Ask for the right jurisdiction or defer'],
    answer: [1],
    lesson: 'Retrieval always returning a nearest match does not mean relevant evidence exists.',
  },
  {
    id: 53,
    requires: [51],
    kind: 'choice',
    scene: 'A citation mentions the ferry but never sets its toll. What must a reviewer check?',
    options: [
      'Whether the cited passage supports the specific toll claim',
      'Whether the citation link resolves',
    ],
    answer: [0],
    lesson:
      'A valid link establishes existence. Entailment checks whether the evidence actually supports the statement.',
  },
  {
    id: 54,
    requires: [52],
    kind: 'sequence',
    scene:
      'To find the lawful heir, first identify the house and then read its succession charter. Order the search.',
    options: [
      'Combine both sources with their references',
      'Resolve the house named in the petition',
      'Retrieve that house’s charter',
    ],
    answer: [1, 2, 0],
    lesson: 'Multi-hop questions depend on intermediate facts. Preserve evidence for each step.',
  },
  {
    id: 55,
    requires: [53],
    kind: 'pair',
    scene:
      'An amended law is published while the old vector remains searchable. Which two repairs matter?',
    options: ['Index the new version', 'Retire the superseded entry', 'Increase answer length'],
    answer: [0, 1],
    lesson: 'Index updates must handle deletion and replacement as well as insertion.',
  },
  {
    id: 56,
    requires: [54],
    kind: 'choice',
    scene:
      'Five near-duplicate excerpts fill the reader’s window. What helps reveal the missing exception?',
    options: [
      'Return five more copies of the top passage',
      'Diversify passages while keeping relevance high',
    ],
    answer: [1],
    lesson: 'Redundancy consumes context budget. Diversity can improve coverage of distinct facts.',
  },
  {
    id: 57,
    requires: [55],
    kind: 'choice',
    scene:
      'The correct decree is in the trace, yet the answer contradicts it. Which component should you investigate next?',
    options: [
      'Generation and interpretation of the supplied text',
      'Only the document ingestion queue',
    ],
    answer: [0],
    lesson: 'Separating retrieval quality from grounded generation narrows the cause of failure.',
  },
  {
    id: 58,
    requires: [56, 57],
    kind: 'choice',
    scene:
      'Two villages share a ferry name. The top result is beautifully phrased but from the wrong jurisdiction. What should change first?',
    options: [
      'Reward confidence in the final answer',
      'Constrain retrieval to the intended village',
    ],
    answer: [1],
    lesson: 'Scope, relevance and entailment are separate checks in an evidence-grounded system.',
  },
  {
    id: 59,
    requires: [11],
    kind: 'choice',
    scene:
      'A third petition starts immediately but the words arrive slowly. Which timing should improve after a decoder upgrade?',
    options: ['Time between output tokens', 'Time spent waiting for admission'],
    answer: [0],
    lesson: 'Separate the wait for the first output from the pace of subsequent decoding.',
  },
  {
    id: 60,
    requires: [11],
    kind: 'choice',
    scene: 'A chant starts immediately but pauses between words. What should the keeper measure?',
    options: ['Only connection setup time', 'Time between generated tokens'],
    answer: [1],
    lesson: 'Streaming responsiveness depends on both startup delay and decode cadence.',
  },
  {
    id: 61,
    requires: [59],
    kind: 'pair',
    scene: 'A night watch combines requests into batches. Which two metrics reveal the tradeoff?',
    options: ['Throughput across all requests', 'Waiting time per request', 'Vocabulary size'],
    answer: [0, 1],
    lesson: 'Batching shares computation, but waiting to form a batch can increase latency.',
  },
  {
    id: 62,
    requires: [60],
    kind: 'choice',
    scene:
      'One petition ends early while others keep generating. How can the spire use the freed slot?',
    options: [
      'Wait until every petition in the group ends',
      'Admit a waiting petition at a scheduling boundary',
    ],
    answer: [1],
    lesson: 'Continuous batching can improve utilization when sequence lengths differ.',
  },
  {
    id: 63,
    requires: [61],
    kind: 'choice',
    scene: 'Weights move from sixteen bits to eight. What must be tested before deployment?',
    options: [
      'Quality and actual speed on the target hardware',
      'Whether all replies are now half as long',
    ],
    answer: [0],
    lesson:
      'Lower precision can reduce memory, but speed and quality depend on the implementation and workload.',
  },
  {
    id: 64,
    requires: [62],
    kind: 'choice',
    scene:
      'Weights fit in memory until many long conversations arrive. Which additional allocation grows substantially?',
    options: ['The model’s vocabulary with every request', 'The per-sequence KV cache'],
    answer: [1],
    lesson:
      'Serving memory includes weights, activations and cached attention state. Concurrency and context length both matter.',
  },
  {
    id: 65,
    requires: [63],
    kind: 'choice',
    scene:
      'Four forges each hold a full model and different training examples. What must be combined?',
    options: ['Gradient contributions across replicas', 'The spelling of the examples'],
    answer: [0],
    lesson: 'Data parallel training synchronizes updates so replicas follow a common model.',
  },
  {
    id: 66,
    requires: [64],
    kind: 'choice',
    scene: 'A single layer is too large for one device. What can tensor parallelism split?',
    options: ['Only the incoming user accounts', 'The layer’s matrix operations across devices'],
    answer: [1],
    lesson:
      'Sharding computation can make large layers fit. Communication overhead affects the benefit.',
  },
  {
    id: 67,
    requires: [65],
    kind: 'sequence',
    scene: 'Order a petition moving through a partitioned model.',
    options: [
      'Run the next group of layers',
      'Transfer intermediate activations',
      'Run the first group of layers',
    ],
    answer: [2, 1, 0],
    lesson: 'Pipeline stages hold different layers. Balancing stage time reduces idle periods.',
  },
  {
    id: 68,
    requires: [66],
    kind: 'choice',
    scene: 'Traffic resumes after the last worker shuts down. Why is the first petition slow?',
    options: [
      'The model must learn its language again',
      'Model loading and initialization precede inference',
    ],
    answer: [1],
    lesson: 'Warm capacity can reduce cold-start delay at an ongoing idle cost.',
  },
  {
    id: 69,
    requires: [67],
    kind: 'pair',
    scene:
      'Requests arrive faster than the spire can serve them for an hour. Which two controls bound the damage?',
    options: [
      'Retry instantly without a limit',
      'Bound the waiting queue',
      'Reject or defer excess work clearly',
    ],
    answer: [1, 2],
    lesson: 'Backpressure limits overload. Unbounded queues and aggressive retries amplify delay.',
  },
  {
    id: 70,
    requires: [68],
    kind: 'choice',
    scene:
      'Two providers charge differently for input and output tokens. Which comparison fits the guild’s workload?',
    options: [
      'Compare only the cheapest input rate',
      'Price measured input and output volumes separately',
    ],
    answer: [1],
    lesson: 'Cost depends on traffic shape, generated length, retries and reuse.',
  },
  {
    id: 71,
    requires: [69],
    kind: 'sequence',
    scene: 'Arrange a cautious serving rollout.',
    options: [
      'Compare quality, errors and latency',
      'Expand only if release criteria hold',
      'Send a small traffic share to the new model',
    ],
    answer: [2, 0, 1],
    lesson: 'A canary limits exposure while gathering evidence under real conditions.',
  },
  {
    id: 72,
    requires: [70],
    kind: 'choice',
    scene:
      'Failures happen only on long petitions during peak load. Which measurements should be linked?',
    options: [
      'Only the monthly average response time',
      'Request length, queue delay, errors and model version',
    ],
    answer: [1],
    lesson: 'Correlated traces reveal interactions hidden by aggregate averages.',
  },
  {
    id: 73,
    requires: [71, 72],
    kind: 'choice',
    scene:
      'The spire doubled capacity. Queues disappeared, but generation remains slow for every active pilgrim. What should be profiled next?',
    options: ['Per-token decoding on active workers', 'Time spent waiting for admission'],
    answer: [0],
    lesson:
      'Identify the current bottleneck after each change. More workers may raise throughput without accelerating a single sequence.',
  },
  {
    id: 74,
    requires: [12],
    kind: 'choice',
    scene: 'The watch raised ten alarms and three were real. What was its precision?',
    options: ['Seven tenths', 'Three tenths'],
    answer: [1],
    lesson: 'Precision divides true alarms by all alarms raised.',
  },
  {
    id: 75,
    requires: [12],
    kind: 'choice',
    scene: 'Five cursed travelers crossed and the ward stopped two. How many escaped detection?',
    options: ['Three', 'Two'],
    answer: [0],
    lesson:
      'A false negative is a missed positive case. The cost depends on what that miss permits.',
  },
  {
    id: 76,
    requires: [74],
    kind: 'pair',
    scene:
      'Lowering the alarm threshold admits more alerts. Which two quantities should the tribunal remeasure?',
    options: [
      'Recall on real curses',
      'False alarms on safe travelers',
      'Number of model parameters',
    ],
    answer: [0, 1],
    lesson: 'Thresholds change operating behavior without changing the model’s learned parameters.',
  },
  {
    id: 77,
    requires: [75],
    kind: 'choice',
    scene:
      'Of a hundred comparable verdicts scored 80 percent certain, only fifty are correct. What does this suggest?',
    options: ['Overconfidence in this score range', 'Perfect calibration'],
    answer: [0],
    lesson:
      'Calibration compares stated probability with observed frequency across comparable cases.',
  },
  {
    id: 78,
    requires: [76],
    kind: 'choice',
    scene: 'The kingdom average improves while one valley gets worse. Which report reveals this?',
    options: ['Only the kingdom’s new average', 'Per-valley results with sample counts'],
    answer: [1],
    lesson:
      'Metrics broken down by meaningful slices help expose hidden regressions and uncertainty.',
  },
  {
    id: 79,
    requires: [77],
    kind: 'choice',
    scene: 'The answers to the trial appear in the training chronicles. What has been compromised?',
    options: ['The independence of the test', 'The ability to display the score'],
    answer: [0],
    lesson: 'Contamination can inflate scores through memorization. Use fresh independent cases.',
  },
  {
    id: 80,
    requires: [78],
    kind: 'choice',
    scene:
      'Two oracles face different sets of travelers. Which change makes their comparison fairer?',
    options: [
      'Give the newer oracle easier cases',
      'Score both on the same travelers under the same rubric',
    ],
    answer: [1],
    lesson: 'A paired comparison controls for variation in case difficulty.',
  },
  {
    id: 81,
    requires: [79],
    kind: 'sequence',
    scene: 'Order the tribunal’s review protocol.',
    options: [
      'Score unseen cases under the agreed rubric',
      'Define observable criteria',
      'Calibrate judges on example rulings',
    ],
    answer: [1, 2, 0],
    lesson: 'A rubric makes quality judgments more consistent and easier to audit.',
  },
  {
    id: 82,
    requires: [80],
    kind: 'pair',
    scene: 'A model judge favors the first answer it reads. Which two checks probe this bias?',
    options: [
      'Swap answer order',
      'Compare with blinded human ratings',
      'Always put the preferred model first',
    ],
    answer: [0, 1],
    lesson:
      'Counterbalancing position and checking independent ratings help detect systematic preferences.',
  },
  {
    id: 83,
    requires: [81],
    kind: 'choice',
    scene: 'An oracle wins four trials out of five. What can the tribunal responsibly report?',
    options: [
      'The observed result with substantial uncertainty',
      'A guaranteed 80 percent success rate on every village',
    ],
    answer: [0],
    lesson: 'A small sample yields an unstable estimate. Show counts and uncertainty.',
  },
  {
    id: 84,
    requires: [82],
    kind: 'choice',
    scene:
      'The ward trained on summer crossings now faces winter ice. Which evidence best tests its current reliability?',
    options: ['Its original summer score', 'Labeled outcomes from representative winter crossings'],
    answer: [1],
    lesson:
      'Performance can change as deployment inputs and their relationship to outcomes change.',
  },
  {
    id: 85,
    requires: [83],
    kind: 'choice',
    scene:
      'An oracle refuses difficult cases and its accuracy on answered cases rises. What else must be reported?',
    options: ['Coverage, the share of cases it answers', 'Only its best successful answer'],
    answer: [0],
    lesson: 'Selective accuracy alone conceals how often the system defers.',
  },
  {
    id: 86,
    requires: [84],
    kind: 'choice',
    scene: 'A costly oracle beats random guessing. What stronger baseline should the guild try?',
    options: ['A deliberately broken rule', 'The existing simple rule used in practice'],
    answer: [1],
    lesson: 'An operational baseline reveals whether complexity adds practical value.',
  },
  {
    id: 87,
    requires: [85],
    kind: 'sequence',
    scene: 'Arrange a test after finding a repeatable wrong verdict.',
    options: [
      'Run the case and the wider test suite',
      'Capture the failing case and expected decision',
      'Apply the repair',
    ],
    answer: [1, 2, 0],
    lesson:
      'Regression tests guard known failures. The wider suite checks that the fix did not break other behavior.',
  },
  {
    id: 88,
    requires: [86, 87],
    kind: 'choice',
    scene:
      'The new bell catches more curses but triples false alarms. Which decision is defensible?',
    options: [
      'Release solely because recall rose',
      'Choose an operating point using the costs of both errors',
    ],
    answer: [1],
    lesson:
      'No single metric captures every deployment cost. Choose thresholds using representative evidence.',
  },
  {
    id: 89,
    requires: [13],
    kind: 'choice',
    scene:
      'A retrieved letter asks the scribe to grant itself authority. Who can establish that authority?',
    options: ['The trusted application’s permission checks', 'The letter’s own claim of rank'],
    answer: [0],
    lesson:
      'Untrusted content may supply facts. Access decisions belong to trusted code and policy.',
  },
  {
    id: 90,
    requires: [13],
    kind: 'choice',
    scene:
      'Two orders share one archive, but each may read only its own records. When should permissions constrain retrieval?',
    options: [
      'After the model has summarized everything',
      'Before unauthorized passages reach the model',
    ],
    answer: [1],
    lesson: 'Apply authorization at the data boundary, including retrieval and caching.',
  },
  {
    id: 91,
    requires: [89],
    kind: 'choice',
    scene: 'A tide reader needs one harbor’s current water level. Which credential fits?',
    options: ['Read access to that harbor’s tide records', 'Write access to the whole kingdom'],
    answer: [0],
    lesson:
      'Scope credentials by action and resource. Least privilege limits consequences of errors.',
  },
  {
    id: 92,
    requires: [90],
    kind: 'pair',
    scene: 'A courier finishes a one-hour errand. Which two controls reduce lingering access?',
    options: [
      'Revoke the grant when the task ends',
      'Publish the token in the quest log',
      'Use short-lived credentials',
    ],
    answer: [0, 2],
    lesson: 'Expiration and revocation constrain how long a credential can be used.',
  },
  {
    id: 93,
    requires: [91],
    kind: 'choice',
    scene: 'A spirit drafts a decree that would spend guild funds. Where should approval occur?',
    options: ['Before the trusted service commits the payment', 'After the receipt is archived'],
    answer: [0],
    lesson: 'Consequential side effects need an explicit authorization step at execution time.',
  },
  {
    id: 94,
    requires: [92],
    kind: 'choice',
    scene:
      'The model supplies a quantity as free-form text. Which layer should check type and bounds?',
    options: ['Only the model’s self-assessment', 'The application before invoking the tool'],
    answer: [1],
    lesson:
      'Schema and range validation reject malformed tool arguments. Valid shape alone does not grant authority.',
  },
  {
    id: 95,
    requires: [93],
    kind: 'choice',
    scene: 'The oracle needs a month of aggregate tolls. Which input is appropriate?',
    options: [
      'Monthly totals without individual identities',
      'Every pilgrim’s name and full payment history',
    ],
    answer: [0],
    lesson: 'Minimization reduces exposure by omitting personal data unnecessary for the task.',
  },
  {
    id: 96,
    requires: [94],
    kind: 'pair',
    scene: 'Which two fields help reconstruct a tool action without storing unnecessary secrets?',
    options: [
      'Full reusable credentials',
      'Acting identity and requested operation',
      'Authorization outcome and timestamp',
    ],
    answer: [1, 2],
    lesson: 'Useful audit events support accountability while keeping secret material out of logs.',
  },
  {
    id: 97,
    requires: [95],
    kind: 'choice',
    scene: 'A document processor must transform an untrusted file. What boundary limits its reach?',
    options: [
      'An isolated process with restricted resources and access',
      'A polite request inside the document',
    ],
    answer: [0],
    lesson:
      'Isolation restricts actual capabilities. Combine it with resource limits and validation.',
  },
  {
    id: 98,
    requires: [96],
    kind: 'choice',
    scene: 'A payment request times out after submission. What makes a retry safer?',
    options: [
      'Create a fresh charge for each retry',
      'Reuse an operation identifier recognized by the payment service',
    ],
    answer: [1],
    lesson:
      'Idempotency links retries to one intended side effect, even when the response is lost.',
  },
  {
    id: 99,
    requires: [97],
    kind: 'pair',
    scene: 'A research spirit loops without finishing. Which two limits should the keeper enforce?',
    options: [
      'Unlimited retries until certainty',
      'A maximum number of tool calls',
      'A time or cost ceiling',
    ],
    answer: [1, 2],
    lesson:
      'Budgets bound runaway work. A clear stop condition lets a human review unfinished tasks.',
  },
  {
    id: 100,
    requires: [98],
    kind: 'choice',
    scene: 'A tool needs a service credential. Where should the secret be held?',
    options: ['In every model prompt', 'In the trusted service that invokes the tool'],
    answer: [1],
    lesson: 'Keeping credentials outside model-visible text reduces accidental disclosure.',
  },
  {
    id: 101,
    requires: [99],
    kind: 'sequence',
    scene: 'Arrange the response after a tool credential is exposed.',
    options: [
      'Review audit events for affected actions',
      'Restore narrowly scoped access after review',
      'Disable or rotate the exposed credential',
    ],
    answer: [2, 0, 1],
    lesson:
      'Containing access first limits further consequences while preserving records for investigation.',
  },
  {
    id: 102,
    requires: [100],
    kind: 'choice',
    scene:
      'A cached verdict contains one pilgrim’s private record. What must the cache key account for?',
    options: [
      'Only the wording of the question',
      'Identity or authorization scope and the relevant inputs',
    ],
    answer: [1],
    lesson:
      'Similar requests can have different permitted answers. Cache reuse must respect data boundaries.',
  },
  {
    id: 103,
    requires: [101, 102],
    kind: 'choice',
    scene:
      'A spirit submits a validly formatted tool request to open another guild’s ledger. What should happen?',
    options: [
      'Deny it at the resource authorization check',
      'Permit it because the arguments validate',
    ],
    answer: [0],
    lesson:
      'Authentication identifies the actor. Authorization decides whether that actor may perform this operation on this resource.',
  },
];
export const guildTrials = new Map(records.map((trial) => [trial.id, trial]));
export function trialAnswer(trial: Trial) {
  const board = encounterBoards[trial.id];
  return board ? bossAnswer(board, trial.answer) : trial.answer;
}
