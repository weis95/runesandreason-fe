import { constellationPages } from '@/lib/constellation-pages';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SampleQuestion } from './sample-question';

it.each(constellationPages)(
  'gives a retry clue and a distinct explanation in $slug',
  ({ sample }) => {
    render(<SampleQuestion sample={sample} />);
    const buttons = screen.getAllByRole('button');
    for (const [i, button] of buttons.entries()) {
      if (i === sample.answer) continue;
      fireEvent.click(button);
      expect(sample.feedback[i]).toBeTruthy();
      expect(screen.getByRole('status')).toHaveTextContent(sample.feedback[i]);
      expect(screen.getByRole('status')).toHaveTextContent(sample.hint);
    }
    fireEvent.click(buttons[sample.answer]);
    expect(screen.getByRole('status')).toHaveTextContent(sample.explanation);
    expect(screen.getByRole('status')).not.toHaveTextContent(sample.hint);
  },
);
