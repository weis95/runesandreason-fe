import { QuestRune } from './quest-rune';

export function DeathView({ id, onRetry }: { id: number; onRetry: () => void }) {
  return (
    <section className="shattered">
      <QuestRune id={id} size={54} />
      <h3>{id === 5 ? 'The Prior reclaimed the gate' : 'The bell fell silent'}</h3>
      <p>Your runes and completed quests are safe. The next attempt restores all three lives.</p>
      <button className="gold" onClick={onRetry}>
        Try again
      </button>
    </section>
  );
}
