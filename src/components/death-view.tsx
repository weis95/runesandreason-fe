import { useEffect, useEffectEvent, useRef, useState } from 'react';

export function DeathView({
  respawnAt,
  deaths,
  reason,
  onRespawn,
}: {
  respawnAt: number;
  deaths: number;
  reason: string;
  onRespawn: () => void;
}) {
  const [remaining, setRemaining] = useState(() =>
    Math.max(0, Math.ceil((respawnAt - Date.now()) / 1000)),
  );
  const respawned = useRef(false);
  const respawn = useEffectEvent(onRespawn);
  useEffect(() => {
    function tick() {
      const seconds = Math.max(0, Math.ceil((respawnAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0 && !respawned.current) {
        respawned.current = true;
        respawn();
      }
    }
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [respawnAt]);
  return (
    <div className="death-view">
      <div className="death-skull" aria-hidden="true" />
      <div className="overline">The archive claims another traveler</div>
      <h2 id="dialog-title" tabIndex={-1}>
        You died
      </h2>
      <p className="death-reason">{reason}</p>
      <p className="death-count">
        Deaths in this quest: <strong>{deaths}</strong>
      </p>
      <p className="death-countdown" role="timer" aria-live="off">
        Respawning in {remaining} {remaining === 1 ? 'second' : 'seconds'}
      </p>
      <p className="death-help">
        Review the explanation. Your completed quests are safe. You return to this quest with one
        health when the timer ends.
      </p>
    </div>
  );
}
