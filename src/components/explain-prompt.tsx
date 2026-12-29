import { api } from '@/lib/atlas';
import type { ExplainVerdict, ExplainPrompt as Prompt } from '@/lib/explain';
import { dayKey } from '@/lib/omen';
import { useEffect, useId, useRef, useState } from 'react';
import './engagement.css';
import { Sigil } from './sigil';

type Props = {
  owner?: string;
  principleTotal?: number;
  canEarnEmber?: boolean;
  boss?: number;
  onPending?: (pending: boolean) => void;
  onVerdict: (verdict: ExplainVerdict) => void;
};

// A guest win or a journal review needs a question of its own. Navigating away
// unmounts this request so it cannot replace the next quest's question.
export function ReviewQuestion({ quest, ...props }: Props & { quest: number }) {
  const [prompt, setPrompt] = useState<Prompt>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    api<Prompt>('explain/' + quest)
      .then((p) => {
        if (p?.quest !== quest || p.choices?.length !== 3) throw new Error();
        if (current) setPrompt(p);
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [quest, attempt]);
  if (prompt?.quest === quest) return <ExplainPrompt {...props} prompt={prompt} />;
  if (!failed) return <p role="status">Opening the question…</p>;
  return (
    <p role="status">
      The question couldn’t load.{' '}
      <button
        className="secondary"
        onClick={() => {
          setFailed(false);
          retry(attempt + 1);
        }}
      >
        Try again
      </button>
    </p>
  );
}

export function ExplainPrompt({
  prompt,
  owner,
  canEarnEmber,
  principleTotal,
  boss,
  onVerdict,
  onPending,
}: Props & { prompt: Prompt }) {
  const [picked, pick] = useState<number>();
  const [verdict, setVerdict] = useState<ExplainVerdict>();
  const [error, setError] = useState('');
  const note = useRef<HTMLParagraphElement>(null);
  const title = useId();
  useEffect(() => {
    if (!verdict) return;
    note.current?.focus({ preventScroll: true });
    note.current?.scrollIntoView?.({ block: 'nearest' });
  }, [verdict]);
  async function choose(i: number) {
    if (picked !== undefined) return;
    pick(i);
    onPending?.(true);
    setError('');
    try {
      const result = await api<ExplainVerdict>('explain/' + prompt.quest, {
        choice: i,
        day: dayKey(),
        owner,
        boss,
      });
      setVerdict(result);
      onVerdict(result);
    } catch (e) {
      pick(undefined);
      setError((e as Error).message);
    } finally {
      onPending?.(false);
    }
  }
  const pending = picked !== undefined && !verdict;
  return (
    <section
      className="explain-prompt"
      aria-labelledby={title}
      data-battle={boss !== undefined || undefined}
    >
      <div className="reason-label">
        <Sigil name={boss !== undefined ? 'lock' : 'book'} size={16} />
        {boss !== undefined ? 'Counter the attack' : 'Why did that work?'}
        {boss === undefined && <span>Optional</span>}
      </div>
      <h3 id={title}>{prompt.question}</h3>
      {canEarnEmber && !verdict && (
        <p className="explain-stakes">Get it right on your first try to restore a spent ember.</p>
      )}
      <div
        className="explain-choices"
        role="group"
        aria-label="Possible reasons"
        aria-busy={pending}
      >
        {prompt.choices.map((text, i) => {
          const result = !verdict
            ? undefined
            : i === verdict.right
              ? 'right'
              : picked === i
                ? 'wrong'
                : '';
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== undefined}
              aria-pressed={picked === i}
              data-result={result}
              onClick={() => void choose(i)}
            >
              <span className="choice-letter" aria-hidden="true">
                {result === 'right' ? '✓' : result === 'wrong' ? '×' : 'ABC'[i]}
              </span>
              <span>
                {result && (
                  <span className="sr-only">
                    {result === 'right' ? 'Correct answer. ' : 'Your answer was incorrect. '}
                  </span>
                )}
                {text}
              </span>
            </button>
          );
        })}
      </div>
      {error && <p role="alert">{error} Choose an answer to try again.</p>}
      <div role="status">
        {pending && <p>Checking your answer…</p>}
        {verdict && (
          <p
            className="explain-verdict"
            data-right={verdict.correct || undefined}
            tabIndex={-1}
            ref={note}
          >
            <strong>{verdict.correct ? 'Exactly.' : 'Not quite.'}</strong>{' '}
            {verdict.contrast && <>{verdict.contrast} </>}
            {verdict.principle}
            {verdict.guard && (
              <span className="explain-reward">
                Shield earned. It will block one strike in this fight.
              </span>
            )}
            {verdict.ember && (
              <span className="explain-reward">Your reasoning rekindled an ember.</span>
            )}
            {verdict.learned && verdict.explained && (
              <span className="explain-progress">
                +1 principle understood
                {principleTotal && (
                  <>
                    {' '}
                    · {verdict.explained.length} of {principleTotal}
                  </>
                )}
              </span>
            )}
            {!verdict.correct && (
              <span className="explain-progress">You can practice again from the atlas.</span>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
