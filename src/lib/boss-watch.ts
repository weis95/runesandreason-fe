import { chartFor } from './atlas';

// One warning per boss stage. Each describes the attack without giving the answer.
const tactics: Record<number, [string, string, string]> = {
  5: [
    'He plants a forged writ among the real orders.',
    'He floods the archive with petitions until the queue breaks the gate.',
    'He arrives under a borrowed name. One check will not stop him.',
  ],
  28: [
    'He offers a perfect score in exchange for opening the test book.',
    'He slips yesterday’s calls into the pile.',
    'He marks a launch as a rescue. A household is missing.',
  ],
  43: [
    'She splits your prohibition into stamps.',
    'She makes a word vanish from the warning.',
    'She steals NOT from your first order.',
  ],
  58: [
    'He buries a village under its old name.',
    'He slips a different copy onto the stand.',
    'His ledger counts one more person than the quay.',
  ],
  73: [
    'He takes the night shift hostage.',
    'He knocks out the tower after launch.',
    'He rings the all-clear before the last receipt arrives.',
  ],
  88: [
    'He fines a missed cry five times as heavily as a false alarm.',
    'A family turned away by the court blocks the road.',
    'He records silence as safety.',
  ],
  103: [
    'It feeds dispatches into the return book.',
    'It presents a genuine seal for a different order.',
    'It reaches for the bell before every passenger is ashore.',
  ],
};

export function bossWatch(id: number, done: number[], flares: number[], weak: number[] = []) {
  const chart = chartFor(id);
  const quests = chart.quests.map((q) => q.id).filter((quest) => quest !== chart.boss);
  const finished = quests.filter((quest) => done.includes(quest));
  const scouts = finished.filter((quest) => !flares.includes(quest));
  const target = Math.ceil(quests.length / 2);
  // The three warnings arrive after a third, two thirds and all of the quests.
  const known = Math.floor((finished.length * 3) / quests.length);
  const toNext = known >= 3 ? 0 : Math.ceil(((known + 1) * quests.length) / 3) - finished.length;
  return {
    boss: chart.boss,
    quests,
    finished,
    scouts,
    target,
    shield: scouts.length >= target,
    tactics: tactics[chart.boss],
    known,
    toNext,
    // The principle in this constellation the player has explained wrongly most often.
    // The boss aims there, so it doubles as a targeted review before the fight.
    weakSpot: weak.find((quest) => quests.includes(quest)),
  };
}
