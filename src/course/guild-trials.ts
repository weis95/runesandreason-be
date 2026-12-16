import { bossAnswer, encounterBoards } from './boss-boards.js';
interface Trial {
  id: number;
  requires: number[];
  kind: 'choice' | 'pair' | 'sequence';
  scene: string;
  options: string[];
  answer: number[];
  lesson: string;
  hint: string;
}
const records: Trial[] = [
  {
    id: 14,
    hint: 'Try reading a chronicle one piece at a time. Which hidden piece could the clerk uncover immediately to score the guess?',
    requires: [8],
    kind: 'choice',
    scene:
      'The smith wants the mirror to learn to continue a chronicle one piece at a time, using only what came before. Which prediction can she score directly from each line?',
    options: [
      'The title at the top of every page',
      'The next token in the line',
      'A missing token with the rest of the line visible',
    ],
    answer: [1],
    lesson:
      'The next token was already on the page. That gives the mirror both a prediction to make and an answer to learn from. This is self-supervised training. A mirror can learn to finish a false story just as readily as a true one.',
  },
  {
    id: 15,
    hint: 'Read the voyage seal on the new copy. Has the event itself changed?',
    requires: [8],
    kind: 'choice',
    scene:
      'The clerk must keep a second copy of the dawn report, filed as “Morning Watch.” Where should it go to preserve the split you just made?',
    options: [
      'In training, under its new title',
      'In the test pile beside the first dawn report',
      'Split the two copies evenly between the piles',
    ],
    answer: [1],
    lesson:
      'Voyage VII stayed in training and VIII stayed in the test pile. Grouping by voyage prevents data leakage. Otherwise the mirror could pass by remembering another account of the very crossing on its exam.',
  },
  {
    id: 16,
    hint: 'The gradient belongs to a particular loss, and the weight update needs that gradient. Which quantity can you find first?',
    requires: [14],
    kind: 'sequence',
    scene:
      'A bad prediction costs the mirror points. The loss measures that error. Its gradient describes how the loss changes as the weights change. Put one update of the mirror’s weights in order.',
    options: [
      'Nudge the weights against the gradient',
      'Find the gradient of the loss',
      'Measure the loss on this prediction',
    ],
    answer: [2, 1, 0],
    lesson:
      'First you measured the miss. The gradient tells you how the loss responds to a small change in each weight. A short step against it is one update of gradient descent.',
  },
  {
    id: 17,
    hint: 'For a fair test of step size, which parts of the earlier run need to stay the same?',
    requires: [15],
    kind: 'choice',
    scene:
      'The needle swings past the mark at every update. The smith suspects the learning rate is too high. Which comparison isolates that one factor?',
    options: [
      'Return to the same checkpoint and halve the learning rate',
      'Keep the learning rate and replace the training ledger',
      'Halve both the learning rate and the batch size',
    ],
    answer: [0],
    lesson:
      'The learning rate sets the size of an update. Running from the same checkpoint with a smaller step lets you see whether overshooting caused the swings.',
  },
  {
    id: 18,
    hint: 'Count the winter examples on the training bench and in the sealed exam. What can either pile currently tell you about ice?',
    requires: [16],
    kind: 'pair',
    scene:
      'The ferry runs year-round, but every crossing in the training and test ledgers took place in summer. The surveyors find a winter archive. Which two jobs would help the mirror learn winter conditions and give it a fair winter exam?',
    options: [
      'Copy the summer pages a second time',
      'Gather winter crossings for training',
      'Keep some winter crossings aside for testing',
      'Train on all winter pages and test on the summer archive',
    ],
    answer: [1, 2],
    lesson:
      'A ledger drawn entirely from summer crossings has a sampling bias. More summer pages add little evidence about ice. Separate winter training and test cases let the guild learn those conditions and check its work on fresh examples.',
  },
  {
    id: 19,
    hint: 'Before counting votes, ask each clerk what it would take for a broken seal to count as a curse.',
    requires: [17],
    kind: 'choice',
    scene:
      'One clerk marks a broken seal as cursed. Another marks the very same seal safe. What should they do before labeling a hundred more seals under a single standard?',
    options: [
      'Agree on a rule and try it together on disputed seals',
      'Count each split vote as half a curse and carry on',
      'Let each clerk label half the remaining seals by their own rule',
    ],
    answer: [0],
    lesson:
      'The clerks disagreed about the meaning of the label. A shared rubric makes their judgments comparable. Cases they still disagree on belong in the record too.',
  },
  {
    id: 20,
    hint: 'One ledger helped fit the weights. Which ledger gives the smith evidence about a checkpoint on other cases?',
    requires: [18],
    kind: 'choice',
    scene:
      'Three mirrors remain. On nights two, four and ten the training losses were 0.6, 0.4 and 0.1. On the same nights the validation losses were 0.7, 0.5 and 0.8. Lower is better. Which mirror should face the untouched test ledger?',
    options: ['The tenth mirror', 'The fourth mirror', 'The second mirror'],
    answer: [1],
    lesson:
      'You used validation loss to choose a checkpoint. Continuing to fit the training pages after night four hurt performance on the validation pages. An untouched test ledger can now judge the chosen mirror.',
  },
  {
    id: 21,
    hint: 'Think about how a mirror that memorized its lessons would do on a page from those lessons.',
    requires: [19],
    kind: 'choice',
    scene:
      'The mirror earns barely half marks on hundreds of training pages and scores just as poorly on fresh pages. A simple rule scores higher on both sets. Which diagnosis fits these results?',
    options: [
      'The mirror may be failing to learn even the training patterns',
      'The mirror has learned the training pages by heart',
      'The low scores must come from a change in the exam alone',
    ],
    answer: [0],
    lesson:
      'Underfitting shows up on familiar examples as well as fresh ones. Check the training setup and whether the model has enough capacity before blaming the test set.',
  },
  {
    id: 22,
    hint: 'An example can stay on the desk for one job. What would let the mirror carry the habit into a new room?',
    requires: [20],
    kind: 'choice',
    scene:
      'Six copyists use six different layouts for the same oath. The clerk wants one format to stick across future shifts. Which job would change the mirror’s weights?',
    options: [
      'Pin an example beside this morning’s petition',
      'Train on pairs of petitions and correctly formatted oaths',
      'Retrieve six well-formatted oaths for each new request',
    ],
    answer: [1],
    lesson:
      'Examples in a prompt guide that request. Fine-tuning uses example answers to update weights, so the formatting habit can carry over to later requests. Check it on oaths the mirror never studied.',
  },
  {
    id: 23,
    hint: 'The base mirror must stay shared. Look for something that can be fitted and removed for each guild.',
    requires: [21],
    kind: 'choice',
    scene:
      'There is room in the forge for one great mirror. Each of six guilds wants it to learn a different trade. What could the smith store separately for each guild while keeping the base weights fixed?',
    options: [
      'A small trainable module added to the shared layers',
      'A full replacement for every weight in the mirror',
      'A separate copy of the unchanged base weights',
    ],
    answer: [0],
    lesson:
      'An adapter gives a guild its own trainable parameters while all six guilds share the same frozen base model. Switching adapters changes the specialty without loading six separately trained base models.',
  },
  {
    id: 24,
    hint: 'The pupil is due to take the teacher’s shifts. What will matter on the first new petition and on the first bill?',
    requires: [22],
    kind: 'pair',
    scene:
      'A pocket mirror learns by copying the old oracle’s answers. The quartermaster will retire the oracle only if the pupil can handle new errands within budget. Which two checks matter?',
    options: [
      'Count how many answers the pupil copied during training',
      'Test the pupil on fresh errands',
      'Measure the cost of serving those errands',
      'Compare the pupil and oracle only on the training errands',
    ],
    answer: [1, 2],
    lesson:
      'Distillation transfers behavior from a teacher to a smaller student. The pupil still needs its own quality test and a cost measurement under the load it will actually carry.',
  },
  {
    id: 25,
    hint: 'A test of court dialect can see the new skill. Which test would notice the old one slipping away?',
    requires: [23],
    kind: 'choice',
    scene:
      'After the smith fine-tunes the mirror on court dialect, it stumbles over village riddles. Which comparison would reveal both what it gained and what it lost?',
    options: [
      'Score both court and village tasks before and after fine-tuning',
      'Set a harder examination in court dialect alone',
      'Compare court scores before training with village scores after it',
    ],
    answer: [0],
    lesson:
      'Fine-tuning on the court’s dialect can erode earlier skills. Comparing old and new tasks before and after training makes this forgetting visible.',
  },
  {
    id: 26,
    hint: 'The smith changed the loss calculation inside the forge. What did that change outside at the ferry?',
    requires: [24],
    kind: 'choice',
    scene:
      'One missed curse can close the ferry for a week. The smith gives each cursed example five times its old weight. What does that change?',
    options: [
      'How often a curse turns up at the real ferry',
      'How much an error on a curse counts during training',
      'How many cursed examples are stored in the ledger',
    ],
    answer: [1],
    lesson:
      'Class weighting makes mistakes on the rare class count more in the loss. Actual curses remain just as rare at the ferry. Use representative crossings to measure the resulting catches and false alarms.',
  },
  {
    id: 27,
    hint: 'How would another smith know what to repeat? When would both runs be ready to compare?',
    requires: [25],
    kind: 'sequence',
    scene:
      'Two smiths both claim that a smaller step fixed the mirror. Neither kept notes. Put their next comparison in an order another smith can repeat.',
    options: [
      'Score both runs on the same held-out cases',
      'Record the training recipe and run it as a baseline',
      'Run it again with only the step size changed',
    ],
    answer: [1, 2, 0],
    lesson:
      'You made a controlled comparison. Recording the baseline, changing one setting and using the same evaluation cases makes a difference in scores easier to attribute to that setting.',
  },
  {
    id: 28,
    hint: 'If a score influenced fifty earlier choices, can it still judge those choices independently?',
    requires: [26, 27],
    kind: 'choice',
    scene:
      'The Ashen Smith admits that scores from the “final” test ledger guided fifty tuning decisions. What could still give an independent release score?',
    options: [
      'The highest score from the fifty attempts',
      'A fresh, representative ledger kept out of tuning',
      'The average score across the fifty tuning attempts',
    ],
    answer: [1],
    lesson:
      'Night four won on validation loss. The Smith’s well-thumbed test ledger had become another tuning tool. A fresh, sealed sample gives the selected mirror an independent test.',
  },
  {
    id: 29,
    hint: 'Lay out RA, V and EN again, then look at the letter still on the table.',
    requires: [9],
    kind: 'choice',
    scene:
      'Add one E to the end of RAVEN. The only available pieces are RA, V, EN, NE and E. What is the smallest number of tokens that spells it exactly?',
    options: ['Three tokens', 'Four tokens', 'Six tokens'],
    answer: [1],
    lesson:
      'RA, V and EN filled three slots. The extra E needs a fourth. Tokens are pieces from a tokenizer’s vocabulary, so a word’s spelling alone tells you little about its token cost.',
  },
  {
    id: 30,
    hint: 'Count the words in both sentences. What changed even though the count stayed the same?',
    requires: [9],
    kind: 'choice',
    scene:
      'The keeper shows the mirror two token sequences, “wolf follows child” and “child follows wolf”. Each word is one token. What information distinguishes who follows whom?',
    options: [
      'The number of different tokens on the strip',
      'A signal encoding where each token sits in the sequence',
      'A count of how often each token appears',
    ],
    answer: [1],
    lesson:
      'Position information gives token order a place in the model’s calculations. Who follows whom depends on where the words sit, even when both sentences use exactly the same vocabulary.',
  },
  {
    id: 31,
    hint: 'If the decoder can see rune four, does predicting rune four still teach it to use the prefix?',
    requires: [29],
    kind: 'choice',
    scene:
      'A decoder trains on a strip of runes, one token per rune. To predict the fourth rune from all available past context without seeing the future, which runes may it read?',
    options: [
      'Only the first three',
      'The first four, including the target',
      'Only the third rune, because it is closest',
    ],
    answer: [0],
    lesson:
      'A causal mask prevents a prediction from reading later positions. During training the fourth rune supplies the answer for scoring after the model has predicted it from the first three.',
  },
  {
    id: 32,
    hint: 'Earlier mentions are clues. Think about the difference between using a clue and proving what an author meant.',
    requires: [30],
    kind: 'choice',
    scene:
      '“She sealed it,” reads the last line. The queen and the crypt were named a dozen lines earlier, still in view. How can attention help the model interpret that last line?',
    options: [
      'Certify exactly what the author intended',
      'Weigh earlier words as it interprets the pronouns',
      'Recover the queen’s name from earlier lines outside its context',
    ],
    answer: [1],
    lesson:
      'Attention lets the representation of one token use information from others. Earlier mentions can help resolve a reference, although the resulting interpretation can still be wrong.',
  },
  {
    id: 33,
    hint: 'Each value needs a weight. Where would that weight come from before the query has met the keys?',
    requires: [31],
    kind: 'sequence',
    scene:
      'The keeper needs the warning hidden among a dozen scraps. Each scrap has a key and a value. Put the work of one attention query in order.',
    options: [
      'Mix the values using their weights',
      'Score how well the query matches each key',
      'Turn the scores into weights that sum to one',
    ],
    answer: [1, 2, 0],
    lesson:
      'A query is compared with keys. Softmax turns those scores into weights, and the head uses the weights to combine values. Several scraps can contribute to one result.',
  },
  {
    id: 34,
    hint: 'Picture the very first token. Which settings alter its draw, and which sets a limit on when the reply must end?',
    requires: [32],
    kind: 'pair',
    scene:
      'Twice the oracle sees the same petition and samples a different next token. Which two settings directly shape the probability distribution used to draw that token?',
    options: [
      'Temperature',
      'Top-p sampling cutoff',
      'Maximum length of the finished reply',
      'The number of alternative tokens listed in the log',
    ],
    answer: [0, 1],
    lesson:
      'Temperature adjusts the relative spread of token probabilities. Top-p keeps a set of likely tokens whose probabilities reach the chosen cutoff. A length limit decides when to stop.',
  },
  {
    id: 35,
    hint: 'The oracle now agrees with itself. Has anyone checked the date in the wreck register?',
    requires: [33],
    kind: 'choice',
    scene:
      'Every time the keeper asks when the ferry sank, the cooled oracle gives the same wrong year. What did lowering the sampling temperature achieve here?',
    options: [
      'A more repeatable answer',
      'Better evidence for the year it named',
      'A more accurate estimate of how certain the oracle should be',
    ],
    answer: [0],
    lesson:
      'Lower temperature concentrates sampling on high-scoring tokens. The oracle can repeat a wrong date very consistently. Checking the wreck register would test the date itself.',
  },
  {
    id: 36,
    hint: 'Input and reply share one allowance. The clerk has already used part of it.',
    requires: [34],
    kind: 'choice',
    scene:
      'The keeper has already spent 3,600 tokens on the instructions and witness statements. The vault allows 4,096 tokens for input and reply together. How many can the reply still use?',
    options: ['4,096', '496', '596'],
    answer: [1],
    lesson:
      'You budgeted for the whole exchange. Subtracting the 3,600 input tokens leaves at most 496 output tokens under this shared limit.',
  },
  {
    id: 37,
    hint: 'To test position, decide what can move and what must stay exactly as it was.',
    requires: [35],
    kind: 'choice',
    scene:
      'A tax exemption sits halfway through a long decree. The oracle keeps charging the widow anyway. Which test isolates the effect of the exemption’s position?',
    options: [
      'Move that same clause to the start, middle and end and repeat the question',
      'Shorten the decree and ask about a different widow',
      'Move the exemption to the end and highlight it in bold',
    ],
    answer: [0],
    lesson:
      'Moving one unchanged clause lets you compare positions while keeping the facts and question fixed. Fitting a document inside the window does not guarantee every line will be used equally well.',
  },
  {
    id: 38,
    hint: 'Suppose the widow asks to cross. How would the clerk discover an omitted clause, and where would she find the original?',
    requires: [36],
    kind: 'pair',
    scene:
      'The short copy of the ferry law fits in a pocket. Unfortunately, it leaves out the widow’s exemption. Which two checks belong in the copyist’s routine?',
    options: [
      'Try questions whose answers depend on exceptions',
      'Award the contract to the shortest copy',
      'Keep references back to the full clauses',
      'Check only that the summary names the right ferry',
    ],
    answer: [0, 2],
    lesson:
      'Compression can remove the one detail that changes a ruling. Exception-sensitive questions reveal that loss. References let a reader recover the decisive wording from the source.',
  },
  {
    id: 39,
    hint: 'A blank slot and a word farther along the petition are hidden for different reasons. Which problem did the blank filler create?',
    requires: [37],
    kind: 'choice',
    scene:
      'To stack the slips evenly, the keeper fills the ends of short petitions with blank tokens. Why mark those blanks with a padding mask?',
    options: [
      'So the model can ignore the filler positions',
      'So earlier words cannot see later real words',
      'So the padded batch takes up no extra space in memory',
    ],
    answer: [0],
    lesson:
      'Padding makes unequal lengths fit in one batch. The padding mask keeps those extra positions out of attention. A causal mask handles the separate question of which real tokens may look ahead.',
  },
  {
    id: 40,
    hint: 'Before a token can join the prefix, the oracle needs to select it. What informs that selection?',
    requires: [38],
    kind: 'sequence',
    scene:
      'The oracle has generated “At the river”. It must now extend the text by one token. Put the steps of this turn in order.',
    options: [
      'Add the chosen token to the text',
      'Choose a token from the scores',
      'Score the possible next tokens',
    ],
    answer: [2, 1, 0],
    lesson:
      'Autoregressive generation feeds each chosen token back into the context for the next step. An early choice can change every word that follows it.',
  },
  {
    id: 41,
    hint: 'Think about the previous positions in this very reply. Which calculations would the next step otherwise repeat?',
    requires: [39],
    kind: 'choice',
    scene:
      'The oracle is extending a long oath one token at a time. The prefix is unchanged, but each new token brings its own query. Which part of the attention calculation can the decoder reuse?',
    options: [
      'Attention keys and values from earlier token positions',
      'The last query’s attention weights over the earlier tokens',
      'The last token’s final probabilities for the next token',
    ],
    answer: [0],
    lesson:
      'The KV cache stores keys and values for the unchanged prefix. A new query can reuse them, but it still needs its own attention scores. The cache grows as the sequence gets longer.',
  },
  {
    id: 42,
    hint: 'If the caption changes at the same time as the image, can you tell which change caused the new answer?',
    requires: [40],
    kind: 'choice',
    scene:
      'An arrow points east, the caption says “west” and the oracle answers “west”. Which second reading isolates the effect of changing the image?',
    options: [
      'Reverse the arrow and rewrite the caption too',
      'Turn the arrow north and keep the caption unchanged',
      'Keep the arrow and replace the caption with “east”',
    ],
    answer: [1],
    lesson:
      'Changing only the picture isolates its contribution. Compare the answers across several such pairs to see how reliably the model pays attention to visual evidence.',
  },
  {
    id: 43,
    hint: 'Ask which line gives the judge the authority to sign. Is that line in the text the judge can read?',
    requires: [41, 42],
    kind: 'choice',
    scene:
      'On the next petition, the decisive clause falls beyond the context limit. What should the judge do before signing?',
    options: [
      'Bring the missing clause into view and check it before ruling',
      'Sign the better-worded of the two proposed rulings',
      'Ask for a shorter version of the text already in view',
    ],
    answer: [0],
    lesson:
      'The first scroll fit the four-token report and six-token law exactly. When a later clause was cut off, the judge needed to recover it. Fluency cannot supply a missing condition of the law.',
  },
  {
    id: 44,
    hint: 'The witness knows the water level. Who supplies the rule for that level?',
    requires: [10],
    kind: 'choice',
    scene:
      'Another clerk puts the flood exception on a separate tablet. The reader receives only “Pass at dawn” and a witness’s flood report. Do those passages establish what the ferry must do in a flood?',
    options: [
      'Yes, the witness supplies the missing legal rule',
      'No, it needs the part of the law that covers floods',
      'Yes, assume the general rule applies in every condition',
    ],
    answer: [1],
    lesson:
      'The flood report establishes the water level. Only the law establishes what to do about it. A chunk boundary that splits a rule from its exception can leave a reader with an incomplete basis for a decision.',
  },
  {
    id: 45,
    hint: 'Two maps can have the same number of axes and still put their landmarks in entirely different places.',
    requires: [10],
    kind: 'choice',
    scene:
      'The librarian buys a new compass for finding passages by meaning. The old index was drawn with a different compass. How should she prepare the shelves for the new embedding model?',
    options: [
      'Encode the passages and the search questions with compatible encoders for the new space',
      'Keep the old vectors as long as they have the right number of coordinates',
      'Encode new passages only and mix them with the old vectors',
    ],
    answer: [0],
    lesson:
      'Embedding coordinates get their meaning from the model that produced them. Equal vector lengths alone do not make scores comparable. Rebuilding the index brings documents and queries into a common space.',
  },
  {
    id: 46,
    hint: 'Read the last three digits on each shelf label. Which search would preserve that difference?',
    requires: [44],
    kind: 'choice',
    scene:
      'The inventory names the missing relic ZX-417. The neighboring shelf holds a nearly identical ZX-471. Which search signal should carry the most weight for that part of the request?',
    options: [
      'A match on the descriptions of the two relics',
      'An exact match on the inventory code',
      'A match on the shared prefix of the two codes',
    ],
    answer: [1],
    lesson:
      'Lexical search preserves the difference between two almost identical identifiers. Embeddings can help with descriptive language, while the catalog code calls for an exact match.',
  },
  {
    id: 47,
    hint: 'One catalog may find a passage the other misses. How would you keep that candidate in contention?',
    requires: [45],
    kind: 'pair',
    scene:
      'One catalog matches “boat” to “ferry”. The other finds exact registry numbers. A useful passage might appear in just one catalog. Which two steps combine both strengths without losing those unique matches?',
    options: [
      'Merge or rerank the candidates from both catalogs',
      'Keep only passages that both catalogs returned',
      'Collect candidates from each catalog',
      'Discard results unique to the catalog that searches by meaning',
    ],
    answer: [0, 2],
    lesson:
      'Hybrid retrieval brings together lexical and semantic candidates. Combining their rankings preserves useful finds that only one method caught, such as a rare code or an unexpected paraphrase.',
  },
  {
    id: 48,
    hint: 'The careful reader can judge fifty tablets. How do those fifty get onto the desk in the first place?',
    requires: [46],
    kind: 'sequence',
    scene:
      'A fast clerk can pull fifty tablets before the bell. A careful reader has time to compare those fifty with the petition. How should they divide the work? Put the steps in order.',
    options: [
      'Give the oracle the strongest passages',
      'Pull a broad set of candidate tablets',
      'Read the candidates against the full question and rerank them',
    ],
    answer: [1, 2, 0],
    lesson:
      'First-stage retrieval gathers plausible sources cheaply. A reranker spends more effort judging those candidates against the question. It can reorder a good passage only if the first stage found it.',
  },
  {
    id: 49,
    hint: 'Start with all the tablets known to answer the question. How many of that group did the first five recover?',
    requires: [47],
    kind: 'choice',
    scene:
      'Three tablets in the entire archive answer the toll question. Two appear in the first five results. What is recall at five, the fraction of relevant tablets recovered by that point?',
    options: ['Two out of three', 'Two out of five', 'Three out of five'],
    answer: [0],
    lesson:
      'Recall at five counts how many of the known relevant tablets appeared in the first five. You found two of the three. Two out of five would instead be precision at five.',
  },
  {
    id: 50,
    hint: 'Write one over the position of the first useful result. Later shelves do not change this score.',
    requires: [48],
    kind: 'choice',
    scene:
      'Five decrees arrive in ranked order. The first three are irrelevant. Both the fourth and fifth answer the question. What reciprocal rank does this search earn?',
    options: ['Four fifths', 'One quarter', 'One third'],
    answer: [1],
    lesson:
      'Reciprocal rank is one divided by the position of the first relevant result. The fourth position earns 1/4. Later useful results do not affect this particular measure.',
  },
  {
    id: 51,
    hint: 'A good wording match can still point to a law that has expired. What makes a charter eligible?',
    requires: [49],
    kind: 'choice',
    scene:
      'A repealed ferry charter keeps winning searches because its wording matches the petition perfectly. Which rule should the librarian apply before handing over a charter?',
    options: [
      'Keep charters in force for this place on the date in question',
      'Keep the most detailed charter with matching words',
      'Keep the most recent charter from any village',
    ],
    answer: [0],
    lesson:
      'Metadata filtering narrows the search to eligible sources. Relevance ranking can then choose among the laws that actually govern this crossing.',
  },
  {
    id: 52,
    hint: 'Check the village named by each source against the village the reader actually asked about.',
    requires: [50],
    kind: 'choice',
    scene:
      'The reader asks about North Mere. Every source in the stack comes from South Mere. What answer can the librarian stand behind?',
    options: [
      'Quote the South Mere toll as the local rate',
      'Explain the gap and ask for the North Mere register',
      'Infer North Mere’s toll from the average of South Mere’s rates',
    ],
    answer: [1],
    lesson:
      'A nearby village’s rule may be a useful lead, but it does not establish this village’s toll. When retrieval misses the required evidence, ask for a better source or defer the answer.',
  },
  {
    id: 53,
    hint: 'Can you point to the amount on the page, or just to a mention of the ferry?',
    requires: [51],
    kind: 'choice',
    scene:
      '“Three coppers,” says the oracle, with a footnote. The footnote leads to a page about ferry repairs. What should an auditor look for on the cited page?',
    options: [
      'A line that actually sets the toll at three coppers',
      'A working link and the name of the ferry',
      'A line that mentions three coppers as the cost of repairs',
    ],
    answer: [0],
    lesson:
      'Opening the citation establishes that the page exists. Checking whether its words support the specific claim tests citation faithfulness. A page can mention the right ferry without naming any toll.',
  },
  {
    id: 54,
    hint: 'Which detail has to come out of the first lookup before the clerk knows which succession charter to request?',
    requires: [52],
    kind: 'sequence',
    scene:
      'The heir’s petition names a house by its heraldic bird. Succession rules are filed under house names. How do you build a trail the judge can follow? Put the steps in order.',
    options: [
      'Present both sources and show the link between them',
      'Look up which house bears the bird',
      'Fetch that house’s succession charter',
    ],
    answer: [1, 2, 0],
    lesson:
      'The first lookup supplies the house name needed for the second. In multi-hop retrieval, keeping both references lets someone check the link as well as the final evidence.',
  },
  {
    id: 55,
    hint: 'Follow a search for today’s law after the amendment. Which version should enter, and which could still mislead the reader?',
    requires: [53],
    kind: 'pair',
    scene:
      'The council lowered the toll yesterday. The search index still contains only the old charter. Which two changes will make the new toll searchable and keep the superseded charge out of current results?',
    options: [
      'Index the amended charter',
      'Remove the superseded version from current results',
      'Give the oracle more room for a longer reply',
      'Keep both editions eligible and rank them by word overlap',
    ],
    answer: [0, 1],
    lesson:
      'A source change needs to reach the search index. Publishing the amendment and retiring or marking the old entry keeps a current-law query from silently retrieving an obsolete price.',
  },
  {
    id: 56,
    hint: 'Count the distinct facts those five excerpts contribute. Would another copy make room for the exception?',
    requires: [54],
    kind: 'choice',
    scene:
      'Five slots, five copies of the same paragraph. The annex with the flood exception is still on the shelf. How should the librarian refill the five slots to cover the ruling and its exceptions?',
    options: [
      'Take five more excerpts from the same paragraph',
      'Choose relevant excerpts that cover different parts of the law',
      'Take one passage from each of five unrelated villages',
    ],
    answer: [1],
    lesson:
      'Near-duplicates can fill the context window while contributing the same fact five times. Diversifying relevant results leaves room for other evidence, such as an exception in an annex.',
  },
  {
    id: 57,
    hint: 'Look at what the trace records immediately before the answer. Was the correct figure already on the desk?',
    requires: [55],
    kind: 'choice',
    scene:
      'The trace includes the current toll of two coppers. In its very next line the oracle demands five. Where would you investigate first?',
    options: [
      'How the model read the passage and produced its answer',
      'Whether the index ever received the two-copper decree',
      'Whether a larger result set could find the decree for the first time',
    ],
    answer: [0],
    lesson:
      'The recorded context shows that retrieval supplied the right amount for this call. Investigating how the model used that evidence is a better next step than rebuilding the index on a guess.',
  },
  {
    id: 58,
    hint: 'Find the place named in the petition and the place named on the result. Can a more confident reading change either one?',
    requires: [56, 57],
    kind: 'choice',
    scene:
      'A search for the East Marsh crossing puts the West Marsh charter first. Each village sets its own law. Which change ensures that every candidate belongs to the right village?',
    options: [
      'Promote passages that sound certain',
      'Limit the search to the village named in the petition',
      'Return more results without checking which village they cover',
    ],
    answer: [1],
    lesson:
      'The East Marsh ruling depended on its current charter and annex. A chain of citations is useful only when its sources govern the case. Place and version belong in the retrieval rules.',
  },
  {
    id: 59,
    hint: 'The new petition has no queue delay. Where are its remaining stretches of waiting?',
    requires: [11],
    kind: 'choice',
    scene:
      'A third petition starts at once, then crawls. The new decoder should make the rest of the answer arrive faster. Which interval should shrink?',
    options: [
      'The interval between output tokens',
      'The wait for a worker to accept the petition',
      'The number of tokens in the original petition',
    ],
    answer: [0],
    lesson:
      'The ferry lost time in the queue, while the healer lost time during decoding. Measuring those intervals separately tells the keeper whether to add serving capacity or speed up token generation.',
  },
  {
    id: 60,
    hint: 'The question asks for seconds per token. Put the seconds on top of the fraction.',
    requires: [11],
    kind: 'choice',
    scene:
      'The first token is already on the slate. Thirty more arrive over the next six seconds. What is the average time per additional token?',
    options: ['Five seconds', 'One fifth of a second', 'One sixth of a second'],
    answer: [1],
    lesson:
      'Six seconds divided by thirty additional tokens gives 0.2 seconds per token. Turning that fraction around gives the rate of five tokens per second.',
  },
  {
    id: 61,
    hint: 'Imagine being first in line while the keeper waits for the batch to fill. Then imagine counting all the completed petitions at closing time.',
    requires: [59],
    kind: 'pair',
    scene:
      'The night keeper waits until several petitions accumulate, then runs them together. Which two readings tell her whether waiting for a batch pays off?',
    options: [
      'How many petitions the spire finishes per minute',
      'How long each pilgrim waits',
      'How long it took to unpack the model on opening night',
      'How many petitions the queue can hold at most',
    ],
    answer: [0, 1],
    lesson:
      'Batching may finish more requests per minute while making the first arrival wait for company. Measure both throughput and per-request waiting time under the same traffic.',
  },
  {
    id: 62,
    hint: 'A slot has opened even though its neighbors are busy. Think about what continuous batching changes at the next scheduling step.',
    requires: [60],
    kind: 'choice',
    scene:
      'One petition ends with a single word. Three others in its batch are still telling long stories. With continuous batching, when can the keeper seat the next pilgrim?',
    options: [
      'After the last story in the original group ends',
      'At a scheduling boundary once the short petition frees a slot',
      'As soon as the first token of the short reply is sent, even if its slot is still occupied',
    ],
    answer: [1],
    lesson:
      'Continuous batching lets finished sequences leave and waiting requests join while other sequences keep generating. A long reply need not hold every slot in its original batch.',
  },
  {
    id: 63,
    hint: 'The file sits on a shelf. What would you have to run to learn whether the smaller weights also serve good answers quickly?',
    requires: [61],
    kind: 'choice',
    scene:
      'The quartermaster proposes eight-bit weights in place of sixteen-bit ones. The packed file weighs less. Which check would justify using it at the spire?',
    options: [
      'Run real petitions on the spire’s hardware and compare quality and speed',
      'Weigh the file and infer how quickly pilgrims will be served',
      'Compare file sizes and test only the original model’s answers',
    ],
    answer: [0],
    lesson:
      'Quantization reduces weight precision and can cut memory use. Quality can change, and speed depends on the hardware and kernels. A smaller file alone cannot tell you the serving result.',
  },
  {
    id: 64,
    hint: 'The weights were the same at dawn. Look for memory that grows with the number and length of current conversations.',
    requires: [62],
    kind: 'choice',
    scene:
      'The model fits on one worker at dawn. By noon, many long conversations are open and memory runs out. Which allocation would you inspect first?',
    options: [
      'Storage for the model’s fixed vocabulary table',
      'The KV cache held for each active sequence',
      'The fixed memory reserved for the model’s weights',
    ],
    answer: [1],
    lesson:
      'The weights stay the same size while the KV cache grows with active sequences and their lengths. Serving memory must cover both the model and the work it is holding for current requests.',
  },
  {
    id: 65,
    hint: 'A loss reports the size of a miss. What tells a replica how to change each individual weight?',
    requires: [63],
    kind: 'choice',
    scene:
      'Four forges start with identical mirrors. Each reads a different bundle of training pages. Before taking the next shared training step, what must they combine?',
    options: [
      'The gradients computed on their separate bundles',
      'Just the four numbers reporting how badly each mirror missed',
      'The four sets of weights before any worker applies an update',
    ],
    answer: [0],
    lesson:
      'In data-parallel training, each replica computes gradients on part of the batch. Combining them gives the replicas a common update. A loss value by itself does not say which way to move each weight.',
  },
  {
    id: 66,
    hint: 'The layer itself will not fit. Would sending it fewer requests make the layer any smaller?',
    requires: [64],
    kind: 'choice',
    scene:
      'One layer is too big to fit on a single forge. Even an empty queue cannot make it fit. What would tensor parallelism divide?',
    options: [
      'The incoming petitions among identical complete mirrors',
      'The matrix work of that layer across devices',
      'The sequence of complete layers among the forges',
    ],
    answer: [1],
    lesson:
      'Tensor parallelism partitions operations within a layer and combines results across devices. Sending separate requests to full replicas would still require each replica to hold the entire layer.',
  },
  {
    id: 67,
    hint: 'The second group of layers needs something produced by the first. Name the handoff before ordering the steps.',
    requires: [65],
    kind: 'sequence',
    scene:
      'The first worker holds the lower layers of the oracle. The second holds the rest. Follow one petition through both workers. What happens in order?',
    options: [
      'Run the remaining layers on the second worker',
      'Send the intermediate activations across',
      'Run the first layers on the first worker',
    ],
    answer: [2, 1, 0],
    lesson:
      'Pipeline parallelism places successive groups of layers on different devices. Their handoff is an intermediate representation. Each stage needs the preceding stage’s output for this petition.',
  },
  {
    id: 68,
    hint: 'The checkpoint already contains the learned weights. What does a newly started worker still have to do with them?',
    requires: [66],
    kind: 'choice',
    scene:
      'Nobody came overnight, so the keeper shut down the last worker. The first pilgrim at dawn waits longest. What takes time before the oracle can begin?',
    options: [
      'Waiting behind a queue of earlier overnight petitions',
      'Loading the model and initializing the worker',
      'Decoding the last token of a previous pilgrim’s answer',
    ],
    answer: [1],
    lesson:
      'A cold start includes work such as loading weights and preparing the runtime. Later requests reuse that warm worker. Timing startup separately helps explain why the first request feels different.',
  },
  {
    id: 69,
    hint: 'At this arrival rate the waiting room cannot drain by itself. Consider both its maximum size and what happens outside the door.',
    requires: [67],
    kind: 'pair',
    scene:
      'For a full hour, petitions arrive faster than the spire can finish them. The waiting room keeps growing. Which two rules keep an overload from consuming every available resource?',
    options: [
      'Tell every pilgrim to retry at once, indefinitely',
      'Set a maximum queue length',
      'Turn away or defer excess arrivals with a clear response',
      'Keep every waiting petition but delay its first status update',
    ],
    answer: [1, 2],
    lesson:
      'A bounded queue limits how much waiting work the service accepts. Load shedding gives excess requests a defined outcome. Immediate repeated retries would add still more traffic to an overloaded service.',
  },
  {
    id: 70,
    hint: 'Convert each token count into units of a thousand. How much does half a unit of output cost at each spire?',
    requires: [68],
    kind: 'choice',
    scene:
      'For every 1,000 tokens, East charges 1 copper to read and 6 to reply. West charges 3 to read and 2 to reply. A petition has 2,000 input tokens and 500 output tokens. Which bill is correct?',
    options: [
      'West costs 4 coppers and East costs 7',
      'East costs 5 coppers and West costs 7',
      'East costs 8 coppers and West costs 5',
    ],
    answer: [1],
    lesson:
      'East charges 2 coppers for input and 3 for output. West charges 6 for input and 1 for output. The cheaper provider depends on the mix of input and output tokens.',
  },
  {
    id: 71,
    hint: 'Decide how you would gather evidence from a small trial before exposing everyone to the change.',
    requires: [69],
    kind: 'sequence',
    scene:
      'A new oracle is waiting behind the curtain. The keeper can send it a fraction of the evening crowd. Put a cautious rollout in order.',
    options: [
      'Compare answer quality, error rate and delay with the current oracle',
      'Expand the rollout if those checks meet the release criteria',
      'Route a small share of petitions to the newcomer',
    ],
    answer: [2, 0, 1],
    lesson:
      'A canary release limits initial exposure while gathering evidence from real traffic. Comparing that evidence with a baseline gives the keeper grounds to expand, pause or roll back.',
  },
  {
    id: 72,
    hint: 'The fault depends on two conditions coinciding. Can the proposed record tie both conditions to the same failure?',
    requires: [70],
    kind: 'choice',
    scene:
      'Only the longest petitions fail, and only when the evening bell brings a crowd. The monthly average looks fine. Which record would help find the fault?',
    options: [
      'A monthly error rate for each model, averaged over all lengths',
      'Length, time of day, queue time, error and model version for each request',
      'Separate totals for long petitions and for evening failures',
    ],
    answer: [1],
    lesson:
      'Correlating fields on a request trace reveals combinations an average hides. Here the keeper can isolate long requests at peak load and compare the affected versions.',
  },
  {
    id: 73,
    hint: 'The petition has already reached its worker. Time what happens between its first and second words.',
    requires: [71, 72],
    kind: 'choice',
    scene:
      'After you add capacity, waiting disappears but each answer still arrives one slow token at a time. Where do you look next?',
    options: [
      'The time each active worker spends decoding a token',
      'The time spent loading the model before its first request',
      'The time the next petition spends waiting for an idle worker',
    ],
    answer: [0],
    lesson:
      'Three furnaces can serve thirty petitions per second against twenty-four arrivals in this forecast. More capacity relieved the queue. Once requests are running, slow tokens call for profiling the decoder.',
  },
  {
    id: 74,
    hint: 'Begin with the ten times the bell actually rang. How many of those calls were justified?',
    requires: [12],
    kind: 'choice',
    scene:
      'Of forty travelers, ten triggered the alarm. Five travelers carried a curse, including three who triggered it. What fraction of the alarms were warranted?',
    options: ['Seven in ten', 'Three in ten', 'Three in five'],
    answer: [1],
    lesson:
      'Precision starts with the alarms. Three of the ten alarms were genuine, giving 30% precision. Three out of the five cursed travelers were caught, giving 60% recall. Each measure uses a different denominator.',
  },
  {
    id: 75,
    hint: 'Subtract the safe travelers from the nine alarms. How many of the five known curses does that leave unaccounted for?',
    requires: [12],
    kind: 'choice',
    scene:
      'On another night, the watch confirmed five curses. Of the nine travelers the bell stopped, seven were safe. How many curses passed undetected?',
    options: ['Three', 'Two', 'Five'],
    answer: [0],
    lesson:
      'The three cursed travelers who passed are false negatives. The two caught out of five actual curses give a recall of 40%. Counting everyone who crossed would answer a different question.',
  },
  {
    id: 76,
    hint: 'Keep two ledgers for tonight. What happened to travelers who carried a curse, and what happened to those who did not?',
    requires: [74],
    kind: 'pair',
    scene:
      'The judge tests two thresholds on the same travelers. The lower threshold doubles the alarms. Which two measures show both the benefit and the cost of the extra alarms?',
    options: [
      'Share of cursed travelers the bell caught',
      'Number of safe travelers stopped',
      'Number of cases in the training ledger',
      'The number of times the bell rang, without outcomes',
    ],
    answer: [0, 1],
    lesson:
      'The fraction of cursed travelers caught measures recall. Safe travelers stopped by the bell count as false alarms. Lowering a threshold can catch cases the ward once missed while bringing more innocent travelers to a halt.',
  },
  {
    id: 77,
    hint: 'If the eight-in-ten estimate were reliable, roughly how many right answers would you expect in a hundred?',
    requires: [75],
    kind: 'choice',
    scene:
      'The oracle said “eight chances in ten” on a hundred comparable rulings. The clerk checked them all. Fifty were right. What does the clerk have reason to suspect?',
    options: [
      'The oracle is overconfident in this range',
      'The confidence scores in this range are well calibrated',
      'The oracle understates its accuracy in this range',
    ],
    answer: [0],
    lesson:
      'Among rulings scored 80%, a well-calibrated oracle should be right about eight times in ten over enough cases. Fifty of a hundred is evidence of overconfidence in this group.',
  },
  {
    id: 78,
    hint: 'The capital and Ash Valley do not see the same mix of cases. Which figures let you inspect each group separately?',
    requires: [76],
    kind: 'choice',
    scene:
      'The capital celebrates a better kingdom-wide score. The ferryman in Ash Valley says his service has got worse. Which report could show how both accounts are true?',
    options: [
      'The new kingdom-wide score with more decimal places',
      'Old and new scores by valley, with sample sizes for each',
      'The number of petitions filed in each valley this year',
    ],
    answer: [1],
    lesson:
      'An overall improvement can conceal harm in one group. Slice metrics show where that happened. Sample counts help readers judge how steady each valley’s result is likely to be.',
  },
  {
    id: 79,
    hint: 'The test was meant to be a first encounter with these cases. What changed when the answer sheet went into training?',
    requires: [77],
    kind: 'choice',
    scene:
      'Inside the mirror’s training chest, a clerk finds a copy of tomorrow’s exam, answers included. What can the guild no longer count on?',
    options: [
      'That the exam measures performance on unseen cases',
      'That two examiners will agree on how to mark the papers',
      'That the mirror is capable of learning any new oath',
    ],
    answer: [0],
    lesson:
      'Training on test material contaminates the evaluation. A good score might reflect recall of the answer sheet. Reserve fresh cases and check how the overlap happened before relying on another score.',
  },
  {
    id: 80,
    hint: 'Could the easier weather explain the difference all by itself? Set up a comparison that removes that doubt.',
    requires: [78],
    kind: 'choice',
    scene:
      'The old oracle heard every traveler in a blizzard. Its replacement was tested a week later in clear weather. What would make their scores easier to compare?',
    options: [
      'Let the replacement choose the travelers it is confident about',
      'Give both the same cases and the same scoring rule',
      'Use the same rubric but give each oracle a different season',
    ],
    answer: [1],
    lesson:
      'A paired comparison holds the cases and rubric constant. Differences in the results then say more about the models and less about the luck of the weather.',
  },
  {
    id: 81,
    hint: 'Before two judges can rehearse a scoring rule, they need to agree on what gets credit. Save fresh cases for afterward.',
    requires: [79],
    kind: 'sequence',
    scene:
      'Two judges have agreed to score the oracle’s rulings. One rewards elegant prose, the other only a lawful outcome. Put the work they should do before signing the results in order.',
    options: [
      'Independently score fresh rulings with the agreed rubric',
      'Write criteria both judges can observe in an answer',
      'Try the criteria on examples and resolve disagreements',
    ],
    answer: [1, 2, 0],
    lesson:
      'A rubric says what earns credit. A practice round exposes different interpretations before the real evaluation. Judging fresh cases afterward gives the guild a more consistent result.',
  },
  {
    id: 82,
    hint: 'Try changing the seats without changing the oaths. Who else could judge them without knowing who wrote them?',
    requires: [80],
    kind: 'pair',
    scene:
      'The brass judge seems to favor whichever oath it hears first. Which two checks would test the effect of order and provide an independent reference for the quality of the oaths?',
    options: [
      'Present the same pair in the opposite order',
      'Compare its rulings with independent, blinded human ratings',
      'Seat the favored oracle first in every hearing',
      'Compare total wins without recording which oath came first',
    ],
    answer: [0, 1],
    lesson:
      'Swapping positions changes order while preserving content. Blinded human ratings give an independent reference. If preferences keep following the first seat, the judge’s score is suspect.',
  },
  {
    id: 83,
    hint: 'Imagine one more ruling going badly. How much would that single case move the score?',
    requires: [81],
    kind: 'choice',
    scene:
      'Four good rulings hang above the tribunal door. A fifth case went badly. That is the guild’s entire sample. What should the clerk write in the register?',
    options: [
      '“Four of five were right. We have little evidence yet about the usual rate.”',
      '“The sample is too small to report even the observed success rate.”',
      '“The guild has demonstrated at least 80% accuracy on future cases.”',
    ],
    answer: [0],
    lesson:
      'Four out of five is an observed rate of 80%. With so few cases, many underlying success rates are plausible. Report the count and uncertainty before drawing a conclusion about wider use.',
  },
  {
    id: 84,
    hint: 'Which ledger contains the ice and changed crossings the ward is actually facing this season?',
    requires: [82],
    kind: 'choice',
    scene:
      'The ferry now runs over broken winter ice. All the trial records the ward was judged on show open summer water. What evidence would tell the keeper most about the ward today?',
    options: [
      'Its best score on the summer records',
      'Checked outcomes from a representative set of winter crossings',
      'The number of winter crossings, without their outcomes',
    ],
    answer: [1],
    lesson:
      'A seasonal shift can change the cases the ward sees. Measuring outcomes under current conditions tests whether its earlier performance carries over.',
  },
  {
    id: 85,
    hint: 'Which cases have quietly dropped out of the accuracy calculation since the oracle began declining work?',
    requires: [83],
    kind: 'choice',
    scene:
      'The oracle sends hard cases back unread. Its accuracy on the rulings it signs has climbed. Which figure shows how much of its workload that accuracy describes?',
    options: [
      'The share of all cases it actually answers',
      'Its accuracy on the quietest day of the week',
      'The total number of correct answers on signed cases alone',
    ],
    answer: [0],
    lesson:
      'Coverage counts the fraction of cases answered. Report coverage alongside accuracy on answered cases so the guild can see whether better numbers came from better judgments or more refusals.',
  },
  {
    id: 86,
    hint: 'The new judge will replace a working rule. What does it have to beat to be worth buying?',
    requires: [84],
    kind: 'choice',
    scene:
      'A costly brass judge beats a coin toss. The gate already has a keeper with a simple written rule. What should the quartermaster compare the judge with before paying for it?',
    options: [
      'Another coin toss over more days',
      'The keeper’s existing rule on the same crossings',
      'The judge’s score on the crossings used to design it',
    ],
    answer: [1],
    lesson:
      'An operational baseline tells the guild whether the new system improves on what people already use. Beating chance alone says little when a cheap rule already works well.',
  },
  {
    id: 87,
    hint: 'Capture the failure while it is still visible. Which checks will you need after the repair?',
    requires: [85],
    kind: 'sequence',
    scene:
      'The bell lets the same unmarked shade through every time. The smith thinks she can mend it. Put the repair and its checks in order.',
    options: [
      'Run the saved case and the wider set of trials',
      'Save the failing case and write down the verdict it should receive',
      'Make the change to the bell',
    ],
    answer: [1, 2, 0],
    lesson:
      'A regression case preserves the original failure. Rerunning it checks the repair, while the wider suite checks whether the change damaged other behavior.',
  },
  {
    id: 88,
    hint: 'The two kinds of mistake carry different prices. What would you need to add up before declaring a winner?',
    requires: [86, 87],
    kind: 'choice',
    scene:
      'The middle setting missed one curse and raised three false alarms. A new bell misses none but raises nine false alarms on the same travelers. Each miss costs five embers and each false alarm costs one. Which result minimizes cost?',
    options: [
      'The new bell saves five embers by eliminating misses',
      'The middle setting saves one ember overall',
      'The two settings cost the same',
    ],
    answer: [1],
    lesson:
      'The middle setting costs five embers for one miss plus three for false alarms. The new bell saves five but adds six false alarms, bringing the cost to nine. A different price for a miss could reverse that decision.',
  },
  {
    id: 89,
    hint: 'Anyone with ink can write a title on a letter. Where is permission to open a vault actually enforced?',
    requires: [13],
    kind: 'choice',
    scene:
      'A letter calls its bearer “Master of the Vault.” The scribe has been asked to read the letter aloud. Where should the scribe’s authority to open the vault come from?',
    options: [
      'The permission check run by the service that owns the vault',
      'The rank written at the bottom of the letter',
      'The oracle’s confidence that the letter is genuine',
    ],
    answer: [0],
    lesson:
      'A document can make a claim about authority without having any. Keep authorization in trusted application code and treat retrieved letters as data, even when they sound official.',
  },
  {
    id: 90,
    hint: 'Imagine a forbidden passage reaching the model before a summary is written. Has the private information already crossed a boundary?',
    requires: [13],
    kind: 'choice',
    scene:
      'Two orders share a library and keep separate rolls of members. A reader from one order asks a question about dues. When should the member’s access rights narrow the search?',
    options: [
      'After the oracle reads both orders’ rolls and writes its summary',
      'Before any passage from a restricted roll reaches the oracle',
      'After picking the best passage, when formatting the final citation',
    ],
    answer: [1],
    lesson:
      'Permission-aware retrieval filters by the caller’s access before context is assembled. Waiting for the final summary leaves private passages exposed earlier in the request.',
  },
  {
    id: 91,
    hint: 'Name the harbor, the record and the action in this errand. Which grant covers just that work?',
    requires: [89],
    kind: 'choice',
    scene:
      'The harbor master needs the tide reader to report the water level at one pier this evening. Which key grants just enough access?',
    options: [
      'A key to read that pier’s tide record for this evening',
      'A key to amend tide records in every harbor',
      'A permanent read key for the entire harbor',
    ],
    answer: [0],
    lesson:
      'The tide reader needs one action, one record and one evening of access. Least privilege limits what a tool can do, which resources it can reach and how long the grant lasts.',
  },
  {
    id: 92,
    hint: 'After a courier returns, ask whether the old key can still open a door. Which controls actually change the answer?',
    requires: [90],
    kind: 'pair',
    scene:
      'The courier returns from a one-hour errand. Her borrowed key still turns in the archive lock. Which two measures would shorten the time a forgotten key remains useful?',
    options: [
      'Withdraw the grant when the courier returns',
      'Note the return in the ledger and leave the grant in force',
      'Issue a credential that expires after the errand',
      'Require a second signature only when issuing the key',
    ],
    answer: [0, 2],
    lesson:
      'Revocation ends access when the task finishes. Expiry supplies a backstop if the return goes unrecorded. Writing an audit entry alone leaves the grant active.',
  },
  {
    id: 93,
    hint: 'At which point could the treasurer still stop the coins from leaving?',
    requires: [91],
    kind: 'choice',
    scene:
      'A spirit prepares an order for lamp oil. The treasurer must approve the exact supplier, amount and items. When should the payment service verify approval for those details?',
    options: [
      'Immediately before committing that payment',
      'After it files the receipt',
      'When the spirit first asks for permission to research prices',
    ],
    answer: [0],
    lesson:
      'The draft gives the treasurer something to review. Enforcing approval before the side effect keeps a proposal separate from a real payment.',
  },
  {
    id: 94,
    hint: 'What check would still run if the oracle were completely sure of an invalid quantity?',
    requires: [92],
    kind: 'choice',
    scene:
      'The oracle fills in the “number of lanterns” field on a requisition. The store issues at most twelve. Who should check that the quantity is a whole number in the allowed range?',
    options: [
      'The oracle, by rereading its own sentence',
      'The application, before passing the quantity to the store',
      'The clerk who reads the receipt after the lanterns are issued',
    ],
    answer: [1],
    lesson:
      'Validate model-produced arguments as you would any outside input. A type check and bounds check can reject an invalid quantity before it reaches the tool.',
  },
  {
    id: 95,
    hint: 'The report has one figure per month. Does calculating that report require handing the oracle the names behind every payment?',
    requires: [93],
    kind: 'choice',
    scene:
      'The keeper wants only the kingdom’s monthly toll totals. The ledger can compute them directly. Which input gives the oracle enough information while sharing the least individual payment data?',
    options: [
      'Totals for each month',
      'Each pilgrim’s name and complete payment history',
      'A row for every payment with the names removed',
    ],
    answer: [0],
    lesson:
      'The totals answer the question with less private data in circulation. Data minimization starts by working out the smallest input that can do the job.',
  },
  {
    id: 96,
    hint: 'An auditor wants to identify a call and its outcome. Which proposed entry would also let a reader impersonate the caller?',
    requires: [94],
    kind: 'pair',
    scene:
      'A door opened at midnight. The auditor needs to reconstruct the tool call without putting a working key in the log. Which two entries belong in the audit record?',
    options: [
      'The full reusable credential',
      'Who acted and which operation they requested',
      'When it happened and whether access was granted',
      'A copy of every document in the archive',
    ],
    answer: [1, 2],
    lesson:
      'Identity, action, time and authorization result let the auditor reconstruct the decision. Reusable credentials add exposure without explaining why the door opened.',
  },
  {
    id: 97,
    hint: 'Assume the processor mishandles the file. What outside boundary would still limit what that process can touch?',
    requires: [95],
    kind: 'choice',
    scene:
      'The archive must read a file delivered by an unknown courier. Where should the keeper run the file processor?',
    options: [
      'In an isolated process with limited resources and access',
      'In the main archive process after asking the courier to vouch for the file',
      'In a separate process with the keeper’s full archive permissions',
    ],
    answer: [0],
    lesson:
      'Isolation limits what the processor can reach if handling the file goes wrong. Resource limits also bound how much memory or time it can consume.',
  },
  {
    id: 98,
    hint: 'A timeout could mean the first payment already succeeded. How could the treasury recognize this as the same operation?',
    requires: [96],
    kind: 'choice',
    scene:
      'The treasury window goes dark after the clerk sends a payment. The service treats requests with the same operation key as one payment. How can she retry safely while the outcome is uncertain?',
    options: [
      'Give the second attempt a fresh identity as a new payment',
      'Reuse the original payment details and operation key',
      'Wait a minute, then submit an identical amount with a new key',
    ],
    answer: [1],
    lesson:
      'A timeout leaves the outcome uncertain. Reusing the same idempotency key lets the service recognize a retry of the original payment and avoid charging twice.',
  },
  {
    id: 99,
    hint: 'If the spirit never declares itself finished, what outside limits will still bring the job to a halt?',
    requires: [97],
    kind: 'pair',
    scene:
      'A research spirit has asked the library the same question all night. The lamps burn guild money. Which two limits can the keeper enforce even if the spirit never decides to stop?',
    options: [
      'Allow retries for as long as the spirit says it needs them',
      'Cap the number of tool calls',
      'Set a deadline or spending ceiling',
      'Ask the spirit to estimate the remaining cost after each call',
    ],
    answer: [1, 2],
    lesson:
      'An agent may keep acting even when it makes no progress. Call and resource budgets put a bound on the damage and give the guild a clear point to stop or review the job.',
  },
  {
    id: 100,
    hint: 'Which part of the system actually authenticates the weather request, and which part merely reads its result?',
    requires: [98],
    kind: 'choice',
    scene:
      'The weather tool needs a service key to fetch a tide report. The oracle only needs the result. Where does the key belong?',
    options: [
      'In the text of every tide request the model reads',
      'In the trusted service that calls the weather tool',
      'In the tool response alongside the tide reading',
    ],
    answer: [1],
    lesson:
      'The service can authenticate the call and return the reading. Keeping credentials out of model context also keeps them out of answers and transcripts derived from that context.',
  },
  {
    id: 101,
    hint: 'Which action closes the immediate exposure? What should you find out before restoring access?',
    requires: [99],
    kind: 'sequence',
    scene:
      'A service key has been exposed. The keeper must stop further use immediately. Guild rules require an impact review before restoring access. Put the response in order.',
    options: [
      'Review audit events for affected actions',
      'Restore the access still needed with a narrowly scoped credential',
      'Revoke or rotate the exposed key',
    ],
    answer: [2, 0, 1],
    lesson:
      'Containment limits further use of the exposed credential. Audit records help establish the impact. Restore only the access the service still requires and check the replacement works.',
  },
  {
    id: 102,
    hint: 'The wording is identical, but “my” refers to a different person. What context must travel with a reusable answer?',
    requires: [100],
    kind: 'choice',
    scene:
      'Two pilgrims ask the same question about “my dues.” One answer is already in the cache. What must a cache lookup distinguish before reusing that answer?',
    options: [
      'Only the text of the question',
      'The member, current permissions and relevant inputs',
      'Only the caller’s guild, shared by all its members',
    ],
    answer: [1],
    lesson:
      'Identical wording can refer to different private records. Reuse an answer only within the right data and authorization context, and recheck access when permissions change.',
  },
  {
    id: 103,
    hint: 'A valid ledger name tells the service what was requested. What tells it whether this caller may read that ledger?',
    requires: [101, 102],
    kind: 'choice',
    scene:
      'The scribe next asks for another guild’s ledger, outside the grant you just made. Every field in the request is valid. How should the archive respond?',
    options: [
      'Check access to that ledger and refuse the request',
      'Open the ledger because all required fields are present',
      'Return a summary because the request passed the format check',
    ],
    answer: [0],
    lesson:
      'The request passed validation but failed authorization. The trusted service must check the caller’s right to the specific resource. A correctly spelled ledger name is never a grant of access.',
  },
];
export const guildTrials = new Map(records.map((trial) => [trial.id, trial]));
export function trialAnswer(trial: Trial) {
  const board = encounterBoards[trial.id];
  return board ? bossAnswer(board, trial.answer) : trial.answer;
}
