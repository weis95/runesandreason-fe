import { constellations, nodes } from '@/lib/atlas';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { WorldMap } from './world-map';
const props = () => ({ selected: 0, done: [0], select: vi.fn(), begin: vi.fn() });
it('shows seven constellations together and explores a region without scrolling the page', () => {
  const p = props();
  const view = render(<WorldMap {...p} />);
  for (const realm of constellations)
    expect(screen.getByRole('button', { name: realm.title })).toBeVisible();
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  fireEvent.click(screen.getByRole('button', { name: 'The Iron Spire' }));
  expect(p.select).toHaveBeenCalledWith(11);
  view.rerender(<WorldMap {...p} selected={11} />);
  expect(screen.getByRole('button', { name: 'The Queue of Lanterns' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Enter the guildhall' }));
  expect(p.begin).toHaveBeenCalledOnce();
  expect(scroll).not.toHaveBeenCalled();
  scroll.mockRestore();
});
it('zooms, pans by keyboard, and fits the entire sky again', () => {
  render(<WorldMap {...props()} />);
  const map = screen.getByRole('region', { name: 'Constellation world map' });
  fireEvent.keyDown(screen.getByRole('region', { name: 'Constellation world map' }), { key: '+' });
  expect(map.querySelector<HTMLElement>('.celestial-plane')!.style.transform).toContain(
    'scale(1.5)',
  );
  const plane = map.querySelector<HTMLElement>('.celestial-plane')!;
  const initial = plane.style.transform;
  fireEvent.keyDown(map, { key: 'ArrowRight' });
  expect(plane.style.transform).not.toBe(initial);
  fireEvent.keyDown(map, { key: 'Home' });
  expect(plane.style.transform).toContain('scale(1)');
});
it('locates a topic across the whole sky and opens its quest inspector', () => {
  const p = props();
  render(<WorldMap {...p} />);
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'quantization' } });
  fireEvent.click(screen.getByRole('button', { name: /The Brass Abacus.*Quantization/ }));
  expect(p.select).toHaveBeenCalledWith(nodes.findIndex((n) => n.skill === 'Quantization'));
  expect(screen.getByRole('button', { name: 'The Brass Abacus' })).toBeVisible();
});
it('keeps the flat chart coordinates fixed during keyboard navigation', () => {
  render(<WorldMap {...props()} />);
  const map = screen.getByRole('region', { name: 'Constellation world map' });
  const edge = map.querySelector('line')!;
  const before = edge.getAttribute('x1');
  fireEvent.keyDown(map, { key: 'ArrowRight' });
  expect(edge.getAttribute('x1')).toBe(before);
  fireEvent.keyDown(screen.getByRole('region', { name: 'Constellation world map' }), {
    key: 'Home',
  });
  expect(edge.getAttribute('x1')).toBe(before);
});

it('keeps every quest rune on the overview over the illustrated horizon', () => {
  render(<WorldMap {...props()} />);
  const map = screen.getByRole('region', { name: 'Constellation world map' });
  expect(map.querySelectorAll('[data-quest-rune] svg')).toHaveLength(nodes.length);
  expect(map.querySelector('.ashen-horizon')).toBeInTheDocument();
  expect(map.querySelector('.sky-mist')).toBeInTheDocument();
});

it('connects every quest through lines anchored to its rune', () => {
  const { container } = render(<WorldMap {...props()} />);
  const neighbors = nodes.map(() => [] as number[]);
  for (const edge of container.querySelectorAll(
    'line[data-prerequisite], line[data-topic-bridge]',
  )) {
    const ids = (edge.getAttribute('data-prerequisite') ?? edge.getAttribute('data-topic-bridge'))!
      .split('-')
      .map(Number);
    const [a, b] = ids;
    neighbors[a].push(b);
    neighbors[b].push(a);
    ids.forEach((id, i) => {
      const rune = container.querySelector(`[data-quest-rune="${id}"]`);
      expect(rune).toHaveAttribute(
        'transform',
        `translate(${edge.getAttribute('x' + (i + 1))} ${edge.getAttribute('y' + (i + 1))})`,
      );
    });
  }
  const reached = new Set([0]);
  for (const id of reached) for (const next of neighbors[id]) reached.add(next);
  expect(reached.size).toBe(nodes.length);
});

