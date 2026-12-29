import { chartFor, nodes, pathsOpenedBy } from './atlas';
import { runes } from './runes';
import { topicBridges } from './world-tree';

/** What finishing a quest gives the player, using only rewards the game really applies. */
export function rewardsFor(id: number) {
  const chart = chartFor(id);
  const rune = runes.find((r) => r.id === id);
  const shared = topicBridges
    .slice(6)
    .find((pair) => pair.includes(id))
    ?.find((quest) => quest !== id);
  return [
    ...(rune ? [{ label: rune.name + ' rune', detail: rune.power }] : []),
    ...pathsOpenedBy(id).map((path) => ({
      label: path.title,
      detail: 'Opens this constellation.',
    })),
    ...(shared !== undefined
      ? [{ label: 'Shared case', detail: 'Links with ' + nodes[shared].title + '.' }]
      : []),
    id === chart.boss
      ? {
          label: 'Lantern',
          detail: 'Finish without calling for help to save it for the final rescue.',
        }
      : {
          label: 'Scout',
          detail:
            'Finish without calling for help to send one toward ' + nodes[chart.boss].title + '.',
        },
  ];
}
