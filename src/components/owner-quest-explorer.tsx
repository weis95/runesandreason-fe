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
import { EncounterActions, EncounterBriefing, QuestDebrief } from './quest-briefing';
import { QuestGame } from './quest-game';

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
  async function act(action: 'open' | 'play' | 'answer', moves: number[] = []) {
    if (busy) return;
    setBusy(true);
    try {
      if (action === 'answer') {
        const result = await api<{ correct: boolean; message?: string }>('admin/preview', {
          id,
          action,
          moves,
        });
        setWon(result.correct);
        setMessage(
          result.message ?? freeLessons[questOrder.indexOf(id)]?.lesson ?? 'Quest complete.',
        );
      } else {
        const response = await api<Lesson>('admin/preview', { id, action, moves });
        setLesson(freeLessons[questOrder.indexOf(id)] ?? response);
        setMessage('');
      }
    } catch (issue) {
      setMessage(issue instanceof Error ? issue.message : 'Could not open quest.');
    } finally {
      setBusy(false);
    }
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
        <button className="gold" disabled={busy} onClick={() => void act('open')}>
          Play {nodes[id].title}
        </button>
      ) : (
        <>
          <h3>{nodes[id].title}</h3>
          {!won && !lesson.encounter?.phase && <p>{lesson.evidence}</p>}
          {!won && !lesson.encounter?.phase && lesson.instruction && <p>{lesson.instruction}</p>}
          {!won &&
            (lesson.encounter ? (
              <fieldset className="ritual" aria-busy={busy} aria-disabled={busy}>
                <EncounterBriefing frame={lesson.encounter} />
                <EncounterActions
                  frame={lesson.encounter}
                  onAction={(a) => void act(a.submit ? 'answer' : 'play', a.moves)}
                />
              </fieldset>
            ) : (
              <QuestGame
                id={id}
                busy={busy}
                onInteract={() => setMessage('')}
                onMistake={setMessage}
                finish={(moves) => void act('answer', moves)}
              />
            ))}
        </>
      )}
    </div>
  );
}
