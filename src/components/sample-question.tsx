'use client';
import { useState } from 'react';
export function SampleQuestion({
  sample,
}: {
  sample: {
    question: string;
    options: string[];
    answer: number;
    hint: string;
    feedback: string[];
    explanation: string;
  };
}) {
  const [choice, choose] = useState<number | null>(null);
  return (
    <section className="guild-riddle">
      <h2>Try a guild riddle</h2>
      <p>{sample.question}</p>
      <div className="relics">
        {sample.options.map((label, i) => (
          <button type="button" key={label} aria-pressed={i === choice} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite">
        {choice !== null && (
          <p className={choice === sample.answer ? 'riddle-solved' : 'riddle-hint'}>
            <strong>
              {choice === sample.answer ? 'Rune deciphered' : 'A clue for your next attempt'}
            </strong>
            {choice === sample.answer
              ? sample.explanation
              : sample.feedback[choice] + ' ' + sample.hint}
          </p>
        )}
      </div>
    </section>
  );
}
