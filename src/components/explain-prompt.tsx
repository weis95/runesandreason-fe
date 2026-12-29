import { shuffle } from '@/lib/atlas';
import type { Explain } from '@/lib/explain';
import { useEffect, useRef, useState } from 'react';
import './engagement.css';

/**
 * Asks why a step worked, right after the player did it. A correct pick names the
 * principle; a wrong one shows the right reason and a one-line contrast.
 */
export function ExplainPrompt({
  explain,
  onAnswer,
}: {
  explain: Explain;
  onAnswer: (correct: boolean) => void;
}) {
  // The right answer moves between showings so position never gives it away.
  const [order] = useState(() => shuffle([0, 1, 2], false));
  const [picked, pick] = useState<number>();
  const verdict = useRef<HTMLParagraphElement>(null);
  // The chosen button becomes disabled, so keep focus on the verdict rather than the page.
  useEffect(() => {
    if (picked !== undefined) verdict.current?.focus();
  }, [picked]);
  const right = explain.choices.findIndex((c) => !c.contrast);
  const chosen = picked === undefined ? undefined : explain.choices[picked];
  return (
    <section className="explain-prompt" aria-labelledby="explain-title">
      <div className="overline">Why did that work?</div>
      <h3 id="explain-title">{explain.question}</h3>
      <div className="explain-choices" role="group" aria-label="Possible reasons">
        {order.map((i) => (
          <button
            key={i}
            type="button"
            disabled={picked !== undefined}
            aria-pressed={picked === i}
            data-result={
              picked === undefined ? undefined : i === right ? 'right' : picked === i ? 'wrong' : ''
            }
            onClick={() => {
              pick(i);
              onAnswer(i === right);
            }}
          >
            {explain.choices[i].text}
          </button>
        ))}
      </div>
      <div role="status">
        {chosen && (
          <p
            className="explain-verdict"
            data-right={!chosen.contrast || undefined}
            tabIndex={-1}
            ref={verdict}
          >
            <strong>{chosen.contrast ? 'Not quite.' : 'Exactly.'}</strong>{' '}
            {chosen.contrast ? chosen.contrast + ' ' : ''}
            {explain.principle}
          </p>
        )}
      </div>
    </section>
  );
}
