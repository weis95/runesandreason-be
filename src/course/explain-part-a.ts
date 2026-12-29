import type { Explain } from './explain-free.js';

export const partA: Record<number, Explain> = {
  8: {
    question:
      'Why did you keep some speakers’ recordings out of every practice run for the mirror?',
    choices: [
      {
        text: 'Only voices the mirror never heard can show whether it recognizes new speakers instead of memorizing familiar ones.',
      },
      {
        text: 'With fewer speakers to study, the mirror could spend more time on each voice and learn its details.',
        contrast:
          'Extra practice on familiar voices would tell you very little about a speaker the mirror has yet to hear.',
      },
      {
        text: 'Those speakers had poor, noisy recordings that would have confused the mirror during practice runs.',
        contrast:
          'Nothing was wrong with their recordings. They were set aside only because the mirror had not heard them.',
      },
    ],
    principle:
      'Generalization means using what you learned on new examples. Keep each test recording and its copies out of training.',
  },
  9: {
    question: 'Why did you count the pieces of the question before leaving room for the answer?',
    choices: [
      {
        text: 'One space separates each pair of words, so counting the words should tell you how many slots the message uses.',
        contrast:
          'Even one word can take several slots. The tokenizer, not the word count, decides the pieces.',
      },
      {
        text: 'The model reads text in tokens, and one word can take several, so only counting tokens shows the space left.',
      },
      {
        text: 'Longer questions make the model read more slowly, so you counted pieces to trim them and save time.',
        contrast:
          'Reading speed was not the issue. The question’s tokens used slots the answer needed.',
      },
    ],
    principle:
      'Models read text as tokens. Count tokens, not words, to know how much room is left.',
  },
  14: {
    question:
      'You hid the next word and let the mirror guess. Why did that teach it without anyone labeling pages?',
    choices: [
      {
        text: 'The mirror only learns from stories that are true, so uncovering the word checked each page’s facts.',
        contrast:
          'A false story can still teach the pattern of a sentence. Truth was not what the guess checked.',
      },
      {
        text: 'A scribe secretly wrote the right answers beside each page beforehand, so the mirror had a hidden key all along.',
        contrast:
          'No scribe labeled anything. Uncovering the hidden word gave the answer for free.',
      },
      {
        text: 'The page supplies its own answer key. Uncovering the hidden word checks the guess, so no one has to label it.',
      },
    ],
    principle:
      'This is self-supervised training. The text itself provides the answer, such as the next word.',
  },
  15: {
    question:
      'Why did you keep both tickets for the same trip in one group before splitting practice and test?',
    choices: [
      {
        text: 'If one ticket is studied and the other tested, the mirror can remember the answer instead of working it out.',
      },
      {
        text: 'Tickets with different names are duplicates, so one of the pair should be thrown away before the split.',
        contrast: 'Neither was discarded. Both stayed, just on the same side of the split.',
      },
      {
        text: 'Grouping the tickets makes the practice set larger and the test easier, so the mirror scores better on the final test.',
        contrast:
          'Size was not the point. Grouping stopped a test case from slipping into practice.',
      },
    ],
    principle: 'This is data leakage. Split by event first, then keep every copy with its group.',
  },
  16: {
    question:
      'The mirror predicts two boats and six return. Why can a small adjustment beat a big one?',
    choices: [
      {
        text: 'Any change at all lowers the error when a guess is low, so the size of the move does not really matter here.',
        contrast: 'A very large move could overshoot six and make the error worse.',
      },
      {
        text: 'The slope showed which way to move, but too big a step jumps past six and grows the error.',
      },
      {
        text: 'Small moves are random, so they sometimes land closer to six by luck alone.',
        contrast:
          'The moves were not random. The slope of the error chose the direction each time.',
      },
    ],
    principle:
      'Gradient descent uses the slope of the error to choose a direction. Step size matters too.',
  },
  17: {
    question: 'Why did smaller steps from the same starting point stop the crucible from swinging?',
    choices: [
      {
        text: 'Large updates carry a model past a good setting, so smaller ones let it settle instead of overshooting.',
      },
      {
        text: 'You moved the starting point closer to the target, so the same push could bring the mirror to rest.',
        contrast: 'You kept the same starting point on purpose, so only the step size changed.',
      },
      {
        text: 'Smaller steps mean the model needs less ore and data to train, so the crucible calmed down.',
        contrast: 'The data stayed the same. Step size changed how far each update moved it.',
      },
    ],
    principle:
      'The learning rate sets the size of each update. Too large and training swings past good settings.',
  },
  18: {
    question: 'You had a thousand summer crossings. Why did you still collect winter trips?',
    choices: [
      {
        text: 'Winter trips are more dangerous, so they should replace the summer ones in the records.',
        contrast:
          'Summer trips stayed. Winter was added because it was missing, not because summer was bad.',
      },
      {
        text: 'Another thousand summer trips would give a better estimate of the usual crossing and help on icy days too.',
        contrast: 'More summer trips would not help. The gap was a missing condition, ice.',
      },
      {
        text: 'The model will face ice, and summer examples say little about it, so results without winter mislead.',
      },
    ],
    principle:
      'This is sampling bias. Include the conditions the model will face, and keep some aside for testing.',
  },
  19: {
    question:
      'The boat reached the pier but a passenger was missing. Why did the clerks need a written rule?',
    choices: [
      {
        text: 'A shared rule tells every clerk what counts, so different people judge the same case the same way.',
      },
      {
        text: 'The clerks were careless with the missing passenger, and a written rule lets you punish their mistakes.',
        contrast:
          'They were not careless. They disagreed because “arrived” meant different things to each.',
      },
      {
        text: 'A written rule removes every uncertain case from the records, so no clerk ever has to judge them at the pier.',
        contrast: 'Uncertain cases were flagged for review, not thrown out.',
      },
    ],
    principle: 'Labels can be ambiguous. Give labelers one written rule and flag unclear cases.',
  },
  20: {
    question: 'Why did you pick the checkpoint on the validation set and save the test for last?',
    choices: [
      {
        text: 'The test set is smaller, so it is less reliable for choosing between checkpoints.',
        contrast: 'Size was not the reason. Using it to choose would stop it from being fresh.',
      },
      {
        text: 'Choosing with practice results keeps the test fresh, so it fairly measures the version you chose.',
      },
      {
        text: 'The last version had the most practice. Validation was a final check that its extra training had paid off.',
        contrast: 'Changing what you valued changed which version won. Later is not always better.',
      },
    ],
    principle:
      'Compare checkpoints on a validation set. Keep the test set for the final, chosen version.',
  },
  21: {
    question:
      'The mirror gets even its practice messages wrong. Why check its size and how long it trained?',
    choices: [
      {
        text: 'The model had memorized the familiar messages too well, so it could not handle anything new or slightly different.',
        contrast:
          'Memorizing would make familiar messages right. They were wrong, so it learned too little.',
      },
      {
        text: 'Harder test cases would have taught the model the pattern faster than more practice.',
        contrast:
          'Tests measure, they do not teach. The model needed more practice or more room first.',
      },
      {
        text: 'Failing on studied examples means it learned too little, so it needs more practice or room to hold the pattern.',
      },
    ],
    principle:
      'This is underfitting. A model that fails on its own practice examples has not learned enough.',
  },
  22: {
    question: 'Why did you test the crown with a fresh request that left out the example?',
    choices: [
      {
        text: 'An example in a request only guides that reply. A fresh request shows whether training changed the model.',
      },
      {
        text: 'Examples in a request permanently retrain the crown, so you had to remove it to undo that lasting change.',
        contrast:
          'A prompt example affects only that request. Only fine-tuning changes the model itself.',
      },
      {
        text: 'The example took up space in the request. Cutting it gave the crown more room to write a better reply.',
        contrast: 'Length was not the point. Removing the example showed whether the habit stuck.',
      },
    ],
    principle: 'Fine-tuning changes the model. An example in a prompt only shapes that one reply.',
  },
  23: {
    question: 'Why could both villages use one mirror by swapping the bellows attachment?',
    choices: [
      {
        text: 'Each village needed its own full copy of the mirror, retrained from scratch for its own speech and words.',
        contrast: 'They shared one mirror. Only the small extra settings changed.',
      },
      {
        text: 'A small adapter trained for each job changes the specialty while the main model stays the same.',
      },
      {
        text: 'Swapping the bellows attachment erases the old village’s speech each time it is changed.',
        contrast: 'The main model was untouched. Switching back restores the other specialty.',
      },
    ],
    principle:
      'An adapter is a small set of extra settings. Switching it changes the job, not the main model.',
  },
  24: {
    question: 'Why did you measure the pupil’s cost as well as its answers on the same questions?',
    choices: [
      {
        text: 'A pupil copies its teacher exactly, so only cost can differ and the answers were just a formality.',
        contrast: 'The pupil can make different mistakes, so its answers needed testing too.',
      },
      {
        text: 'A smaller model would lose accuracy. The point of the trial was to measure how much money it saved.',
        contrast: 'You did not assume it was worse. You tested both on the same questions.',
      },
      {
        text: 'A smaller pupil may be cheaper yet make different mistakes, so judge both quality and real running cost.',
      },
    ],
    principle:
      'In distillation, a smaller model imitates a larger one. Compare quality and cost under real conditions.',
  },
  25: {
    question: 'After teaching the court dialect, why did you test the village dialect again?',
    choices: [
      {
        text: 'Learning something new can weaken an earlier skill, so old tasks must be rechecked after training.',
      },
      {
        text: 'The two dialects used separate parts of the mirror, so you expected the village score to stay the same.',
        contrast:
          'The village dialect did get worse. Skills share the same model and can trade off.',
      },
      {
        text: 'The mirror struggled with the village dialect before the court lessons, and you wanted to measure that weakness.',
        contrast: 'It was fine before training. The drop came from learning the new dialect.',
      },
    ],
    principle: 'This is catastrophic forgetting. Test old and new tasks before and after training.',
  },
  26: {
    question: 'Why did you compare weighting and the alarm threshold on the same calls?',
    choices: [
      {
        text: 'Weighting and the alarm threshold are the same setting with two names, so comparing them on the same calls checks it.',
        contrast: 'Weighting changes how the model learns. The threshold sets when the bell rings.',
      },
      {
        text: 'Both can catch more cries, but each adds false alarms, so counting both on the same calls shows the trade.',
      },
      {
        text: 'Catching every cry is all that matters, so false alarms can be ignored when choosing between them.',
        contrast:
          'You counted false alarms on purpose. Each method traded misses for extra alarms.',
      },
    ],
    principle:
      'Class weighting and the alarm threshold are separate choices. Compare missed cases and false alarms.',
  },
  27: {
    question: 'Why did the bell’s seal need the data version, settings and seed recorded?',
    choices: [
      {
        text: 'The seal proves the run was honest, so another team can trust the bell’s result without ever checking it.',
        contrast: 'The point was to let another team check, by repeating the run and comparing.',
      },
      {
        text: 'Only the final model matters, and the recipe on the seal is just for record keeping.',
        contrast: 'Without the recipe, another team could not repeat the run to check the result.',
      },
      {
        text: 'Another team can only repeat a run if it has the same data, settings, seed and test cases.',
      },
    ],
    principle:
      'Reproducibility means recording data version, settings, seed and test cases so others can repeat a run.',
  },
  28: {
    question: 'The receipts proved boats left. Why did you test with confirmed arrivals instead?',
    choices: [
      {
        text: 'A rescue is measured by who arrived safely, and even a fair test misleads if it counts the wrong event.',
      },
      {
        text: 'Dispatch receipts were forged by the clerks, so they could not be trusted as evidence of any boat leaving.',
        contrast: 'The receipts were genuine. They just measured departures, not safe arrivals.',
      },
      {
        text: 'Arrivals give a larger test set than receipts, and a larger set makes any test fair.',
        contrast: 'Size does not fix it. The test had to count the outcome people cared about.',
      },
    ],
    principle:
      'Choose a model on practice results, test it independently, and measure the outcome that matters.',
  },
  29: {
    question: 'Why did GREYWAKE take two pieces for one reader and more for another?',
    choices: [
      {
        text: 'A long name like GREYWAKE contains two ordinary words. Each reader should need two slots to spell it.',
        contrast: 'The second reader needed more than two. The split depends on the tokenizer.',
      },
      {
        text: 'Each tokenizer has its own list of pieces, so the same word can split differently.',
      },
      {
        text: 'One reader made a mistake while reading GREYWAKE and broke it into extra pieces.',
        contrast: 'Neither was wrong. Each built the name from the pieces in its own list.',
      },
    ],
    principle: 'Words can split into subword tokens. The token count depends on the tokenizer.',
  },
  30: {
    question:
      '“Mara follows Senn” and “Senn follows Mara” use the same runes. Why did order matter?',
    choices: [
      {
        text: 'The model reads only the first word, so “Mara” or “Senn” decides the meaning.',
        contrast: 'Every word was read. The issue was knowing where each one sat.',
      },
      {
        text: 'The two messages have different runes once you look closely.',
        contrast: 'The words were identical. Only their order differed.',
      },
      {
        text: 'Same words, different order, different leader. Position information lets the model tell them apart.',
      },
    ],
    principle: 'Models need position information to know where each word belongs in a sequence.',
  },
  31: {
    question: 'Why did you veil the future words while the reader guessed the next one?',
    choices: [
      {
        text: 'If it could see the word it must guess, it would just copy it, so it may use only earlier words.',
      },
      {
        text: 'Hiding the future words saves space in the context window, so the reader has more room to think about each guess.',
        contrast: 'Space was not the reason. The veil stopped the reader from copying the answer.',
      },
      {
        text: 'Future words are usually wrong, so the reader should ignore them forever, even when scoring.',
        contrast:
          'They were not wrong. The hidden word is revealed when it is time to score the guess.',
      },
    ],
    principle: 'A causal mask lets the model use only the words available so far.',
  },
  32: {
    question: 'After moving the line, you read “I” differently. Why check the crew list too?',
    choices: [
      {
        text: 'The reader could work out who “I” meant from nearby words. The crew list was there to confirm its answer.',
        contrast:
          'Moving the line changed the reading. A convincing interpretation still needed checking.',
      },
      {
        text: 'Attention weighs nearby words to interpret “I”, but a convincing reading can still be wrong without evidence.',
      },
      {
        text: 'The crew list replaces attention, so the surrounding words are not needed to read “I”.',
        contrast:
          'The nearby words did shape the reading. The list was a check, not a replacement.',
      },
    ],
    principle:
      'Attention gives some surrounding words more influence. Check its interpretation against evidence.',
  },
  33: {
    question: 'Why did the closest-matching mirror get the biggest share of the answer?',
    choices: [
      {
        text: 'Only the best match is used, and the other mirrors’ reports are thrown away.',
        contrast: 'Every report kept a share. Closer matches simply got more.',
      },
      {
        text: 'Every mirror gets an equal share of the answer so that no clue from any mirror is ever ignored.',
        contrast: 'Shares were not equal. Softmax gave closer matches more influence.',
      },
      {
        text: 'The query is matched to each key, and softmax turns match scores into shares adding up to one.',
      },
    ],
    principle:
      'Queries match keys to weight values. Softmax turns match scores into shares that add up to one.',
  },
  34: {
    question:
      'Each draw offers the three most likely symbols. Why can the same symbol appear twice?',
    choices: [
      {
        text: 'Each draw picks from the same three options, so a symbol can repeat. The pool and the length limit differ.',
      },
      {
        text: 'The draw is limited to three turns. On the final turn the machine must repeat the first symbol.',
        contrast: 'Three is the pool per draw. The length limit set how many draws there were.',
      },
      {
        text: 'Repeats happen only when the lottery is broken, so the repeated symbol was a fault.',
        contrast: 'Nothing was broken. Each draw had three options, so repeats are normal.',
      },
    ],
    principle:
      'In top-k sampling, k sets the pool for each draw. The length limit sets how many draws you get.',
  },
  35: {
    question:
      'The cold oracle gave the same direction ten times. Why did you still check it was right?',
    choices: [
      {
        text: 'Low temperature makes answers accurate as well as consistent, so you only confirmed what the ten matching answers showed.',
        contrast: 'It only favors the most likely answer. The oracle repeated a wrong direction.',
      },
      {
        text: 'A warmer oracle considers more possibilities. That should make its answers more useful to the crew.',
        contrast:
          'Neither setting is always better. You measured how variation changed with temperature.',
      },
      {
        text: 'Lower temperature makes the likeliest answer repeat, but consistent is not correct, so both need checking.',
      },
    ],
    principle:
      'Temperature changes how much word choice varies. Check consistency and accuracy separately.',
  },
  36: {
    question:
      'Only three words fit. Why shorten “Please never enter Greywake” by cutting “Please”?',
    choices: [
      {
        text: 'The greeting changed nothing, but dropping “never” could reverse the order while saving the same space.',
      },
      {
        text: 'Greetings use more tokens than any other word, so cutting the greeting saves the most slots.',
        contrast: 'Dropping the greeting saved space. Dropping “never” reversed the decision.',
      },
      {
        text: 'The answer needs no slots of its own, so any cut to the request works.',
        contrast: 'The reply needed slots too. A four-token request left only two.',
      },
    ],
    principle:
      'The request and answer share the context window. Cut words that do not change the decision.',
  },
  37: {
    question: 'Why did you keep the scroll length and wording fixed while moving the seal?',
    choices: [
      {
        text: 'The rule was still inside the scroll, so the reader would apply it wherever the seal appeared.',
        contrast: 'Fitting is not using. Moving one rule changed the results.',
      },
      {
        text: 'Holding length and wording steady isolates position, showing whether where a detail sits changes its use.',
      },
      {
        text: 'The longer scroll had more words competing for attention, making its rule harder to find.',
        contrast: 'Both scrolls were the same length. Only the rule’s position changed.',
      },
    ],
    principle:
      'To test whether a model uses a detail in a long text, move that detail and keep everything else the same.',
  },
  38: {
    question: 'Why did you test your summary against both an ordinary crossing and a flood?',
    choices: [
      {
        text: 'The summary left out details, so the two tests were meant to prove you needed the full text after all.',
        contrast: 'You still summarized. The aim was to keep the condition, not every word.',
      },
      {
        text: 'Floods are rare, so the summary only needs to fit ordinary days and the flood was a formality.',
        contrast: 'The flood was exactly where “unless the river floods” changed the decision.',
      },
      {
        text: '“Sail at dawn” dropped “unless the river floods”. Only the flood case shows that the decision changed.',
      },
    ],
    principle:
      'Summaries can lose conditions. Check that every decision stays the same after summarizing.',
  },
  39: {
    question: 'Why did the mask hide padding slots but a different rule hide the later words?',
    choices: [
      {
        text: 'One mask skips empty slots. The other hides words the reader is still supposed to predict.',
      },
      {
        text: 'Padding holds the answer to the guess, so it must be hidden from the reader too, like later words.',
        contrast: 'Padding is empty space. The real words later in the message were the risk.',
      },
      {
        text: 'One mask does both jobs, since empty padding and future slots are the same kind of slot.',
        contrast: 'A later word holds real information. An empty slot has no word in it at all.',
      },
    ],
    principle:
      'A padding mask ignores empty filler. A causal mask hides real words that come later.',
  },
  40: {
    question: 'After “Send the”, why did adding “pilot” change what could come next?',
    choices: [
      {
        text: 'The model plans the whole reply first, then writes it out, so “pilot” just revealed the plan it had already made.',
        contrast: 'It writes one token at a time. Each word narrowed what fit next.',
      },
      {
        text: 'The model writes one token at a time and reads its own words, so each one narrows what fits next.',
      },
      {
        text: 'Later words can go back and fix earlier mistakes, so “pilot” rewrote what came before.',
        contrast: 'Earlier words stay. An early mistake can steer the rest of the answer.',
      },
    ],
    principle:
      'Autoregressive decoding writes one token at a time, reading its earlier output as it goes.',
  },
  41: {
    question: 'Why could you reuse saved work only up to where the address changed?',
    choices: [
      {
        text: 'The cache can be reused for any message that looks similar, so most of the new message carried over anyway.',
        contrast:
          'Only the exactly matching start can be reused. A changed address breaks the match.',
      },
      {
        text: 'Saved work expires after a fixed time, whatever the message, so the old part had run out.',
        contrast:
          'Time was not the issue. The address changed, so later words needed fresh processing.',
      },
      {
        text: 'The words before the address stayed the same. Even unchanged words after it could now mean something different.',
      },
    ],
    principle:
      'A key-value cache reuses work for an identical prefix. After a change, later words must be processed again.',
  },
  42: {
    question: 'Why did you change only the painted flag and keep the question and scene the same?',
    choices: [
      {
        text: 'If two things change, either could explain the new answer, so changing just the flag isolates its effect.',
      },
      {
        text: 'Models that read images ignore the wording entirely, so only the flag could ever matter.',
        contrast: 'Wording could also change the answer. That is why you held it fixed.',
      },
      {
        text: 'Changing the scene would have used too many tokens, so you kept it fixed to save space in the request.',
        contrast:
          'Token use was not the concern. Fixing the scene kept the flag the only difference.',
      },
    ],
    principle:
      'To test a multimodal model, change only the visual clue so you know what caused the difference.',
  },
  43: {
    question: 'Why did you read the final seal as the pilot sees it before passing it on?',
    choices: [
      {
        text: 'The message was short enough to sound abrupt, so you needed to check whether the pilot would take it seriously.',
        contrast:
          'The issue was a missing part that could reverse the meaning, not shortness itself.',
      },
      {
        text: 'Both “Do sail” and “Do not sail” fit. Losing one small word would send the pilot into danger.',
      },
      {
        text: 'If the original was correct, the delivered message must be too, so the reading just confirms nothing changed on the way to the pilot.',
        contrast: 'Words can be lost on the way. Check what actually reaches the reader.',
      },
    ],
    principle:
      'Check the message the reader actually receives. Ask for the full instruction if a gap could reverse it.',
  },
};
