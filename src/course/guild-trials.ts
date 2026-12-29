// Keep the original progression and technical notes alongside the new live encounters.
export const guildTrials = new Map(
  [
    {
      id: 14,
      requires: [8],
      lesson:
        'Hide the next word, let the mirror guess, then uncover the word to check its answer. The page supplies its own answer key. This is self-supervised training. A story can teach the pattern of a sentence even if the story is false.',
    },
    {
      id: 15,
      requires: [8],
      lesson:
        'Two tickets with different names can describe the same trip. If the mirror studies one and gets tested on the other, it may remember the answer. This is data leakage. Split the voyages into groups first, then keep every copy with its group.',
    },
    {
      id: 16,
      requires: [14],
      lesson:
        'The mirror needed to predict six boats. A move in the right direction brings the prediction closer to six, but a very large move can take it past six and make the error worse. Gradient descent uses the slope of the error to choose which way to move.',
    },
    {
      id: 17,
      requires: [15],
      lesson:
        'A moving mirror keeps going even when you stop pushing. In training, large updates can also carry a model past a good setting. The learning rate controls the size of those updates. Try smaller steps from the same starting point and compare the swings.',
    },
    {
      id: 18,
      requires: [16],
      lesson:
        'A thousand summer crossings tell you very little about ice. When the examples leave out conditions the model will face, its results can be misleading. This is sampling bias. Collect winter trips too, keeping some aside for an independent test.',
    },
    {
      id: 19,
      requires: [17],
      lesson:
        'A boat can reach the pier while a passenger is still missing. The clerks need evidence about the person they are counting. A written rule for assigning labels helps different people judge the same case consistently. Flag uncertain cases for review.',
    },
    {
      id: 20,
      requires: [18],
      lesson:
        'Each saved version of a model is a checkpoint. Changing how much you value new voices or fuel can change which version wins. Compare them on a practice set called a validation set. Save the final test for the version you choose.',
    },
    {
      id: 21,
      requires: [19],
      lesson:
        'When even familiar messages come out wrong, the model may have learned too little of the pattern. This is underfitting. Check whether it had enough practice and enough room to represent the pattern before collecting harder test cases.',
    },
    {
      id: 22,
      requires: [20],
      lesson:
        'An example in a prompt shows the model what you want for this request. Fine-tuning uses examples to change the model itself. To see whether a new habit stuck, try a fresh request without including the example again.',
    },
    {
      id: 23,
      requires: [21],
      lesson:
        'Both villages can use the same mirror if each has a way to adapt it to local speech. An adapter is a small set of extra settings trained for a particular job. Switching adapters changes the specialty while the main model stays the same.',
    },
    {
      id: 24,
      requires: [22],
      lesson:
        'In distillation, a smaller model learns by imitating a larger model’s answers. The pupil may be cheaper to run and still make different mistakes. Test both on the same questions and measure what each costs under real working conditions.',
    },
    {
      id: 25,
      requires: [23],
      lesson:
        'A model can improve at the court’s dialect while getting worse at the village dialect. This loss of an earlier skill is called forgetting. Give it the same old and new tasks before and after training so you can spot the trade-off.',
    },
    {
      id: 26,
      requires: [24],
      lesson:
        'Giving a missed cry more weight makes that mistake cost more during training. The alarm threshold is a separate choice. It sets how high a score must be to ring the bell. Compare both settings on the same calls, counting missed cries and false alarms.',
    },
    {
      id: 27,
      requires: [25],
      lesson:
        'The seal identifies a recipe. For an AI experiment, that recipe includes the data version, training settings and the starting value for random choices, called a seed. Save the test cases too so another team can check its result against yours.',
    },
    {
      id: 28,
      requires: [26, 27],
      lesson:
        'A dispatch receipt proves a boat left. To measure a rescue, you need to know who arrived safely. Choose a mirror using practice results, then test it on independent crossings with confirmed arrivals. Even a fair test is misleading if it counts the wrong event.',
    },
    {
      id: 29,
      requires: [9],
      lesson:
        'A reader with GREY and WAKE in its list can spell GREYWAKE with two pieces. Another reader might need smaller pieces to spell the very same name. That is why the number of tokens depends on which tokenizer you use.',
    },
    {
      id: 30,
      requires: [9],
      lesson:
        '“Mara follows Senn” and “Senn follows Mara” use the same words. Their order tells you who is leading. Position information gives a model a way to tell these two messages apart.',
    },
    {
      id: 31,
      requires: [29],
      lesson:
        'If the reader sees the word it is supposed to guess, it can simply copy it. A causal mask lets the model use only the words available so far. The hidden word is revealed when it is time to score the guess.',
    },
    {
      id: 32,
      requires: [30],
      lesson:
        'Moving a line of dialogue can change who you think “I” refers to. Attention lets a model give some surrounding words more influence than others. An interpretation can sound convincing and still need a check against the crew list.',
    },
    {
      id: 33,
      requires: [31],
      lesson:
        'Think of a query as a question, a key as a label on a report and a value as the information inside. A closer match gets more influence. A calculation called softmax turns all the match scores into shares that add up to one.',
    },
    {
      id: 34,
      requires: [32],
      lesson:
        'Choosing the top three symbols means each draw has three options. The same symbol can come up again. This is top-k sampling. The size of the pool controls what can appear, and the length limit controls how many draws you get.',
    },
    {
      id: 35,
      requires: [33],
      lesson:
        'A lower temperature makes the most likely answer more likely to appear. A higher one gives other answers more chances. A reader can repeat the same wrong direction ten times, so check both consistency and accuracy.',
    },
    {
      id: 36,
      requires: [34],
      lesson:
        'In a window of six tokens, a four-token request leaves two tokens for the reply. Dropping a word like “never” might save space and reverse the order. Shorten the greeting before cutting words that change the decision.',
    },
    {
      id: 37,
      requires: [35],
      lesson:
        'Two scrolls of the same length can give different results when you move a single rule. Holding the length and wording steady helps isolate the effect of position. Fitting a rule into the text does not guarantee the model will use it.',
    },
    {
      id: 38,
      requires: [36],
      lesson:
        '“Sail at dawn” sounds clear until you learn the original continued “unless the river floods”. Check your summary against an ordinary crossing and a flood. If either decision changes, the summary lost something important.',
    },
    {
      id: 39,
      requires: [37],
      lesson:
        'Padding fills short messages so a computer can process several together. A padding mask tells the model to ignore those empty slots. A separate rule, the causal mask, hides real words that come later in the message.',
    },
    {
      id: 40,
      requires: [38],
      lesson:
        'After “Send the”, several replies could make sense. Adding “pilot” narrows what fits next. A model generates text one token at a time, reading its own earlier output as it goes. An early mistake can steer the rest of the answer.',
    },
    {
      id: 41,
      requires: [39],
      lesson:
        'A model can save work for the part of a message that stays exactly the same. This saved work is called a key-value cache. Once the address changes, later words may depend on the new address, so the model needs to process them again.',
    },
    {
      id: 42,
      requires: [40],
      lesson:
        'If both the question and the flag change, either one could explain a different answer. Change only the flag and compare again. This helps you test whether an AI that reads words and images uses the visual clue you intended.',
    },
    {
      id: 43,
      requires: [41, 42],
      lesson:
        '“Do not sail” and “Do sail” can both fit on a small seal. Only one preserves the order. Read the final message as the pilot will see it. If the missing part could reverse the decision, ask for the full instruction.',
    },
    {
      id: 44,
      requires: [10],
      lesson:
        'A search can find “Cross at dawn” and miss “except in flood” on the next page. Keep related lines together or fetch the neighboring passage too. Then the reader can see exactly when the rule changes.',
    },
    {
      id: 45,
      requires: [10],
      lesson:
        'An embedding represents text as a list of numbers. Similar meanings often land near each other, so searching for “boat” may also find “ferry”. A nearby entry is a lead. Check its details before deciding it is the boat you need.',
    },
    {
      id: 46,
      requires: [44],
      lesson:
        'FERRY-VI and FERRY-VII look almost identical, but they identify different permits. Search for the exact number when a single character matters. A separate voyage record can then confirm what happened to that boat.',
    },
    {
      id: 47,
      requires: [45],
      lesson:
        'An exact search can pick out a boat number. A search by meaning may find an account that calls the same vessel a ferry. Using both gives you more leads. A record found twice is still a single source.',
    },
    {
      id: 48,
      requires: [46],
      lesson:
        'A second pass compares the search results more closely with the question. It can move a useful passage up the list. If the first search never found the passage, you need to fix that search before changing the order.',
    },
    {
      id: 49,
      requires: [47],
      lesson:
        'Suppose four permits matter and only three appear in the first five results. Your recall at five is three out of four, or 75%. A permit in sixth place still counts as missed when the clerk stops at five.',
    },
    {
      id: 50,
      requires: [48],
      lesson:
        'A helpful first result saves a reader from checking the rest. Reciprocal rank gives one point for first place, half a point for second and a third for third. It tells you where help starts, even if other useful records are missing.',
    },
    {
      id: 51,
      requires: [49],
      lesson:
        'An old order can match every word in a request and still have been withdrawn. A record’s district, date and status are its metadata. Filtering on these details helps keep the wrong rules out of the answer.',
    },
    {
      id: 52,
      requires: [50],
      lesson:
        'A rule from the wrong bank may sound relevant without settling this case. When the evidence falls short, say what is missing and ask for it. Choosing to withhold an unsupported answer is called abstaining.',
    },
    {
      id: 53,
      requires: [51],
      lesson:
        'A departure record tells you when the boat left. To say when Mara arrived, you also need evidence from the landing and a way to compare the clocks. A useful citation supports the specific claim, including the person and time.',
    },
    {
      id: 54,
      requires: [52],
      lesson:
        'One record may tell you what a village used to be called. A second may tell you which district now covers it. This is a search in several steps. Keep both references so another reader can check how you reached the final rule.',
    },
    {
      id: 55,
      requires: [53],
      lesson:
        'A search system often looks through a prepared index of documents. Editing the original law can leave an older entry in that index. Refresh it, run the search again and check the version the reader receives.',
    },
    {
      id: 56,
      requires: [54],
      lesson:
        'Three copies of one witness’s report can all repeat the same mistake. Trace quotations, translations and summaries back to their first observer. A second person who saw the event independently gives you a different check.',
    },
    {
      id: 57,
      requires: [55],
      lesson:
        'Look first at the passages the model received. If the right rule is missing, investigate the search. If the rule is present but the answer misquotes it, check how the model used it. Those failures need different repairs.',
    },
    {
      id: 58,
      requires: [56, 57],
      lesson:
        'A map can establish that Old Reed and Greywake refer to the same village. A current charter tells you which rule applies there. Only the landing record can tell you who came home. Keep the links between the three so each part of the answer can be checked.',
    },
    {
      id: 59,
      requires: [11],
      lesson:
        'The clock starts when you send a request. First you wait for a worker, then the worker reads the request and produces the first token. Together those delays make up time to first token. Measure later words separately.',
    },
    {
      id: 60,
      requires: [11],
      lesson:
        'Once a reply starts, a steady rate of 40 tokens per second means one token every 25 milliseconds. Divide 1,000 milliseconds by 40 to get that gap. The time you spent waiting for the first token comes separately.',
    },
    {
      id: 61,
      requires: [59],
      lesson:
        'Working on requests together is called batching. A large batch can help the tower finish more calls per minute, but an urgent caller may wait while the group fills. Check both the number served and the longest wait.',
    },
    {
      id: 62,
      requires: [60],
      lesson:
        'With continuous batching, a finished reply frees its seat immediately. A waiting caller can take that seat while other replies continue. Check the completion time of each call because a busy crew can still miss a deadline.',
    },
    {
      id: 63,
      requires: [61],
      lesson:
        'A model stores many numbers. Quantization represents them with fewer bits, which can save enough memory to fit the tower. Rounding them can also change an answer. Test the smaller version on the same questions before choosing it.',
    },
    {
      id: 64,
      requires: [62],
      lesson:
        'Loading the model takes a block of memory. Each active conversation also needs space for information about earlier words. Those saved details grow as the reply gets longer. A model that fits when idle can run out of space during a rush.',
    },
    {
      id: 65,
      requires: [63],
      lesson:
        'In data-parallel training, each copy works on a different group of examples. It calculates how the model’s settings should change. Combining those suggestions gives the copies a common update. An error score alone cannot tell them which settings to change.',
    },
    {
      id: 66,
      requires: [64],
      lesson:
        'Some calculations within a model are too large for one device. Tensor parallelism gives each device part of the calculation and combines the pieces afterward. Each device then needs room for only its share of that work.',
    },
    {
      id: 67,
      requires: [65],
      lesson:
        'In a pipeline, one stage passes its unfinished work to the next. The first stage can then start a new request while the second finishes the previous one. If one stage takes much longer, work piles up at that handoff.',
    },
    {
      id: 68,
      requires: [66],
      lesson:
        'A spare worker needs time to get ready. For an AI service, that can include loading the model into memory. This delay is called a cold start. A later request can use the worker that is already ready, so measure startup separately.',
    },
    {
      id: 69,
      requires: [67],
      lesson:
        'When calls arrive faster than the crew can finish them, accepting everything makes the queue grow. Backpressure asks the sender to slow down or try later. Leaving room for urgent work helps protect callers with short deadlines.',
    },
    {
      id: 70,
      requires: [68],
      lesson:
        'Here, reading 100 tokens costs one coin. Writing 200 tokens at two coins per hundred costs four more. That makes five coins for the exchange. A cheaper reply is useful only if it still preserves the warning and arrives in time.',
    },
    {
      id: 71,
      requires: [69],
      lesson:
        'Sending one pilot limits how many people are exposed if the route fails. A canary release does the same for software. Give a small group the new version, compare its errors and delays with the old one, then decide whether to expand or roll back.',
    },
    {
      id: 72,
      requires: [70],
      lesson:
        'An updated reader can still have an old reply saved along the route. A request ID ties the caller’s journey to the worker, the version and the saved answer it used. Following that trail can explain a failure hidden by healthy averages.',
    },
    {
      id: 73,
      requires: [71, 72],
      lesson:
        'The total number of calls handled can look good even while one warning arrives too late. Measure how long each call waited, when it finished and how much fuel the crew used. Test the plan again with a late arrival before relying on it.',
    },
    {
      id: 74,
      requires: [12],
      lesson:
        'Start with everyone the bell stopped. Count how many of those people really carried a curse and divide by the number stopped. That fraction is precision. To measure recall, start with everyone who carried a curse, including those the bell missed.',
    },
    {
      id: 75,
      requires: [12],
      lesson:
        'Letting a real danger pass is a false negative. Stopping a safe traveler is a false positive. Lowering the alarm threshold can catch more dangers while stopping more innocent people. Count both kinds of error after each change.',
    },
    {
      id: 76,
      requires: [74],
      lesson:
        'The threshold is the score that triggers an alarm. At each setting, multiply the number of missed dangers by the penalty for a miss, then add the cost of the false alarms. The smallest total may come from a setting that still makes mistakes.',
    },
    {
      id: 77,
      requires: [75],
      lesson:
        'Imagine a witness who says “80% sure” on ten similar cases. About eight correct answers would fit that claim. This agreement between confidence and observed accuracy is called calibration. One confident answer alone cannot establish it.',
    },
    {
      id: 78,
      requires: [76],
      lesson:
        'A large improvement in a busy district can hide a decline in a smaller one. Compare each district with its own earlier result. Looking at groups separately shows who still needs help after the overall score goes up.',
    },
    {
      id: 79,
      requires: [77],
      lesson:
        'A model that studied the test material may simply remember the answer. This is test contamination. Check for overlap, including copies with new names. If practice has already exposed the questions, set aside fresh cases for the exam.',
    },
    {
      id: 80,
      requires: [78],
      lesson:
        'Giving both judges the same cases removes one source of luck. Look at the disagreements in both directions. The cases where only one judge was right show which kinds of mistakes a change would fix and which it might introduce.',
    },
    {
      id: 81,
      requires: [79],
      lesson:
        'A launch shows that help went out. A witnessed arrival adds evidence that someone reached safety. A scoring guide, or rubric, makes the difference explicit. Decide what deserves partial credit before comparing the reports.',
    },
    {
      id: 82,
      requires: [80],
      lesson:
        'When the same two accounts get different winners after a swap, the order may be influencing the judge. A second pair that keeps the same winner gives you a comparison. Try more pairs before drawing a conclusion about the judge.',
    },
    {
      id: 83,
      requires: [81],
      lesson:
        'Five successes in five tries give a score of 100%. One more try that fails drops it to about 83%. A larger sample usually gives a steadier estimate. Check that the cases also represent the people affected by the decision.',
    },
    {
      id: 84,
      requires: [82],
      lesson:
        'A reader tested on quiet days may struggle when storm noise covers a voice. A change in the kinds of examples it receives is called distribution shift. Compare similar weather conditions before deciding whether the model itself got worse.',
    },
    {
      id: 85,
      requires: [83],
      lesson:
        'A model can make fewer mistakes by handing difficult cases to a person. Coverage is the share it still answers itself. Count mistakes among those answers and check how many cases the people on duty can actually review.',
    },
    {
      id: 86,
      requires: [84],
      lesson:
        'The keeper’s current method is the baseline. Use the same trips, scoring rules and time costs for both. Beating a random guess says little if the keeper already gives a better answer for less work.',
    },
    {
      id: 87,
      requires: [85],
      lesson:
        'Keep the exact case where the bell reported a rescue too early, along with the result it should have given. Run that check after every change. This is a regression test. Keep earlier working cases too so a repair does not break them.',
    },
    {
      id: 88,
      requires: [86, 87],
      lesson:
        'A rule can have a low error cost yet send more cases to review than the court can hear. Check the missed dangers, the wrongful stops and the waiting list together. Record a rescue only when someone has verified the outcome.',
    },
    {
      id: 89,
      requires: [13],
      lesson:
        'A weather report can tell a pilot about a flood. It has no authority to move money. Keep outside information separate from trusted instructions, and let the service that performs each action check whether the caller has permission.',
    },
    {
      id: 90,
      requires: [13],
      lesson:
        'Hiding names in a final reply can come too late if the reader already received a private record. Check access before searching and pass along only the permitted information. The pilot can use a tide code without seeing a passenger list.',
    },
    {
      id: 91,
      requires: [89],
      lesson:
        'A barrier helps only if water cannot reach the same house by another path. A tool’s access works much the same way. Limit its pass to the actions and records the job needs, then check for other routes to the same records.',
    },
    {
      id: 92,
      requires: [90],
      lesson:
        'The courier can start with a valid pass and still reach a later stop after it expires. A short lifetime limits how long a pass can be used. Check it at each protected step and renew it only if the job still requires access.',
    },
    {
      id: 93,
      requires: [91],
      lesson:
        'Approving a trip to one landing does not approve a trip to another. Show the reviewer the destination and other important details. If any of those details change, pause and get approval for the revised action before carrying it out.',
    },
    {
      id: 94,
      requires: [92],
      lesson:
        'A form can have a real boat number and a correctly spelled family name while linking the wrong people. A schema checks the required fields and their formats. A separate check must confirm the relationship and the caller’s permission.',
    },
    {
      id: 95,
      requires: [93],
      lesson:
        'A shared household code lets you compare the lists and count arrivals. The addresses add no information to that count. Collecting and keeping only the details needed for a specific job is called data minimization.',
    },
    {
      id: 96,
      requires: [94],
      lesson:
        'A useful record says who requested the action, when it happened, what they asked for and whether it was allowed. A reviewer can follow those events without opening the whole letter. Keep private contents and reusable passes out of the log.',
    },
    {
      id: 97,
      requires: [95],
      lesson:
        'If every desk shares the same controls, a fault at one desk can interrupt the others. A sandbox gives a task a restricted place to run. Limit its access to files, tools and resources so unrelated work can continue.',
    },
    {
      id: 98,
      requires: [96],
      lesson:
        'A missing receipt leaves two possibilities. The payment may have failed, or only the reply may have been lost. Give each payment a unique reference and reuse it for a retry. The service can recognize the original request and return its result without charging again.',
    },
    {
      id: 99,
      requires: [97],
      lesson:
        'Repeated attempts can use up the fuel needed for the next call. Give a tool a time limit, a budget and a maximum number of tries. Decide what happens when it reaches a limit so a person can finish the job if needed.',
    },
    {
      id: 100,
      requires: [98],
      lesson:
        'The oracle needs enough detail to describe the job. The trusted service can hold the private key and perform the permitted action. A public receipt needs only the outcome and a safe reference. Keeping those roles separate avoids copying the key into messages.',
    },
    {
      id: 101,
      requires: [99],
      lesson:
        'First cancel the lost pass wherever it works. Then check that the pass is refused and other people can still do their jobs. Review recent uses to see whether anything else needs attention before you issue a replacement.',
    },
    {
      id: 102,
      requires: [100],
      lesson:
        'Two families can ask the same question and be entitled to different answers. Check the caller, the owner of the record and the current permission before reusing a reply. A change in access can make an earlier answer unsafe to share.',
    },
    {
      id: 103,
      requires: [101, 102],
      lesson:
        'A signed launch tells you who sent the boat. It leaves the passenger’s return unconfirmed. Keep the case open until a witness can verify the landing. An automated system needs both permission to act and evidence that the intended result happened.',
    },
  ].map((t) => [t.id, t]),
);
