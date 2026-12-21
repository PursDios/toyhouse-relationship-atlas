import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Moon } from 'lucide-react';
import encrypted from '../data/afterDark.json';
import { unseal, withPrivateLayer } from '../data/afterDark';
import type { CharacterNode, GraphDataset, RelationshipEdge } from '../types/graph';
import { RelationshipIcon } from './Icons';

export function UnlockForm({ graph, onUnlock }: {
  graph: GraphDataset;
  onUnlock: (graph: GraphDataset) => void;
}) {
  const field = useRef<HTMLInputElement>(null);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = field.current;
    if (!input || busy) return;
    if (!crypto.subtle) {
      setError('Open the atlas over HTTPS to unlock.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const layer = await unseal(encrypted, input.value);
      // Dismissing the form while deriving the key cancels the unlock.
      if (field.current === input) onUnlock(withPrivateLayer(graph, layer));
    } catch {
      if (field.current !== input) return;
      setError('Couldn’t unlock. Check your password and try again.');
      setBusy(false);
      input.focus();
      input.select();
    }
  }

  return (
    <form className="night-form" onSubmit={submit} autoComplete="off">
      <div className="night-input-row">
        <div className="night-field">
          <input ref={field} id="passphrase" type={visible ? 'text' : 'password'} autoFocus
            required readOnly={busy} autoComplete="off" spellCheck={false} autoCapitalize="none" autoCorrect="off" />
          <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</button>
        </div>
        <button className="night-action" type="submit" disabled={busy} aria-label={busy ? 'Unlocking' : 'Submit password'}>
          {busy ? <LoaderCircle className="motion-safe:animate-spin" /> : <ArrowRight />}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function PrivateIndex({ characters, relationships, onInspect, onJump, onLock }: {
  characters: CharacterNode[];
  relationships: RelationshipEdge[];
  onInspect: (id: string) => void;
  onJump: (id: string) => void;
  onLock: () => void;
}) {
  const edges = relationships.filter(r => r.private);
  const lore = characters.filter(c => c.privateLore);
  const names = new Map(characters.map(c => [c.id, c.name]));
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <div className="night-index">
      <div className="night-tools">
        <h2 ref={heading} tabIndex={-1}>Private entries</h2>
        <button className="nav-btn active" onClick={onLock}><LockKeyhole /> Lock atlas</button>
      </div>
      <div className="atlas-scroll overflow-y-auto">
        {!edges.length && !lore.length && <p>No private entries yet.</p>}
        {edges.map(edge => (
          <button className="night-entry" key={edge.id} onClick={() => onInspect(edge.id)}>
            <RelationshipIcon type={edge.type} />
            <span>{edge.label}<small>{names.get(edge.source)} {edge.directed ? '→' : '&'} {names.get(edge.target)}</small></span>
            <ArrowRight />
          </button>
        ))}
        {lore.map(c => (
          <details key={c.id}>
            <summary className="night-entry">
              <Moon /><span>{c.name}<small>Private lore</small></span><ArrowRight />
            </summary>
            <p>{c.privateLore}</p>
            <button className="nav-btn" onClick={() => onJump(c.id)}>View character</button>
          </details>
        ))}
      </div>
    </div>
  );
}
