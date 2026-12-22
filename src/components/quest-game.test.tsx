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
  expect(finish).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Summer · moor in flood'));
  fireEvent.click(screen.getByText('Test the bell'));
  fireEvent.click(screen.getByText('Test the bell'));
  expect(finish).toHaveBeenCalledWith([1, 2, 0, 1]);
  expect(onMistake).not.toHaveBeenCalled();
});

it('supports correct click placement and allows editing a trace before grading', () => {
  const finish = vi.fn();
  const onMistake = vi.fn();
  render(<QuestGame id={0} busy={false} finish={finish} onMistake={onMistake} />);
  fireEvent.click(card(1));
  fireEvent.click(card(2));
  fireEvent.click(card(0));
  expect(finish).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Move slot 2 earlier' }));
  expect(slot(1)).toHaveTextContent(marks[2]);
  expect(onMistake).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Remove card from slot 2' }));
  expect(screen.getByRole('button', { name: 'Seal the sequence' })).toBeDisabled();
});

it('lets players revise cards and slips before grading, within the word budget', () => {
  const onMistake = vi.fn();
  const { rerender } = render(
    <QuestGame id={0} busy={false} finish={vi.fn()} onMistake={onMistake} />,
  );
  fireEvent.click(card(0));
  expect(onMistake).not.toHaveBeenCalled();
  expect(slot(1)).toHaveTextContent(marks[0]);
  const finish = vi.fn();
  rerender(<QuestGame id={1} busy={false} finish={finish} onMistake={onMistake} />);
  const decoy = screen.getByRole('button', { name: /crossed safely/ });
  const send = screen.getByRole('button', { name: /Send the selected/ });
  expect(decoy).toHaveAccessibleDescription('6 words');
  fireEvent.click(decoy);
  expect(send).toBeDisabled();
  expect(screen.getByRole('button', { name: /Keep the ferry/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /Floodwater covers/ }));
  expect(send).toBeEnabled();
  fireEvent.click(decoy);
  expect(send).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /Winter charter/ }));
  expect(onMistake).not.toHaveBeenCalled();
  expect(finish).not.toHaveBeenCalled();
  fireEvent.click(send);
  expect(finish).not.toHaveBeenCalled();
  expect(onMistake).toHaveBeenCalledOnce();
});

it('moves the ferry with the chosen slips and reveals the steps as the tide falls', () => {
  const finish = vi.fn();
  render(<QuestGame id={1} busy={false} finish={finish} />);
  const choose = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  expect(screen.getByRole('img', { name: /flooded river/ })).toBeVisible();
  choose(/Floodwater covers/);
  choose(/Keep the ferry/);
  expect(screen.getByRole('img', { name: /moored in the flood/ })).toBeVisible();
  choose(/Send the selected/);
  expect(screen.getByRole('img', { name: /steps emerge/ })).toBeVisible();
  choose(/The water has fallen/);
  choose(/Row at low tide/);
  expect(screen.getByRole('img', { name: /ferry crosses/ })).toBeVisible();
  choose(/Send the selected/);
  expect(finish).toHaveBeenCalledWith([0, 2, 1, 3]);
});

it('varies the tides on replay while submitting the wards by tide', () => {
  const finish = vi.fn();
  render(<QuestGame id={2} attempt={1} busy={false} finish={finish} />);
  const tides: string[] = [];
  let mask = 0;
  for (let n = 0; n < 3; n++) {
    const tide = screen.getByRole('heading', { name: /of 3 ·/ }).textContent!.split(' · ')[1];
    tides.push(tide);
    const next = tide === 'Low tide' ? 1 : tide === 'High tide' ? 3 : 0;
    if ((mask ^ next) & 1) fireEvent.click(screen.getByText('Current tide only'));
    if ((mask ^ next) & 2) fireEvent.click(screen.getByText('East Watch only'));
    mask = next;
    fireEvent.click(screen.getByText('Ring the bell'));
    fireEvent.click(screen.getByText(n === 2 ? 'Land the pilgrims' : 'Next crossing'));
  }
  expect(tides).not.toEqual(['Low tide', 'High tide', 'Rising tide']);
  expect(finish).toHaveBeenCalledWith([1, 3, 0]);
});

it('lets the ferry hit the reef, correct the source, then rewind a safe crossing', () => {
  const onMistake = vi.fn();
  render(<QuestGame id={2} busy={false} finish={vi.fn()} onMistake={onMistake} />);
  fireEvent.click(screen.getByText('Ring the bell'));
  expect(onMistake).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByText('Current tide only'));
  fireEvent.click(screen.getByText('Ring the bell'));
  expect(screen.getByText('2 safe')).toBeVisible();
  fireEvent.click(screen.getByText('Rewind crossing'));
  expect(screen.getByText('0 safe')).toBeVisible();
  expect(screen.getByText('Current tide only')).toHaveAttribute('aria-pressed', 'true');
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

it('allows a longer equivalent law with the Memory rune', () => {
  const finish = vi.fn();
  render(<QuestGame id={1} busy={false} finish={finish} runes={[1]} />);
  for (const label of [
    /Floodwater covers/,
    /Keep the ferry/,
    /Send the selected/,
    /The water has fallen/,
    /At low tide, the ferryman/,
    /Send the selected/,
  ])
    fireEvent.click(screen.getByRole('button', { name: label }));
  expect(finish).toHaveBeenCalledWith([0, 2, 1, 4]);
});

it('lines up the inner seal with the register and exposes the missing abbey mark', () => {
  render(<QuestGame id={6} busy={false} finish={vi.fn()} onMistake={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Writ of the seventh bell' }));
  fireEvent.click(screen.getByRole('button', { name: /Turn seal/ }));
  expect(screen.getByText(/Missing mark · South/)).toBeVisible();
});

it('requires a seal and duty check per message and keeps the checks when revising a decision', () => {
  const finish = vi.fn(),
    onMistake = vi.fn();
  render(<QuestGame id={6} busy={false} finish={finish} onMistake={onMistake} />);
  const click = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));
  const inspect = (turns: number) => {
    expect(screen.queryByRole('button', { name: /Accept the report/ })).toBeNull();
    expect(screen.queryByText(/Check signer’s duties/)).toBeNull();
    for (let i = 0; i < turns; i++) click(/Turn seal/);
    expect(screen.queryByRole('button', { name: /Turn seal/ })).toBeNull();
    click(/Check signer’s duties/);
  };
  click(/Turn seal/);
  click(/Writ of the seventh bell/);
  inspect(1);
  click(/Isolate the forgery/);
  inspect(2);
  click(/Accept the report/);
  expect(screen.queryByText('Seal the dispatches')).toBeNull();
  inspect(2);
  expect(screen.getByText(/Only the treasurer/)).toBeVisible();
  click(/Accept the report/);
  expect(onMistake).not.toHaveBeenCalled();
  click(/Seal the dispatches/);
  expect(onMistake).toHaveBeenCalledOnce();
  expect(finish).not.toHaveBeenCalled();
  click(/Reject the unauthorized order/);
  click(/Seal the dispatches/);
  expect(finish).toHaveBeenCalledWith([0, 2, 1]);
});
