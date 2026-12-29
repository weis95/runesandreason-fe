'use client';
import { useState } from 'react';

/** Native share sheet where available, otherwise a clipboard copy. */
export function ShareProgress({ text }: { text: string }) {
  const [done, setDone] = useState('');
  async function share() {
    const url = window.location.origin;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Rune & Reason', text, url });
        return;
      }
      await navigator.clipboard.writeText(text + ' ' + url);
      setDone('Copied. Paste it anywhere.');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setDone('Sharing is unavailable in this browser.');
    }
  }
  return (
    <div className="share-progress">
      <button type="button" className="secondary" onClick={() => void share()}>
        Share this victory
      </button>
      <span role="status">{done}</span>
    </div>
  );
}
