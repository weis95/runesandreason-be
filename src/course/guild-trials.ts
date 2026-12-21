// Keep the original progression and technical notes alongside the new live encounters.
export const guildTrials = new Map(
  [
    {
      id: 14,
      requires: [8],
      lesson:
        'The next token was already on the page. That gives the mirror both a prediction to make and an answer to learn from. This is self-supervised training. A mirror can learn to finish a false story just as readily as a true one.',
    },
    {
      id: 15,
      requires: [8],
      lesson:
        'Group examples by their underlying voyage before splitting training and test data. Leaving even one copy of the dawn crossing in training would leak the test answer into the mirror.',
    },
    {
      id: 16,
      requires: [14],
      lesson:
        'With squared error, the gradient points uphill. Move in the opposite direction to reduce the error. A step that goes too far can make the next prediction worse.',
    },
    {
      id: 17,
      requires: [15],
      lesson:
        'The learning rate sets the size of an update. Running from the same checkpoint with a smaller step lets you see whether overshooting caused the swings.',
    },
    {
      id: 18,
      requires: [16],
      lesson:
        'A ledger drawn entirely from summer crossings has a sampling bias. More summer pages add little evidence about ice. Separate winter training and test cases let the guild learn those conditions and check its work on fresh examples.',
    },
    {
      id: 19,
      requires: [17],
      lesson:
        'The clerks disagreed about the meaning of the label. A shared rubric makes their judgments comparable. Cases they still disagree on belong in the record too.',
    },
    {
      id: 20,
      requires: [18],
      lesson:
        'Choose a checkpoint on validation data. The weights you give fresh calls, repeat calls and cost can change the winner. Keep a separate test set sealed until the choice is final.',
    },
    {
      id: 21,
      requires: [19],
      lesson:
        'Underfitting shows up on familiar examples as well as fresh ones. Check the training setup and whether the model has enough capacity before blaming the test set.',
    },
    {
      id: 22,
      requires: [20],
      lesson:
        'Examples in a prompt guide that request. Fine-tuning uses example answers to update weights, so the formatting habit can carry over to later requests. Check it on oaths the mirror never studied.',
    },
    {
      id: 23,
      requires: [21],
      lesson:
        'An adapter adds a small set of trainable parameters to a frozen base model. Switching adapters changes the specialty without loading a separately trained base model for each dialect.',
    },
    {
      id: 24,
      requires: [22],
      lesson:
        'Distillation transfers behavior from a teacher to a smaller student. The pupil still needs its own quality test and a cost measurement under the load it will actually carry.',
    },
    {
      id: 25,
      requires: [23],
      lesson:
        'Fine-tuning on the court’s dialect can erode earlier skills. Comparing old and new tasks before and after training makes this forgetting visible.',
    },
    {
      id: 26,
      requires: [24],
      lesson:
        'Class weighting changes the cost of a rare miss during training. A decision threshold changes which scores ring the bell at deployment. Compare both missed cries and false alarms on the same watch.',
    },
    {
      id: 27,
      requires: [25],
      lesson:
        'A firing seal stands for the recipe behind a training run. Record the data version, settings, random seed and evaluation cases so another team can repeat the comparison.',
    },
    {
      id: 28,
      requires: [26, 27],
      lesson:
        'Use validation results to choose a model, then evaluate it on independent records. A reliable estimate also needs a meaningful target. Training against dispatch receipts teaches the mirror to predict departures.',
    },
    {
      id: 29,
      requires: [9],
      lesson:
        'GREYWAKE can fit in two pieces when the vocabulary contains GREY and WAKE. A different tokenizer may need more pieces to encode exactly the same name.',
    },
    {
      id: 30,
      requires: [9],
      lesson:
        'Position information gives token order a place in the model’s calculations. Who follows whom depends on where the words sit, even when both sentences use exactly the same vocabulary.',
    },
    {
      id: 31,
      requires: [29],
      lesson:
        'A causal mask prevents a prediction from reading later positions. When learning to predict “bank”, the model can see the preceding words. The actual next word provides a target for scoring the prediction.',
    },
    {
      id: 32,
      requires: [30],
      lesson:
        'Attention lets the representation of one token use information from others. Earlier mentions can help resolve a reference, although the resulting interpretation can still be wrong.',
    },
    {
      id: 33,
      requires: [31],
      lesson:
        'A query is compared with keys. Softmax turns those scores into weights, and the head uses the weights to combine values. Several scraps can contribute to one result.',
    },
    {
      id: 34,
      requires: [32],
      lesson:
        'A top-k sampler restricts each draw to the k highest scoring tokens. This urn gives the remaining symbols equal chances for illustration. Four draws can repeat a symbol. An output cap limits how many draws can occur.',
    },
    {
      id: 35,
      requires: [33],
      lesson:
        'Lower temperature concentrates probability on the highest scoring tokens. A confident model can keep choosing the wrong bank. Check repeated outputs against independent evidence.',
    },
    {
      id: 36,
      requires: [34],
      lesson:
        'With a shared context window, input and generated tokens compete for space. Keeping four input tokens in a six-token window leaves two for the answer. Count the complete encoded prompt when budgeting.',
    },
    {
      id: 37,
      requires: [35],
      lesson:
        'Moving one unchanged clause lets you compare positions while keeping the facts and question fixed. Fitting a document inside the window does not guarantee every line will be used equally well.',
    },
    {
      id: 38,
      requires: [36],
      lesson:
        'Compression can remove the one detail that changes a ruling. Exception-sensitive questions reveal that loss. References let a reader recover the decisive wording from the source.',
    },
    {
      id: 39,
      requires: [37],
      lesson:
        'Padding makes unequal lengths fit in one batch. The padding mask keeps those extra positions out of attention. A causal mask handles the separate question of which real tokens may look ahead.',
    },
    {
      id: 40,
      requires: [38],
      lesson:
        'Autoregressive generation feeds each chosen token back into the context for the next step. An early choice can change every word that follows it.',
    },
    {
      id: 41,
      requires: [39],
      lesson:
        'The KV cache stores keys and values for the unchanged prefix. A new query can reuse them, but it still needs its own attention scores. The cache grows as the sequence gets longer.',
    },
    {
      id: 42,
      requires: [40],
      lesson:
        'Changing only the picture isolates its contribution. Compare the answers across several such pairs to see how reliably the model pays attention to visual evidence.',
    },
    {
      id: 43,
      requires: [41, 42],
      lesson:
        'A message can fit and still lose the condition that makes it safe. Check the actual tokens received, preserve exceptions, and ask for clarification when information needed for a decision has been cut.',
    },
    {
      id: 44,
      requires: [10],
      lesson:
        'Splitting a passage can separate a law from its exception. Keep related clauses together or include enough overlap for a search to recover the whole rule.',
    },
    {
      id: 45,
      requires: [10],
      lesson:
        'Search each catalogue with the embedding model that built it. During a migration, keep the old index available while you rebuild and check the new one. Combine ranked results only after searching each index separately.',
    },
    {
      id: 46,
      requires: [44],
      lesson:
        'Lexical search preserves the difference between two almost identical identifiers. Embeddings can help with descriptive language, while the catalog code calls for an exact match.',
    },
    {
      id: 47,
      requires: [45],
      lesson:
        'Hybrid retrieval brings together lexical and semantic candidates. Combining their rankings preserves useful finds that only one method caught, such as a rare code or an unexpected paraphrase.',
    },
    {
      id: 48,
      requires: [46],
      lesson:
        'First-stage retrieval gathers plausible sources cheaply. A reranker spends more effort judging those candidates against the question. It can reorder a good passage only if the first stage found it.',
    },
    {
      id: 49,
      requires: [47],
      lesson:
        'Recall at five counts the relevant records in the first five results and divides by all relevant records. Precision at five divides the same count by five. A permit stuck in sixth place contributes to neither score.',
    },
    {
      id: 50,
      requires: [48],
      lesson:
        'Reciprocal rank is one divided by the position of the first useful hit. A hit in second place earns one half. Compare that score with cost and delay before choosing a catalogue.',
    },
    {
      id: 51,
      requires: [49],
      lesson:
        'Metadata filtering narrows the search to eligible sources. Relevance ranking can then choose among the laws that actually govern this crossing.',
    },
    {
      id: 52,
      requires: [50],
      lesson:
        'A nearby district’s rule can be a useful lead. It cannot settle a local case without evidence of authority and date. When retrieval misses the necessary source, ask for a better record or defer.',
    },
    {
      id: 53,
      requires: [51],
      lesson:
        'A citation can point to a real page while failing to support the claim. Check each claim separately. Evidence of a departure by itself cannot establish who reached the dock.',
    },
    {
      id: 54,
      requires: [52],
      lesson:
        'The first lookup connects the old name to a current district. In multi-hop retrieval, keeping the intermediate references lets someone check the chain as well as the final evidence.',
    },
    {
      id: 55,
      requires: [53],
      lesson:
        'Changes in a source must reach the retrieval index. Retire obsolete passages and duplicate copies when publishing a new version. Check unrelated entries to catch accidental removals.',
    },
    {
      id: 56,
      requires: [54],
      lesson:
        'Near-duplicates can fill the context window while contributing the same fact five times. Diversifying relevant results leaves room for other evidence, such as an exception in an annex.',
    },
    {
      id: 57,
      requires: [55],
      lesson:
        'Diagnose a failed answer by comparing the question, retrieved context and response. Missing evidence points to retrieval. A contradiction of supplied evidence points to the answer step.',
    },
    {
      id: 58,
      requires: [56, 57],
      lesson:
        'Multi-hop retrieval joins records across several sources. Use the alias to find the village and check the governing edition. Preserve the reference linking each household to the observed arrival.',
    },
    {
      id: 59,
      requires: [11],
      lesson:
        'Queue time ends at admission. Time to first token also includes preparing the prompt and generating that first token. Later tokens belong to decoding. A request trace separates these delays.',
    },
    {
      id: 60,
      requires: [11],
      lesson:
        'At a steady rate, divide 1,000 milliseconds by tokens per second. A worker producing 40 tokens each second averages 25 milliseconds per token after generation begins.',
    },
    {
      id: 61,
      requires: [59],
      lesson:
        'Batching may finish more requests per minute while making the first arrival wait for company. Measure both throughput and per-request waiting time under the same traffic.',
    },
    {
      id: 62,
      requires: [60],
      lesson:
        'Continuous batching lets finished sequences leave and waiting requests join while other sequences keep generating. A long reply need not hold every slot in its original batch.',
    },
    {
      id: 63,
      requires: [61],
      lesson:
        'Quantization reduces weight precision and can cut memory use. Quality can change, and speed depends on the hardware and kernels. A smaller file alone cannot tell you the serving result.',
    },
    {
      id: 64,
      requires: [62],
      lesson:
        'The weights stay the same size while the KV cache grows with active sequences and their lengths. Serving memory must cover both the model and the work it is holding for current requests.',
    },
    {
      id: 65,
      requires: [63],
      lesson:
        'In data-parallel training, each replica computes gradients on part of the batch. Combining them gives the replicas a common update. A loss value by itself does not say which way to move each weight.',
    },
    {
      id: 66,
      requires: [64],
      lesson:
        'Tensor parallelism partitions operations within a layer and combines results across devices. Sending separate requests to full replicas would still require each replica to hold the entire layer.',
    },
    {
      id: 67,
      requires: [65],
      lesson:
        'Pipeline parallelism places successive groups of layers on different devices. Their handoff is an intermediate representation. Each stage needs the preceding stage’s output for this petition.',
    },
    {
      id: 68,
      requires: [66],
      lesson:
        'A cold start includes work such as loading weights and preparing the runtime. Later requests reuse that warm worker. Timing startup separately helps explain why the first request feels different.',
    },
    {
      id: 69,
      requires: [67],
      lesson:
        'A bounded queue limits how much waiting work the service accepts. Load shedding gives excess requests a defined outcome. Immediate repeated retries would add still more traffic to an overloaded service.',
    },
    {
      id: 70,
      requires: [68],
      lesson:
        'Price input and output tokens separately. One hundred input tokens cost one coin here, and two hundred output tokens cost four. Check latency as well as total price before choosing.',
    },
    {
      id: 71,
      requires: [69],
      lesson:
        'A canary release limits initial exposure while gathering evidence from real traffic. Comparing that evidence with a baseline gives the keeper grounds to expand, pause or roll back.',
    },
    {
      id: 72,
      requires: [70],
      lesson:
        'Correlate spans by request identifier. A trace can connect a queue delay to a particular reader and index version even when aggregate service measurements look healthy.',
    },
    {
      id: 73,
      requires: [71, 72],
      lesson:
        'Additional workers can reduce queue delay. They cannot guarantee that a message reaches its recipient. Trace dispatch and confirmation separately before choosing where to add capacity.',
    },
    {
      id: 74,
      requires: [12],
      lesson:
        'Precision measures the share of alarms that were justified. Count everyone the bell stopped, including false alarms. A missed case affects recall, since the bell never stopped that traveler.',
    },
    {
      id: 75,
      requires: [12],
      lesson:
        'Recall measures the share of real distress calls that the watch caught. A missed call still belongs in the total. Count wrongful stops separately to see what a more sensitive alarm costs.',
    },
    {
      id: 76,
      requires: [74],
      lesson:
        'A lower alarm threshold can catch dangers the watch once missed. It can also stop more innocent travelers. Compare the costs of both kinds of error on the same cases.',
    },
    {
      id: 77,
      requires: [75],
      lesson:
        'Calibration compares predicted probabilities with observed frequencies. A 70% claim followed by 69% success differs by one percentage point. A tiny sample can look exact by chance.',
    },
    {
      id: 78,
      requires: [76],
      lesson:
        'An overall improvement can conceal harm in one group. Slice metrics show where that happened. Sample counts help readers judge how steady each valley’s result is likely to be.',
    },
    {
      id: 79,
      requires: [77],
      lesson:
        'Training on test material contaminates the evaluation. A good score might reflect recall of the answer sheet. Reserve fresh cases and check how the overlap happened before relying on another score.',
    },
    {
      id: 80,
      requires: [78],
      lesson:
        'A paired comparison holds the cases and rubric constant. Differences in the results then say more about the models and less about the luck of the weather.',
    },
    {
      id: 81,
      requires: [79],
      lesson:
        'A rubric says what earns credit. A practice round exposes different interpretations before the real evaluation. Judging fresh cases afterward gives the guild a more consistent result.',
    },
    {
      id: 82,
      requires: [80],
      lesson:
        'Swapping positions changes order while preserving content. Blinded human ratings give an independent reference. If preferences keep following the first seat, the judge’s score is suspect.',
    },
    {
      id: 83,
      requires: [81],
      lesson:
        'An observed 100% success rate from five cases leaves considerable uncertainty. Compare sample size and measured error together, and check that the sample represents the people affected.',
    },
    {
      id: 84,
      requires: [82],
      lesson:
        'A seasonal shift can change the cases the ward sees. Measuring outcomes under current conditions tests whether its earlier performance carries over.',
    },
    {
      id: 85,
      requires: [83],
      lesson:
        'Coverage counts the fraction of cases answered. Report coverage alongside accuracy on answered cases so the guild can see whether better numbers came from better judgments or more refusals.',
    },
    {
      id: 86,
      requires: [84],
      lesson:
        'An operational baseline tells the guild whether the new system improves on what people already use. Beating chance alone says little when a cheap rule already works well.',
    },
    {
      id: 87,
      requires: [85],
      lesson:
        'A regression case preserves the original failure. Rerunning it checks the repair, while the wider suite checks whether the change damaged other behavior.',
    },
    {
      id: 88,
      requires: [86, 87],
      lesson:
        'Threshold decisions depend on the costs of misses and false alarms. A human review queue also has finite capacity. Check the cases it can hear and verify the outcome before recording a rescue.',
    },
    {
      id: 89,
      requires: [13],
      lesson:
        'A document can make a claim about authority without having any. Keep authorization in trusted application code and treat retrieved letters as data, even when they sound official.',
    },
    {
      id: 90,
      requires: [13],
      lesson:
        'Permission-aware retrieval filters by the caller’s access before context is assembled. Waiting for the final summary leaves private passages exposed earlier in the request.',
    },
    {
      id: 91,
      requires: [89],
      lesson:
        'Least privilege restricts the allowed action, the resource and the recipient. The scribe can return the west tally to its keeper without authority to rewrite it or share other ledgers.',
    },
    {
      id: 92,
      requires: [90],
      lesson:
        'A time-limited grant needs both a scope and an expiry. Check them at the moment of use. Renew an expired pass only for authorized work in its assigned district.',
    },
    {
      id: 93,
      requires: [91],
      lesson:
        'Bind approval to the exact proposed action. A changed destination invalidates the earlier approval, so the final order must match the revised route that the keeper reviewed.',
    },
    {
      id: 94,
      requires: [92],
      lesson:
        'A permit can have every field in the right format and still belong to the wrong family. Validate the arguments and check the caller’s authority over the specific boat before acting.',
    },
    {
      id: 95,
      requires: [93],
      lesson:
        'The totals answer the question with less private data in circulation. Data minimization starts by working out the smallest input that can do the job.',
    },
    {
      id: 96,
      requires: [94],
      lesson:
        'Identity, action, time and authorization result let the auditor reconstruct the decision. Reusable credentials add exposure without explaining why the door opened.',
    },
    {
      id: 97,
      requires: [95],
      lesson:
        'Isolation limits how far a failure can spread. Give each worker a separate workspace, restrict its access and bound its resources so a stalled job leaves other readers able to work.',
    },
    {
      id: 98,
      requires: [96],
      lesson:
        'A timeout leaves the outcome uncertain. Reusing the same idempotency key lets the service recognize a retry of the original payment and avoid charging twice.',
    },
    {
      id: 99,
      requires: [97],
      lesson:
        'An agent may keep acting even when it makes no progress. Call and resource budgets put a bound on the damage and give the guild a clear point to stop or review the job.',
    },
    {
      id: 100,
      requires: [98],
      lesson:
        'The service can authenticate the call and return the reading. Keeping credentials out of model context also keeps them out of answers and transcripts derived from that context.',
    },
    {
      id: 101,
      requires: [99],
      lesson:
        'Containment limits further use of the exposed credential. Audit records help establish the impact. Restore only the access the service still requires and check the replacement works.',
    },
    {
      id: 102,
      requires: [100],
      lesson:
        'Identical wording can refer to different private records. Reuse an answer only within the right data and authorization context, and recheck access when permissions change.',
    },
    {
      id: 103,
      requires: [101, 102],
      lesson:
        'Validation checks the shape and bounds of the order. Authorization checks the actor and resource. Require independent confirmation of the actual outcome before the case closes.',
    },
  ].map((t) => [t.id, t]),
);
