export const guildStars = [
  {
    objective: 'Use the next word on a page to teach a model how to make a prediction.',
    title: 'The Unlabeled Pyre',
    skill: 'Self-supervision',
    description:
      'The mirror is learning from an unfinished line. Decide which words it can see before it guesses what comes next.',
    requires: [8],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Keep every account of one event together so a test case cannot slip into practice.',
    title: 'The Twin Ledgers',
    skill: 'Data leakage',
    description:
      'Mara finds two tickets for what looks like the same crossing. Trace each copy to its original trip before the mirror takes its test.',
    requires: [8],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Adjust a prediction to reduce its error without stepping too far.',
    title: 'The Wandering Chisel',
    skill: 'Gradient descent',
    description:
      'The mirror predicted two boats would return. Six came home. Choose how far to move its prediction and see which crew gets help.',
    requires: [14],
    realm: 8,
    boss: false,
  },
  {
    objective: 'See how the size of each adjustment affects whether a model settles down.',
    title: 'The Cracked Crucible',
    skill: 'Learning rate',
    description:
      'The mirror keeps swinging past its mark. Change how hard you push and bring it to rest at one of the marked positions.',
    requires: [15],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Look for groups or conditions missing from the examples used to train a model.',
    title: 'The Winter Census',
    skill: 'Sampling bias',
    description:
      'The census lists crews on both banks, but the river freezes every winter. Find the people whose crossings the summer records left out.',
    requires: [16],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Give everyone who labels an example the same rule for deciding what counts.',
    title: 'The Scribe’s Dispute',
    skill: 'Label ambiguity',
    description:
      'Two clerks disagree over who made it home. Read the reports and decide which ones meet the same standard of proof.',
    requires: [17],
    realm: 8,
    boss: false,
  },
  {
    objective:
      'Use practice results to choose a version while saving fresh examples for the final test.',
    title: 'The Cooling Anvil',
    skill: 'Early stopping',
    description:
      'The forge has several versions of the mirror. Weigh fresh voices, familiar calls and fuel costs before choosing which version to keep.',
    requires: [18],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Recognize when a model struggles even with examples it has already studied.',
    title: 'The Small Crucible',
    skill: 'Underfitting',
    description:
      'The little mirror keeps losing part of every message. Restore the missing pattern and check whether it can handle the whole thing.',
    requires: [19],
    realm: 8,
    boss: false,
  },
  {
    objective:
      'Tell a one-time example in a request apart from training that changes future replies.',
    title: 'The Frozen Crown',
    skill: 'Fine-tuning',
    description:
      'The court wants tomorrow’s replies in the same style. Decide which examples to keep for later and which private details to leave behind.',
    requires: [20],
    realm: 8,
    boss: false,
  },
  {
    objective: 'See how a shared model can switch between specialties.',
    title: 'The Narrow Bellows',
    skill: 'Adapters',
    description:
      'Two villages share a mirror but speak different dialects. Reconnect each speaker to the listener who needs that version of the message.',
    requires: [21],
    realm: 8,
    boss: false,
  },
  {
    objective:
      'Judge a smaller model by both the quality of its answers and the cost of running it.',
    title: 'The Borrowed Flame',
    skill: 'Distillation',
    description:
      'A smaller reader could save the tower coal. Compare how well the readers answer and decide which one the tower can afford to run.',
    requires: [22],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Test earlier skills again after teaching a model something new.',
    title: 'The Forgotten Tongue',
    skill: 'Catastrophic forgetting',
    description:
      'Mara needs the old dialect as well as the new one. Make room for the court’s lessons without losing the books the villages depend on.',
    requires: [23],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Compare two ways to catch more danger and see how many false alarms each creates.',
    title: 'The Balanced Scales',
    skill: 'Class weighting',
    description:
      'The watch heard real cries for help among harmless calls. Set the cost of a missed cry and decide when the bell should ring.',
    requires: [24],
    realm: 8,
    boss: false,
  },
  {
    objective: 'Record the details another team needs to repeat a training run.',
    title: 'The Rewound Bell',
    skill: 'Reproducibility',
    description:
      'A second workshop wants to build the same mirror. Restore the pattern on the firing seal so the smiths can repeat the work.',
    requires: [25],
    realm: 8,
    boss: false,
  },
  {
    objective:
      'Choose a model fairly and make sure its test measures the outcome people care about.',
    title: 'The Ashen Smith',
    skill: 'Training capstone',
    description:
      'The guild needs a mirror it can trust for the rescue. Choose one within budget, give it a fair test and check who actually reached safety.',
    requires: [26, 27],
    realm: 8,
    boss: true,
  },
  {
    objective: 'See how a model can read one word as several smaller pieces.',
    title: 'The Broken Alphabet',
    skill: 'Subword tokens',
    description:
      'The map and the charter spell one village name in two parts. Line up both halves so the reader can recognize the place.',
    requires: [9],
    realm: 9,
    boss: false,
  },
  {
    objective: 'See why a model needs to know where each word belongs in a sequence.',
    title: 'The Ordered Runes',
    skill: 'Position information',
    description:
      'The crew needs a question answered before dark. Schedule the question, the rule and the reply around a break in the watch.',
    requires: [9],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Decide which words a model may read when it tries to predict the next one.',
    title: 'The Veiled Future',
    skill: 'Causal masking',
    description:
      'Someone left the answer where the reader can see it. Hide the giveaway while keeping enough of the message for a fair prediction.',
    requires: [29],
    realm: 9,
    boss: false,
  },
  {
    objective:
      'Use nearby words to interpret a reference and check that interpretation against evidence.',
    title: 'The Thread of Silver',
    skill: 'Attention',
    description:
      'A note seems to name two different pilots depending on who reads it. Compare the stories and find evidence of who actually steered.',
    requires: [30],
    realm: 9,
    boss: false,
  },
  {
    objective: 'See how a model combines several clues and gives some more weight than others.',
    title: 'The Three Mirrors',
    skill: 'Queries, keys and values',
    description:
      'Three banks send warnings at once. Give the west bank the strongest voice while leaving room for the other two to be heard.',
    requires: [31],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Distinguish the number of possible choices from the number of symbols drawn.',
    title: 'The Rune Lottery',
    skill: 'Sampling',
    description:
      'The chant needs several possible endings but has little room left. Set how many symbols can enter the draw and try a sample.',
    requires: [32],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Measure how a model’s choice of words varies when you change its temperature.',
    title: 'The Cold Oracle',
    skill: 'Temperature',
    description:
      'The witness saw the west bank, yet the reader keeps changing its answer. Compare ten tries at each setting and choose a reliable one.',
    requires: [33],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Share a limited number of text slots between the request and its answer.',
    title: 'The Last Seat',
    skill: 'Context budgeting',
    description:
      'A short warning has to leave space for a reply. Keep the destination and the words that tell the pilot what to avoid.',
    requires: [34],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Test whether the position of a detail changes how often a model uses it.',
    title: 'The Distant Seal',
    skill: 'Long-context evaluation',
    description:
      'The pilot thinks the reader misses warnings halfway through a long scroll. Move the same warning and compare the errors.',
    requires: [35],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Preserve the condition that changes a decision when you summarize a message.',
    title: 'The Erased Chronicle',
    skill: 'Summarization loss',
    description:
      'A raven can carry only part of the order. Shorten the message so the crew knows both when to sail and when to wait.',
    requires: [36],
    realm: 9,
    boss: false,
  },
  {
    objective:
      'Distinguish empty space in a message from real words that would give away the answer.',
    title: 'The Silent Mask',
    skill: 'Padding masks',
    description:
      'The clerk has filled blank spaces to make the messages line up. Hide the filler and anything the reader should only see later.',
    requires: [37],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Understand how each word a model writes changes what it can write next.',
    title: 'The Unrolled Prophecy',
    skill: 'Autoregressive decoding',
    description:
      'Two piles of words hold the last line of a dispatch. Choose which pile to draw from each time to build a complete instruction.',
    requires: [38],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Identify which part of an earlier request a model can reuse safely.',
    title: 'The Shared Prefix',
    skill: 'KV cache',
    description:
      'A dispatch starts as before but now goes to a different address. Keep the shared opening and rebuild the part that changed.',
    requires: [39],
    realm: 9,
    boss: false,
  },
  {
    objective: 'Isolate the effect of a visual clue by keeping the wording and scene fixed.',
    title: 'The Painted Word',
    skill: 'Multimodal inputs',
    description:
      'The watch suspects the flag is changing the oracle’s answer. Compare two views of the same bank and ask the same question each time.',
    requires: [40],
    realm: 9,
    boss: false,
  },
  {
    objective:
      'Check the message the reader actually receives for words that change what is allowed.',
    title: 'The Keeper of Whispers',
    skill: 'Context capstone',
    description:
      'The order must survive several hands before it reaches the pilot. Fit it into the available space and keep the restriction clear at every step.',
    requires: [41, 42],
    realm: 9,
    boss: true,
  },
  {
    objective: 'Keep a rule and its exception together when splitting a document into passages.',
    title: 'The Split Decree',
    skill: 'Chunk boundaries',
    description:
      'The sailing rule ends on one page and its exception begins on the next. Bring them together so the ferryman can judge a flood crossing.',
    requires: [10],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Understand why a search by meaning can find a passage even when the words differ.',
    title: 'The Twin Lanterns',
    skill: 'Embedding spaces',
    description:
      'One catalogue lists a boat and another calls it a ferry. Bring the related entries together while keeping the other records in order.',
    requires: [10],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Recognize when an exact search is more useful than a search for similar meanings.',
    title: 'The Named Relic',
    skill: 'Lexical retrieval',
    description:
      'Several boats have similar names. Find the exact permit number and a separate record that confirms the voyage.',
    requires: [44],
    realm: 10,
    boss: false,
  },
  {
    objective:
      'Combine exact matches with matches based on meaning and compare where they overlap.',
    title: 'The Two Nets',
    skill: 'Hybrid search',
    description:
      'Two searches cover the harbor. One uses boat numbers and the other uses names. Find the record both searches should return.',
    requires: [45],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Separate finding possible sources from choosing which ones a reader sees first.',
    title: 'The Second Reader',
    skill: 'Reranking',
    description:
      'The first search missed the flood rule. Recover it, move it ahead of weaker matches and get it to the pilot.',
    requires: [46],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Count how much of the useful evidence survives a limit on the number of results.',
    title: 'The Fifth Tablet',
    skill: 'Recall at k',
    description:
      'The clerk reads only the first five results. Filter out distractions without losing the permits the clerk needs to see.',
    requires: [47],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Judge how quickly a search gives the reader a useful first result.',
    title: 'The First Footstep',
    skill: 'Reciprocal rank',
    description:
      'The pilot has time to read only one catalogue. Compare where the first useful entry appears and how much each search costs.',
    requires: [48],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Use details such as district and date to narrow a search to records that apply.',
    title: 'The Rusted Seal',
    skill: 'Metadata filtering',
    description:
      'The hearing concerns the east bank today. Check the place and status on each order before it reaches the court.',
    requires: [49],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Recognize when the available evidence is too weak to support an answer.',
    title: 'The Empty Shelf',
    skill: 'Abstention',
    description:
      'The keeper wants a ruling. Decide when the local records settle the question and when the court needs more evidence.',
    requires: [50],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Check whether a cited record supports the exact claim being made.',
    title: 'The Stolen Citation',
    skill: 'Citation entailment',
    description:
      'The dock and the quay show different times. Use the bell both crews heard to check what the logs prove about Mara’s crossing.',
    requires: [51],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Join evidence from several sources and keep the link between each step.',
    title: 'The Divided Decree',
    skill: 'Multi-hop retrieval',
    description:
      'The archive uses an old place name. Follow the landmarks to connect the earlier record to the district on today’s map.',
    requires: [52],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Check whether a search system has picked up a change in its sources.',
    title: 'The Rebuilt Shelf',
    skill: 'Index freshness',
    description:
      'The law changed, but the archive still points to an old copy. Restore the links that let a reader find the current version.',
    requires: [53],
    realm: 10,
    boss: false,
  },
  {
    objective: 'Distinguish independent witnesses from different versions of the same account.',
    title: 'The Narrow Passage',
    skill: 'Evidence diversity',
    description:
      'Six reports have reached the court. Trace who saw the event firsthand so a story copied several times gets only one vote.',
    requires: [54],
    realm: 10,
    boss: false,
  },
  {
    objective:
      'Find out whether a mistake happened during the search or when the model used the result.',
    title: 'The Split Verdict',
    skill: 'Retrieval diagnostics',
    description:
      'The oracle gave a wrong answer. Work out how the clerk should respond when a record is missing or the oracle misreads it.',
    requires: [55],
    realm: 10,
    boss: false,
  },
  {
    objective:
      'Combine a place name, a current rule and a witness record into a claim someone else can verify.',
    title: 'The Archivist of Echoes',
    skill: 'RAG capstone',
    description:
      'Old Reed has a new name and new boundaries. Match the maps, check which charter still applies and follow the evidence to the landing.',
    requires: [56, 57],
    realm: 10,
    boss: true,
  },
  {
    objective:
      'Break the wait for the first word into time in line and time spent preparing the answer.',
    title: 'The Last Lantern',
    skill: 'Time to first token',
    description:
      'The log makes it look as if the reply arrived before the question. Line up the recordings to find where the waiting began.',
    requires: [11],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Use the rate of a reply to work out how long you wait between pieces of text.',
    title: 'The Slow Chant',
    skill: 'Inter-token latency',
    description:
      'The tower needs to send a 40-piece warning before the deadline. Pick a worker and a starting load that fit the coal supply.',
    requires: [11],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Balance how much work a system finishes against how long one person waits.',
    title: 'The Bundled Torches',
    skill: 'Batching',
    description:
      'The tower can handle several calls together. Find a group size that clears enough messages without making urgent callers wait too long.',
    requires: [59],
    realm: 11,
    boss: false,
  },
  {
    objective: 'See how starting a waiting request in a newly freed slot can shorten the queue.',
    title: 'The Shifting Caravan',
    skill: 'Continuous batching',
    description:
      'A short call ends while others are still running. Decide which caller gets the free seat so everyone finishes on time.',
    requires: [60],
    realm: 11,
    boss: false,
  },
  {
    objective:
      'Compare the memory saved by storing numbers less precisely with any loss in answer quality.',
    title: 'The Brass Abacus',
    skill: 'Quantization',
    description:
      'The mountain tower has little memory to spare. Find the most accurate reader that will actually fit.',
    requires: [61],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Budget memory for the model itself and the conversations it is handling.',
    title: 'The Crowded Reliquary',
    skill: 'Memory budgeting',
    description:
      'The next distress call needs room to grow. Pack the tower’s memory so there is space for the reader and its unfinished replies.',
    requires: [62],
    realm: 11,
    boss: false,
  },
  {
    objective:
      'Understand how copies of a model learn from different examples and share an update.',
    title: 'The Four Forges',
    skill: 'Data parallelism',
    description:
      'Each district taught a copy of the same mirror using different examples. Pair the gauges to bring the lessons together.',
    requires: [63],
    realm: 11,
    boss: false,
  },
  {
    objective:
      'See how several devices can share one calculation that is too large for a single device.',
    title: 'The Divided Wheel',
    skill: 'Tensor parallelism',
    description:
      'The work is too heavy for a single tower. Split the weights across two supports and check both the number used and the difference between sides.',
    requires: [64],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Find where a handoff makes one stage of a process wait for another.',
    title: 'The Relay Tower',
    skill: 'Pipeline parallelism',
    description:
      'Two workers share a stream of calls. Watch when each becomes free and choose an order that keeps the whole line moving.',
    requires: [65],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Allow for the time a new worker needs before it can answer its first request.',
    title: 'The Sleeping Furnace',
    skill: 'Cold starts',
    description:
      'A burst of calls is coming. Decide when to start a spare worker so the crew is ready without using the night reserve.',
    requires: [66],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Decide when to slow incoming work so a busy service can still respond on time.',
    title: 'The Closed Portcullis',
    skill: 'Backpressure',
    description:
      'The market has filled the queue and an emergency may arrive at any moment. Plan which calls can start now and which can wait.',
    requires: [67],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Work out the total cost of a request using separate prices for input and output.',
    title: 'The Amber Ledger',
    skill: 'Cost per request',
    description:
      'The tower charges different rates for reading and writing. Fit the warning and reply within both the time limit and the coin purse.',
    requires: [68],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Test a change on a small group before deciding whether to offer it to everyone.',
    title: 'The Canary Bell',
    skill: 'Canary deployment',
    description:
      'Before the fleet moves, one pilot will try the crossing. Collect the star and reach a marked exit on the last slide.',
    requires: [69],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Follow one request through a service to find where an outdated reply came from.',
    title: 'The Blackout Ledger',
    skill: 'Observability',
    description:
      'A caller still gets yesterday’s answer after the reader was updated. Trace the request and repair the route that supplied the old reply.',
    requires: [70],
    realm: 11,
    boss: false,
  },
  {
    objective: 'Check capacity, cost and individual deadlines together under a changing workload.',
    title: 'The Warden of Iron',
    skill: 'Serving capstone',
    description:
      'The rescue tower faces a rush of calls on limited fuel. Size the crew, adjust the queue as calls arrive and get the warning through.',
    requires: [71, 72],
    realm: 11,
    boss: true,
  },
  {
    objective: 'Find the share of alarms that pointed to real danger.',
    title: 'The False Beacon',
    skill: 'Precision',
    description:
      'The watch recorded who was stopped and who actually carried a curse. Rebuild the counts to see how many alarms were justified.',
    requires: [12],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Tell a missed danger apart from a false alarm and check how each affects people.',
    title: 'The Missing Pilgrims',
    skill: 'False negatives',
    description:
      'The watch stopped Mara by mistake and let Ren slip through. Adjust the alarm and decide where a second review will help.',
    requires: [12],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Choose a cutoff by weighing how often each error happens and how much it costs.',
    title: 'The Moving Threshold',
    skill: 'Decision thresholds',
    description:
      'Each missed danger and each false alarm costs the court something. Compare alarm settings and leave the least costly one selected.',
    requires: [74],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Check whether a confidence score matches how often an answer is right.',
    title: 'The Honest Oracle',
    skill: 'Calibration',
    description:
      'The witnesses say how sure they are. Compare those promises with their actual results and look for the closest match.',
    requires: [75],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Check results for individual groups as well as the overall average.',
    title: 'The Unequal Provinces',
    skill: 'Slice metrics',
    description:
      'The city score improved, yet some districts did worse. Divide the reviewers so each district recovers at least its earlier score.',
    requires: [76],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Protect a final test from examples the model has already seen.',
    title: 'The Sealed Ledger',
    skill: 'Test contamination',
    description:
      'Training, practice and the final exam all need voices. Assign each voice carefully so the mirror cannot rehearse its own exam.',
    requires: [77],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Compare two systems on exactly the same cases using the same standard.',
    title: 'The Twin Verdicts',
    skill: 'Paired comparison',
    description:
      'Two judges heard the same cases but disagreed. Find an example where each judge got the ruling right and the other got it wrong.',
    requires: [78],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Write a scoring rule that reflects the evidence needed for a real success.',
    title: 'The Judge’s Lantern',
    skill: 'Rubric design',
    description:
      'The court needs a fair way to score rescue reports. Decide how much a witnessed arrival, an unconfirmed launch and a rumor should count.',
    requires: [79],
    realm: 12,
    boss: false,
  },
  {
    objective:
      'Test whether presentation order affects a judgment when the evidence stays the same.',
    title: 'The Mirror Judge',
    skill: 'Judge bias',
    description:
      'The court may favor whoever speaks first. Swap the speakers and compare a hearing that changes with one that stays the same.',
    requires: [80],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Judge how much evidence sits behind a reported success rate.',
    title: 'The Thin Sample',
    skill: 'Sampling uncertainty',
    description:
      'One group reports a perfect run after only a few trials. Compare the number of cases as well as the error before trusting a result.',
    requires: [81],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Check whether the conditions a model faces have changed since it was tested.',
    title: 'The Changing River',
    skill: 'Distribution shift',
    description:
      'The mirror began missing calls during a storm. Line up the weather and performance records to see when the decline began.',
    requires: [82],
    realm: 12,
    boss: false,
  },
  {
    objective:
      'Measure both how many cases a model answers on its own and how often those answers are wrong.',
    title: 'The Unanswered Oath',
    skill: 'Selective prediction',
    description:
      'The watch can ask a person to review difficult calls. Decide how many the mirror can answer alone while staying within the error limit.',
    requires: [83],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Compare a new model with the method people already use.',
    title: 'The Broken Baseline',
    skill: 'Baseline comparison',
    description:
      'The mirror wants to replace the keeper. Score both on the same trips and include the time each one takes.',
    requires: [84],
    realm: 12,
    boss: false,
  },
  {
    objective: 'Turn a failure into a repeatable test that warns you if the mistake comes back.',
    title: 'The Watch Ledger',
    skill: 'Regression testing',
    description:
      'A launch was marked as a successful return while a passenger was still missing. Trace the mistake and check the repair.',
    requires: [85],
    realm: 12,
    boss: false,
  },
  {
    objective:
      'Plan a review process that accounts for the cost of mistakes and the people available to help.',
    title: 'The Judge of Cinders',
    skill: 'Evaluation capstone',
    description:
      'The winter court has limited time to hear appeals. Weigh both kinds of alarm error, choose who needs review and fit the work into the watch.',
    requires: [86, 87],
    realm: 12,
    boss: true,
  },
  {
    objective: 'Separate information a system can read from instructions it is allowed to follow.',
    title: 'The Wax Boundary',
    skill: 'Trust boundaries',
    description:
      'The weather desk and the treasury share a set of mirrors. Guide each beam to its own destination without mixing reports and orders.',
    requires: [13],
    realm: 13,
    boss: false,
  },
  {
    objective:
      'Limit the records a reader can retrieve to those the person asking is allowed to see.',
    title: 'The Sealed Archive',
    skill: 'Access-controlled retrieval',
    description:
      'The east packet contains two private names. Hide them while keeping the code the crew needs clear enough to read.',
    requires: [13],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Limit how far one permission can reach if a tool makes a mistake.',
    title: 'The Narrow Mandate',
    skill: 'Scoped credentials',
    description:
      'Water is spreading beyond the district. Place two barriers and check every path it could take to the houses you need to protect.',
    requires: [89],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Check whether permission is still valid at the time of each action.',
    title: 'The Fading Writ',
    skill: 'Credential lifetime',
    description:
      'A courier has a pass that lasts only a few beats. Plan the trip to the east tally and decide whether the return needs a renewal.',
    requires: [90],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Tie a person’s approval to the exact action they reviewed.',
    title: 'The Double Seal',
    skill: 'Human approval',
    description:
      'The pilot changed the dispatch after someone signed it. Rebuild the signed details and decide what needs a fresh review.',
    requires: [91],
    realm: 13,
    boss: false,
  },
  {
    objective:
      'Check both the shape of a request and whether it makes sense for the person making it.',
    title: 'The Iron Stencil',
    skill: 'Schema validation',
    description:
      'Boat 7 has a valid permit for the wrong family. Cut a replacement key and check every pin against an approved pattern.',
    requires: [92],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Work out which details are necessary for a task and leave out the rest.',
    title: 'The Nameless Ledger',
    skill: 'Data minimization',
    description:
      'Two lists use the same household codes. Count who came home without copying anyone’s address.',
    requires: [93],
    realm: 13,
    boss: false,
  },
  {
    objective:
      'Keep enough information to check a decision later without saving private material unnecessarily.',
    title: 'The Watching Scribe',
    skill: 'Audit trails',
    description:
      'The steward needs proof of a decision, yet the family’s letter is private. Choose what belongs in the record and who keeps the receipt.',
    requires: [94],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Limit which resources a task can use so a failure stays contained.',
    title: 'The Closed Workshop',
    skill: 'Sandboxing',
    description:
      'One failing desk is disrupting the rest of the archive. Reroute the work so the other readers can keep going.',
    requires: [95],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Handle a missing reply without accidentally repeating the action.',
    title: 'The Repeated Toll',
    skill: 'Idempotency',
    description:
      'A payment was sent but the receipt never arrived. Recover the original call so the clerk can check it without paying twice.',
    requires: [96],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Set limits on the work a tool can do and the resources it can spend.',
    title: 'The Keeper’s Budget',
    skill: 'Resource limits',
    description:
      'A flare could fail during the rush. Keep a spare ready while meeting the limits on the queue, the final wait and the coal supply.',
    requires: [97],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Keep private credentials out of prompts and public records.',
    title: 'The Hidden Testament',
    skill: 'Secret handling',
    description:
      'The oracle, the steward and the public each need different parts of a message. Decide what belongs with each of them.',
    requires: [98],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Contain a lost permission and verify that unaffected work can continue.',
    title: 'The Revoked Key',
    skill: 'Incident containment',
    description:
      'The clerk lost a pass that opens several doors. Cut off its access while keeping unrelated doors working.',
    requires: [99],
    realm: 13,
    boss: false,
  },
  {
    objective: 'Check whose records a request concerns before sharing a saved answer.',
    title: 'The Returning Pilgrim',
    skill: 'Tenant isolation',
    description:
      'The same question can refer to two different families. Build a rule for public times or private hearings and try it against every case.',
    requires: [100],
    realm: 13,
    boss: false,
  },
  {
    objective:
      'Combine evidence, permission and an independent check before an automated system closes a case.',
    title: 'The Sentinel of Glass',
    skill: 'Agent security capstone',
    description:
      'The Sentinel wants to close a rescue with no proof of return. Find the missing evidence, check who may act and follow the case to the landing.',
    requires: [101, 102],
    realm: 13,
    boss: true,
  },
];
