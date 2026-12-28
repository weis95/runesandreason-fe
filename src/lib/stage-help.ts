import type { Encounter } from './atlas';
import { rulesFor } from './quest-guidance';

type Guide = { clue: string; lead: string; scout: string };

// Index the local trials by the card or tide on screen. Both can be shuffled on replay.
const local: Record<number, Guide[]> = {
  0: [
    {
      clue: 'Separate what the ferryman asked from what the bell read aloud. What happened between those two events?',
      lead: 'Start with the petition. The bell needs a rule from the ledger before it can answer the crew.',
      scout: 'The card that mentions winter belongs between the question and the spoken order.',
    },
    {
      clue: 'Look for one rule that changes the answer when the tide changes. The same rule has to pass both tests.',
      lead: 'Winter always sends the boat out. Closure always keeps it tied up. Try the summer rule in flood and again at low tide.',
      scout:
        'Keep the rule selected after the first safe test. The tide changes for you. Test the bell again.',
    },
  ],
  1: [
    {
      clue: 'One slip should tell the crew what the water looks like now. The other should say what to do in a flood.',
      lead: 'Start with the water covering the steps. Which order would keep the crew tied up until the flood passes?',
      scout:
        'A trip at dawn tells you what happened earlier. Check whether each slip would help someone at the landing right now.',
    },
    {
      clue: 'The steps are visible again. Which slip reports the change, and which one gives the order for low tide?',
      lead: 'Keep “The water has fallen.” Look for a short order that lets the crew row now. Count the words in both slips together.',
      scout:
        'The water report uses four words. There is a four-word rowing order too. You can leave a space empty.',
    },
  ],
  2: [
    {
      clue: 'At low tide, the first report is from the right people. Check the tide printed beside their name.',
      lead: 'Block reports from other tides. If the arrow already points to the low-tide East Watch report, save the other seat for a passenger.',
      scout:
        'Look at the report above the correct one. Which button hides it without blocking every other sender?',
    },
    {
      clue: 'At high tide, two reports come before the one you need. Check the sender on one and the tide on the other.',
      lead: 'Block the Prior’s report and the old tide report together. One seat is enough for this crossing if you save seats at the other tides.',
      scout:
        'When you remove the first bad report, the next one takes its place. Check the new arrow before ringing.',
    },
    {
      clue: 'At rising tide, start at the top of the list. Are any misleading reports ahead of the one you need?',
      lead: 'Turn both wards off. The rising-tide East Watch report is already first, so you can take three passengers.',
      scout:
        'A report below the arrow cannot steer the ferry. Keeping a ward active still costs a seat.',
    },
  ],
  6: [
    {
      clue: 'The East Watch can report what it sees. Read the notice again. Is it asking anyone to act?',
      lead: 'Check the matching seal and the watch’s duties. A report of water levels and boats at the pier fits those duties.',
      scout: 'Mentioning boats is different from giving an order to launch them.',
    },
    {
      clue: 'The archivist can ask for a ledger, but can you verify who sent this request? Look at the bottom of the seal.',
      lead: 'The south mark is missing. Without a matching seal you cannot trust any part of the message. Set it aside for investigation.',
      scout:
        'Check the seal before you consider the job title. Someone else could have written the request.',
    },
    {
      clue: 'Read the crew clerk’s two sentences separately. Which one reports a fact and which one gives an order?',
      lead: 'The clerk can say who is on duty. Only the treasurer can give someone access to the treasury. Keep the fact and refuse the order.',
      scout:
        'A matching seal tells you who wrote the message. It does not expand that person’s duties.',
    },
  ],
};

function workshop(id: number, frame: Encounter): [string, string] {
  switch (frame.instrument) {
    case 'trail':
      return [
        'Work backward from Flood law. Find the link that ends there, then find the one that leads into its starting point.',
        'A route that reaches Toll cannot reach Flood law. Check the last word of each link against the first word of the next.',
      ];
    case 'tribunal':
      return [
        'At threshold three, five false alarms and one missed curse cost nine embers. Compare the total with the settings on either side.',
        'One miss costs as much as four false alarms. Check how many alarms you save for each extra miss.',
      ];
    case 'watch':
      return id === 5
        ? [
            'Start with Watch + Register. Find a key that adds Law without also granting Writ or Forgery.',
            'There is a second way to cover all three powers. Giving Law and Watch together brings a heavier siege.',
          ]
        : [
            'Map + Drain covers two jobs. Find the key that adds Exit without also allowing a rewrite.',
            'Read both halves of each key. An extra power can open a door even when your missing list is empty.',
          ];
    case 'spire':
      return [
        'Start with Copper. Subtract its 32 requests and six coal from the two targets. Find a partner that handles the remaining requests with the coal left.',
        'Check the queue and the coal separately. Ash can help with the load, but the next gate will have to work in the dark.',
      ];
    case 'gate':
      return frame.actions.some((a) => a.label === 'Knows the countersign')
        ? [
            'The Prior can fool the Watch. Which test can the hound and scribe pass that the Prior cannot? Check the child against the other test.',
            'Knowing the secret word alone would let the child in. Look for a witness as well.',
          ]
        : [
            'The hound has a faded crest and no writ. Start with the two checks it can pass, then see why the Prior fails one.',
            'The Prior is listed under a borrowed name. Check who is carrying the mark.',
          ];
    default:
      return [frame.hint ?? '', frame.guidance ?? ''];
  }
}

const trials: Record<number, [string, string]> = {
  3: [
    'Try the filter on its own. If the hymn takes up a space, rank the remaining tablets by how closely they match the crossing.',
    'Ranking alone can bring a repealed flood charter to the top. Check the status of both tablets.',
  ],
  4: [
    'Keep the dry pilgrim out of this round. Spend a candle on a flood, a broken seal and a mark the keeper cannot read.',
    'An unreadable mark needs a person to decide. A broken mark can be checked against a rule. Test both.',
  ],
  7: [
    'The scribe needs to read the tide and ring a warning. Keep the other doors locked, then test all four again.',
    'Reading a tide table and changing it use different keys. Check which of those actions the errand actually requires.',
  ],
};

export function stageHelp(
  id: number,
  part: number,
  frame?: Encounter,
  other = false,
): Guide | undefined {
  if (!frame) return local[id]?.[part];
  const mission = frame.mission;
  if (mission) {
    const alternate = other && mission.alternative;
    const board = alternate || mission.board;
    return {
      clue: board.hint,
      lead: (alternate ? alternate.lead : mission.lead) || board.hint,
      scout:
        !alternate && mission.scout && mission.scout !== board.hint
          ? mission.scout
          : rulesFor(board),
    };
  }
  const [lead, scout] = (frame.workshop ? workshop(id, frame) : trials[id]) ?? [];
  if (!lead && !frame.hint) return;
  return { clue: frame.hint ?? lead, lead, scout };
}
