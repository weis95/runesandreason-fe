import {
  api,
  chartFor,
  constellations,
  freeLessons,
  nodes,
  questOrder,
  type Lesson,
} from '@/lib/atlas';
import { useState } from 'react';
import { CampaignPlay } from './campaign-play';
import { QuestDebrief } from './quest-briefing';

export function OwnerQuestExplorer() {
  const [id, select] = useState(0);
  const [attempt, restart] = useState(0);
  const chart = chartFor(id);
  return (
    <section className="owner-explorer">
      <h2>Explore quests</h2>
      <p>Play any quest or boss without recording learner progress.</p>
      <label>
        Constellation
        <select value={chart.root} onChange={(e) => select(Number(e.target.value))}>
          {constellations.map((c) => (
            <option key={c.root} value={c.root}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Quest
        <select value={id} onChange={(e) => select(Number(e.target.value))}>
          {chart.quests.map((q) => (
            <option key={q.id} value={q.id}>
              {nodes[q.id].title}
            </option>
          ))}
        </select>
      </label>
      <button className="secondary" onClick={() => restart((a) => a + 1)}>
        Restart quest
      </button>
      <Preview key={id + '-' + attempt} id={id} />
    </section>
  );
}

function Preview({ id }: { id: number }) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (issue) {
      setMessage(issue instanceof Error ? issue.message : 'Could not open quest.');
    } finally {
      setBusy(false);
    }
  }
  async function open() {
    const response = await api<Lesson>('admin/preview', { id, action: 'open', moves: [] });
    setLesson(freeLessons[questOrder.indexOf(id)] ?? response);
  }
  async function previewStep(moves: number[]) {
    const response = await api<Lesson>('admin/preview', { id, action: 'play', moves });
    if (!response.encounter) throw new Error('Could not load the next move.');
    return response.encounter;
  }
  async function answer(moves: number[], miss: (reason: string) => void) {
    await run(async () => {
      const result = await api<{ correct: boolean; message?: string }>('admin/preview', {
        id,
        action: 'answer',
        moves,
      });
      if (!result.correct) return miss(result.message ?? 'Try a different approach.');
      setWon(true);
      setMessage(result.message ?? lesson?.lesson ?? 'Quest complete.');
    });
  }
  return (
    <div>
      {message &&
        (won ? (
          <QuestDebrief objective={nodes[id].objective} lesson={message} />
        ) : (
          <p role="status">{message}</p>
        ))}
      {!lesson ? (
        <button className="gold" disabled={busy} onClick={() => void run(open)}>
          Play {nodes[id].title}
        </button>
      ) : (
        <>
          <h3>{nodes[id].title}</h3>
          {!won && (
            <CampaignPlay
              id={id}
              owner="owner-preview"
              done={questOrder}
              lesson={lesson}
              busy={busy}
              play={() => {}}
              fall={() => {}}
              run={run}
              previewStep={previewStep}
              answer={answer}
            />
          )}
        </>
      )}
    </div>
  );
}
