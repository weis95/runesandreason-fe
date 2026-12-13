import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { QuestGame } from './quest-game';

const marks = [
  'The bell answered, “Row.”',
  'The petition asks, “May we cross?”',
  'The ledger reads, “In winter, cross at any tide.”',
];
function card(id: number) {
  return screen.getByRole('button', { name: marks[id] });
}
function slot(i: number) {
  return screen.getByRole('button', { name: new RegExp('^Choose slot ' + i + ':') });
}
function drop(id: string, i: number) {
  const dataTransfer = {
    types: ['application/x-laerred-relic'],
    getData: vi.fn(() => id),
    setData: vi.fn(),
  };
  fireEvent.dragStart(card(Number(id) || 0), { dataTransfer });
  fireEvent.dragOver(slot(i).parentElement!, { dataTransfer });
  fireEvent.drop(slot(i).parentElement!, { dataTransfer });
  return dataTransfer;
}

it('supports desktop card drops, replacement, and submission in slot order', () => {
  const finish = vi.fn();
  const onMistake = vi.fn();
  render(<QuestGame id={0} busy={false} finish={finish} onMistake={onMistake} />);
  const transfer = drop('1', 1);
  expect(transfer.setData).toHaveBeenCalledWith('application/x-laerred-relic', '1');
  drop('2', 2);
  drop('0', 3);
  expect(slot(1)).toHaveTextContent(marks[1]);
  expect(slot(2)).toHaveTextContent(marks[2]);
  expect(slot(3)).toHaveTextContent(marks[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Seal the sequence' }));
  expect(finish).toHaveBeenCalledWith([1, 2, 0]);
  drop('0', 1);
  expect(slot(1)).toHaveTextContent(marks[0]);
  expect(onMistake).not.toHaveBeenCalled();
});

it('supports correct click placement and allows editing a trace before grading', () => {
  const finish = vi.fn();
  const onMistake = vi.fn();
  render(<QuestGame id={0} busy={false} finish={finish} onMistake={onMistake} />);
  fireEvent.click(card(1));
  fireEvent.click(card(2));
  fireEvent.click(card(0));
  fireEvent.click(screen.getByRole('button', { name: 'Seal the sequence' }));
  expect(finish).toHaveBeenCalledWith([1, 2, 0]);
  expect(onMistake).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Move slot 2 earlier' }));
  expect(slot(1)).toHaveTextContent(marks[2]);
  expect(onMistake).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Remove card from slot 2' }));
  expect(screen.getByRole('button', { name: 'Seal the sequence' })).toBeDisabled();
});

it('grades draft cards only on submission and penalizes irrelevant context selection', () => {
  const onMistake = vi.fn();
  const { rerender } = render(
    <QuestGame id={0} busy={false} finish={vi.fn()} onMistake={onMistake} />,
  );
  fireEvent.click(card(0));
  expect(onMistake).not.toHaveBeenCalled();
  expect(slot(1)).toHaveTextContent(marks[0]);
  onMistake.mockClear();
  rerender(<QuestGame id={1} busy={false} finish={vi.fn()} onMistake={onMistake} />);
  fireEvent.click(screen.getByRole('button', { name: 'Seven bells ring beneath the lake.' }));
  expect(onMistake).toHaveBeenCalledOnce();
});

it('penalizes the first incorrect ferry prediction', () => {
  const onMistake = vi.fn();
  render(<QuestGame id={2} busy={false} finish={vi.fn()} onMistake={onMistake} />);
  fireEvent.click(screen.getByRole('button', { name: 'Stay moored' }));
  expect(onMistake).toHaveBeenCalledOnce();
});

it('ignores invalid drops and prevents drag changes while a submission is busy', () => {
  const finish = vi.fn();
  const { rerender } = render(<QuestGame id={0} busy={false} finish={finish} />);
  drop('invalid', 1);
  expect(slot(1)).toHaveTextContent('Drop or place a card here');
  rerender(<QuestGame id={0} busy={true} finish={finish} />);
  drop('1', 1);
  expect(slot(1)).toHaveTextContent('Drop or place a card here');
  expect(card(1)).toHaveAttribute('draggable', 'false');
  expect(screen.getByRole('button', { name: 'Seal the sequence' })).toBeDisabled();
});

it('places cards with a touch drag without also triggering a click removal', () => {
  render(<QuestGame id={0} busy={false} finish={vi.fn()} />);
  const source = card(1);
  source.setPointerCapture = vi.fn();
  const original = Object.getOwnPropertyDescriptor(document, 'elementFromPoint');
  Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => slot(1) });
  function pointer(type: string, x: number, y: number) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperties(event, {
      pointerType: { value: 'touch' },
      pointerId: { value: 1 },
      clientX: { value: x },
      clientY: { value: y },
    });
    fireEvent(source, event);
  }
  try {
    pointer('pointerdown', 10, 10);
    pointer('pointermove', 100, 100);
    pointer('pointerup', 100, 100);
    fireEvent.click(source);
    expect(slot(1)).toHaveTextContent(marks[1]);
    expect(source.setPointerCapture).toHaveBeenCalledWith(1);
  } finally {
    if (original) Object.defineProperty(document, 'elementFromPoint', original);
    else Reflect.deleteProperty(document, 'elementFromPoint');
  }
});

it('resets local controls when changing quests', () => {
  const finish = vi.fn();
  const { rerender } = render(<QuestGame id={0} busy={false} finish={finish} />);
  fireEvent.click(card(1));
  rerender(<QuestGame id={1} busy={false} finish={finish} />);
  rerender(<QuestGame id={0} busy={false} finish={finish} />);
  expect(slot(1)).toHaveTextContent('Drop or place a card here');
});

it('places the changed ferry outcome and next step before the repeated prediction choices', () => {
  render(<QuestGame id={2} busy={false} finish={vi.fn()} />);
  const rows = screen.getByRole('button', { name: 'Push off' });
  fireEvent.click(rows);
  const progress = screen.getByRole('status');
  expect(progress).toHaveTextContent('1/2 flood trials witnessed');
  expect(progress).toHaveTextContent('Switch ledgers');
  expect(progress.compareDocumentPosition(rows) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Winter law/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Stay moored' }));
  expect(progress).toHaveTextContent('2/2 flood trials witnessed');
  expect(screen.getByRole('button', { name: 'Record both crossings' })).toBeEnabled();
});
