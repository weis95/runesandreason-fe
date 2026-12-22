import type { Incident } from './incident';
import type { Puzzle } from './puzzle';

// Public mechanics only. These examples explain the controls without using a solution or a hint.
const rules: Record<Puzzle['mode'], string> = {
  cross:
    'Count your first step as odd, your second as even. Pick up the star on the way. Enter the letter on your very last step.',
  ice: 'One slide counts as one move, however far you travel. Passing over the star collects it. Save the exit for your last slide.',
  pour: 'You cannot stop a pour halfway. Pouring from a full jug into a smaller empty one leaves the difference behind.',
  circuit:
    'Read the lamps from left to right. A lamp hit by two levers ends where it started, even if it was already lit.',
  switch:
    'Follow a single name from the top down. At a switched pair it moves across and follows that new track for the rest of the journey.',
  prism:
    'Each ring supplies one letter to each word. The first letters must line up on the same ring, then the second letters, and so on.',
  signal:
    'Each column is a beat. Two crests and a gap in one column make a total of two. Shifting a whole row changes several beats at once.',
  scale:
    'Count the weights on both pans together. The second number is the difference in weight. With 7 on the left and 4 on the right, the left is heavier by 3.',
  shift:
    'A two-beat job starting at 3 uses beats 3 and 4. It ends at 5, so another job can start at 5. Jobs cannot overlap or use the barred beat.',
  census:
    'Count the marks in each row. Two marks in the same row must have at least one column between them.',
  logic:
    'Read down a single column. For example, with yes, yes, no, the first pair has two yeses and the second has one. Each pair produces one answer. Combine those two answers to get the result for that case.',
  cut: 'A cut makes a new piece. For example, two cuts make three pieces. Check that every whole piece appears in the stamp list.',
  echo: 'Reverse changes the order of the notes. A shift changes the notes themselves. Moving up from the rightmost key takes you back to the first.',
  survey:
    'Count steps across and down to each beacon separately. Two across and one down gives a distance of three. Each mark has its own set of distances.',
  veil: 'The bars hide every letter they cover, even unmarked ones. A shared square is hidden only once. Skip empty spaces when reading what remains.',
  sorter:
    'A record stops if just one of its tags is blocked. To keep a record, all its tags must be allowed through.',
  flush:
    'Updating a reader leaves old replies in place. A new read uses the saved reply if one exists. Otherwise it copies the current version from the reader on that route.',
  seating:
    'Compare the same two speakers in both orders within each row. Look for a change of winner in the first row and the same winner both times in the second.',
  silence:
    'One step subtracts a whole track from the recording. Compare the amber bars after each change. Below zero means you subtracted too much. Leave the two green calls out of your count.',
  canal:
    'Start at Boat. Read each gate from left to right. Its last word must be the first word on the next gate, all the way to the destination.',
  patrol:
    'A tent can hear several groups at once. Try counting the groups that only one of your tents hears. The tents need two different empty squares.',
  blind:
    'Training starts at the first voice. The test comes later and cannot repeat a voice. You may leave a gap between the two groups or leave voices unused at the end.',
  parallax:
    'To check what a flag changes, compare two views that differ only in that flag. Keep the question and the bank the same in both views.',
  passage:
    'Shifting a clock moves every event recorded there by the same amount. Use the shared bell to put the two clocks on the same time before reading the journey.',
  lineage:
    'If one person tells a second and the second tells a third, all three accounts belong to the first person. Follow every retelling back to its source.',
  overlay:
    'Choose one landmark to line up, then check the other two. All three have to fit under the same map settings. Marks sliding off one edge return on the opposite edge.',
  appeal:
    'Compare each district with its own earlier score. A gain in one place cannot cancel a loss elsewhere. Stay within the available staff.',
  dispatchers:
    'One worker is always on duty. An extra worker needs a flame on both the previous beat and this one. Peak is the longest queue. Match that, the final queue and the coal used.',
  drift:
    'Change speed first, then move by that speed. At speed 2, a push of −1 moves you forward one space. Check your position after two beats and your position and speed after four.',
  keyway:
    'A cut of one lowers this pin and the next pin to its right by one each. Neighboring cuts add together where they overlap.',
  shelf:
    'Read every title at least once. The shelf lists the three most recent books, oldest first. Reading a book still on the shelf counts as a hit and moves it to the end.',
  banner:
    'A move reverses a whole group in place. Reversing three flags swaps the outer two while the middle stays put.',
  quill:
    'Only the first word in each pile is available. Sending it uncovers the next word. You can switch piles between words.',
  beam: 'Trace each ray from its entrance. A mirror turns it through a right angle. Both rays use the same mirrors. Match the two exits in the order shown.',
  hold: 'Each crate falls until part of it lands. Empty spaces trapped underneath count as gaps. Match all five heights from left to right as well as the gap count.',
  trawl:
    'Each net catches the center and the four squares beside it. Read across each row. A catch shared by both nets belongs only in the Both group.',
  breakwater:
    'Water spreads up, down, left and right through every open path. Place two barriers on different open squares. Check which houses stay dry after the water spreads.',
  beads:
    'The four totals count the top row, bottom row, left column and the diagonal from top left to bottom right. Changing one square can alter several totals.',
  rubric:
    'Multiply each mark by the weight above it, then add the results across the row. A mark of −2 with a weight of 3 takes six points away.',
  pools:
    'Choose two different amounts. Both become their average. For example, 4 and 8 become 6 and 6. The total stays the same.',
  crane:
    'Read each stack from bottom to top. In AB, B moves first. A dash means an empty post. No post holds more than three cases.',
  cast: 'Match the height at the gate after beat two. The gust affects beat three. Check the landing after beat five, reading distance first and height second.',
  mosaic:
    'One turn rotates four tiles clockwise. Adjacent squares share tiles, so a later turn can move a tile that was already in place.',
};

