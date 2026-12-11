import { constellations, nodes } from './atlas';

export const topicBridges = [
  ...constellations.slice(1).map(({ root }) => [nodes[root].requires[0], root]),
  [14, 31], // Predicting the next token and causal masking.
  [36, 44], // Context budgets and passage size.
  [55, 72], // Index freshness and operational tracing.
  [71, 87], // Canary releases and regression tests.
  [82, 93], // Model judgments and independent human review.
  [15, 95], // Dataset handling and the information a model receives.
];

const tones = ['#ecd498', '#dfaa86', '#bbacdc', '#94c6c0', '#a0bdd4', '#cfb386', '#9db8a1'];
// Two tracks branch from each entry, weave around junctions, and meet at the boss.
const track = [
  [0.165, 0],
  [0.18, -0.032],
  [0.17, 0.039],
  [0.21, -0.063],
  [0.208, 0.052],
  [0.238, -0.049],
  [0.235, 0.095],
  [0.269, -0.086],
  [0.264, 0.109],
  [0.302, -0.113],
  [0.298, 0.086],
  [0.337, -0.098],
  [0.337, 0.114],
  [0.373, -0.063],
  [0.377, 0.076],
  [0.414, 0.012],
];
// Side paths turn inward at different depths in each discipline.
const inflections = [0.35, 0.62, 0.46, 0.68, 0.52, 0.4];
const directions = [-140, -83, -25, 32, 89, 150];
// Keep each gateway on the side of the atlas facing its destination.
const foundation = [
  [0.07, 0.016],
  [0.033, -0.041],
  [-0.012, -0.014],
  [0.006, -0.066],
  [-0.023, 0.058],
  [-0.057, -0.028],
  [0.017, 0.038],
  [-0.069, 0.025],
];

// Label anchors sit in the margins between the branches.
const labels = [
  [0.29, 0.49],
  [0.155, 0.125],
  [0.64, 0.08],
  [0.89, 0.2],
  [0.9, 0.82],
  [0.63, 0.92],
  [0.13, 0.83],
];
export const regions = constellations.map((chart, i) => {
  const heading = ((directions[i - 1] ?? 0) * Math.PI) / 180;
  const along = Math.cos(heading),
    across = Math.sin(heading);
  const stars = chart.quests.map(({ id }, j) => {
    let x, y;
    if (i === 0) {
      [x, y] = foundation[id];
    } else {
      const [radius, width] = track[j];
      const bend = Math.sin((j / 15) * Math.PI) * 0.035 * (i % 2 ? 1 : -1);
      const turn = Math.exp(-(((j / 15 - inflections[i - 1]) / 0.22) ** 2));
      const inward = j % 2 === i % 2 ? 1 - turn * 1.24 : 1;
      const side = width * inward * (0.85 + 0.22 * Math.cos(i)) + bend;
      x = along * radius - across * side;
      y = across * radius + along * side;
    }
    return { id, x: x + 0.5, y: y + 0.5 };
  });
  return {
    chart,
    stars,
    tone: tones[i],
    x: labels[i][0],
    y: labels[i][1],
  };
});