it('engraves a different rune for every quest in the overview', () => {
  const { container } = render(<WorldMap {...props()} />);
  const carvings = Array.from(container.querySelectorAll('[data-quest-rune] svg path'), (path) =>
    path.getAttribute('d'),
  );
  expect(carvings).toHaveLength(nodes.length);
  expect(carvings.every((path) => path?.startsWith('M') && !path.includes('undefined'))).toBe(true);
  expect(new Set(carvings).size).toBe(nodes.length);
});

it('replaces overview sockets and realm labels with a single marker for the zoomed boss', () => {
  const boss = constellations.at(-1)!.boss;
  const { container } = render(<WorldMap {...props()} selected={boss} arrival={boss} />);
  expect(container.querySelector('.sky-overview-runes')).toHaveAttribute('aria-hidden', 'true');
  expect(container.querySelector('.sky-realm')).toBeDisabled();
  expect(screen.getByRole('button', { name: nodes[boss].title })).toHaveClass(
    'final-star',
    'picked',
  );
  fireEvent.keyDown(screen.getByRole('region', { name: 'Constellation world map' }), {
    key: 'Home',
  });
  expect(container.querySelectorAll('[data-quest-rune]')).toHaveLength(nodes.length);
});

it('blends overview and detail in both directions with one interactive layer', () => {
  const { container } = render(<WorldMap {...props()} />);
  const plane = container.querySelector<HTMLElement>('.celestial-plane')!;
  const opacity = () => Number(plane.style.getPropertyValue('--overview-opacity'));
  fireEvent.keyDown(screen.getByRole('region', { name: 'Constellation world map' }), { key: '+' });
  const first = opacity();
  expect(first).toBeLessThan(1);
  fireEvent.keyDown(screen.getByRole('region', { name: 'Constellation world map' }), { key: '+' });
  expect(opacity()).toBeGreaterThan(0);
  expect(opacity()).toBeLessThan(first);
  expect(container.querySelector('.sky-realm')).toBeDisabled();
  fireEvent.keyDown(screen.getByRole('region', { name: 'Constellation world map' }), { key: '-' });
  expect(opacity()).toBeCloseTo(first);
  expect(container.querySelector('.sky-star')).toBeDisabled();
});

it.each([
  [5, 8],
  [1, 9],
  [3, 10],
  [0, 11],
  [4, 12],
  [7, 13],
])('opens guild entry %i → %i only after its Atlas gateway', (gateway, root) => {
  const p = { ...props(), selected: root, done: [], member: true };
  const view = render(<WorldMap {...p} />);
  expect(screen.getByRole('button', { name: 'Quest locked' })).toBeDisabled();
  expect(screen.getByText('Gateway · ' + nodes[gateway].title)).toBeVisible();
  view.rerender(<WorldMap {...p} done={[gateway]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Begin quest' }));
  expect(p.begin).toHaveBeenCalledOnce();
});

it('restores a saved sky camera and gives an explicit destination priority', () => {
  const key = 'test.atlas.camera';
  localStorage.setItem(key, JSON.stringify({ x: 0.6, y: 0.4, zoom: 3 }));
  const first = render(<WorldMap {...props()} cameraKey={key} />);
  const plane = () =>
    screen
      .getByRole('region', { name: 'Constellation world map' })
      .querySelector<HTMLElement>('.celestial-plane')!;
  expect(plane().style.transform).toContain('scale(3)');
  first.unmount();
  render(<WorldMap {...props()} cameraKey={key} arrival={11} />);
  expect(plane().style.transform).toContain('scale(3.7)');
  localStorage.removeItem(key);
});