export function rulesFor(b: Incident): string {
  switch (b.kind) {
    case 'field': {
      const f = b.field;
      if (f.device === 'work') return rules[f.puzzle.mode];
      if (f.device === 'loom')
        return f.capacities
          ? 'Route every source. Each destination can take only as many connections as it has spaces. Move an existing connection to make room.'
          : 'Connect every item on the left to a destination on the right. Several items can go to the same place. To change one, select its starting point again.';
      if (f.device === 'dial')
        return 'The two settings work together. Check both readings after each change. Each must be at or below its own limit at the same time.';
      if (f.device === 'wake')
        return 'Your stops form a route in the order you visit them. To change an earlier stop, select it again and rebuild from there.';
      return f.press
        ? 'Load the pieces in numbered order. To swap two pieces, select one in the press and then select the other.'
        : 'Inspect the records first. Looking costs nothing. Pin only the records the task asks for, in the order it gives.';
    }
    case 'ward':
      return 'A person gets through only if both chosen checks pass. A tick means the decision was right, even when the person was held. Look for a rule that fits every case.';
    case 'hearing':
      return 'A score equal to the threshold rings the alarm. Add the cost of all missed cases and false alarms. The last threshold you try is the one you keep.';
    case 'dispatch':
      return 'A deadline is the last beat a job can finish. A worker finishing at beat four can start another job at four. Plan the order, then run the clock to the end.';
    case 'sort':
      return 'Pick a card and send it to a tray. The next card without a tray becomes active. Choose a filed card again to move it.';
    case 'mask':
      return 'Select only the parts that should remain visible. You can pick them in any order. Tap a selected part again to remove it.';
    case 'sequence':
      return 'Choose the steps in the order they should happen. Select a step again to take it out of the sequence.';
    case 'carve':
      return 'Each piece adds its letters to the end. Match the entire inscription within the spaces shown. Check where each piece ends and the next begins.';
    case 'evidence':
      return 'Open a record to read it. Pinning adds it to your case. To replace a record, open it again and remove it first.';
    case 'experiment':
      return 'One test must meet both targets. For example, a test within budget still fails if it misses the other target. Change one setting at a time to see what it affects.';
    case 'compare':
      return b.demonstration?.kind === 'scroll'
        ? 'Change the position while keeping the scroll length the same. The last two runs are compared. Your last pick is the one you submit.'
        : 'Set aside runs that exceed the limit. Compare the first number on the remaining runs. Select a run again to make it your final choice.';
  }
}

export function remainingStep(b: Incident, draft: number[]): string {
  const count = draft.filter((n) => n >= 0).length;
  switch (b.kind) {
    case 'field': {
      const f = b.field;
      if (f.device === 'work') return '';
      if (f.device === 'loom')
        return count === f.from.length
          ? 'Move a connection away from the full destination.'
          : 'Connections still needed · ' + (f.from.length - count);
      if (f.device === 'dial') return 'Move a control or test the starting settings.';
      return (f.device === 'wake' ? 'Stops' : 'Records') + ' still needed · ' + (f.slots - count);
    }
    case 'compare':
      return count ? 'Try a different run to compare the two.' : 'Choose a first run to test.';
    case 'hearing':
      return count ? 'Test a second threshold to compare costs.' : 'Choose a threshold to test.';
    case 'experiment':
      return ''; // The experiment already explains the next step beside the meters.
    case 'ward':
      return count ? 'Choose a second check.' : 'Choose two checks.';
    case 'sort':
      return 'Cards left to file · ' + (b.items.length - count);
    case 'dispatch':
      return '';
    default:
      return 'Selections still needed · ' + (b.slots - count);
  }
}
