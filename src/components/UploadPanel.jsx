import { useState } from 'react';

const MAX_SLOTS = 6;
const LETTERS = 'ABCDEF';
const mk = (i) => ({ label: `Set ${LETTERS[i]}`, files: [] });

export default function UploadPanel({ onLoad, onReset, onClose }) {
  const [slots, setSlots] = useState([mk(0), mk(1), mk(2)]);
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState('');

  const update = (i, patch) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const pick = (i, list) => {
    const files = [...list].filter((f) => f.type.startsWith('image/'));
    update(i, { files });
  };
  const ready = slots[0].files.length > 0 && slots.slice(1).some((s) => s.files.length > 0);

  const run = async () => {
    setMsg('');
    setBusy('Comparing…');
    try {
      const { buildItems } = await import('../compare.js');
      const used = slots.filter((s, i) => i === 0 || s.files.length > 0);
      const res = await buildItems(used, (d, n) => setBusy(`Comparing ${d}/${n}…`));
      if (res.items.length === 0) {
        setMsg('No matching names. Files need the same WxH and frame, e.g. 300x250_f1.jpg.');
      } else {
        onLoad(res.items, res.urls);
        if (res.skipped) setMsg(`${res.skipped} file(s) in ${used[0].label} had no match and were skipped.`);
      }
    } catch (e) {
      setMsg(`Failed: ${e.message}`);
    }
    setBusy(null);
  };

  return (
    <section className="upload" aria-label="Load images">
      <div className="upload-head">
        <h2>Load images</h2>
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
      <p className="muted">
        Files are matched by name (<code>WxH</code> + frame, e.g. <code>300x250_f1</code>). The first set is the
        reference; every other set is diffed against it. Nothing leaves your browser.
      </p>
      <div className="slots">
        {slots.map((s, i) => (
          <div className="slot" key={i}>
            <label className="slot-name">
              <span className="letter">{LETTERS[i]}</span>
              <input
                value={s.label}
                onChange={(e) => update(i, { label: e.target.value })}
                aria-label={`Name of set ${LETTERS[i]}`}
              />
            </label>
            <div className="slot-btns">
              <label className="btn">
                Files
                <input type="file" accept="image/*" multiple hidden onChange={(e) => pick(i, e.target.files)} />
              </label>
              <label className="btn">
                Folder
                <input type="file" webkitdirectory="" directory="" multiple hidden onChange={(e) => pick(i, e.target.files)} />
              </label>
              {i >= 2 && (
                <button type="button" className="btn" onClick={() => setSlots((x) => x.filter((_, j) => j !== i))}>
                  Remove
                </button>
              )}
            </div>
            <span className="muted">{s.files.length ? `${s.files.length} image${s.files.length > 1 ? 's' : ''}` : 'none yet'}</span>
          </div>
        ))}
        {slots.length < MAX_SLOTS && (
          <button type="button" className="btn add" onClick={() => setSlots((s) => [...s, mk(s.length)])}>
            + Add set
          </button>
        )}
      </div>
      <div className="upload-actions">
        <button type="button" className="btn primary" disabled={!ready || !!busy} onClick={run}>
          {busy || 'Compare'}
        </button>
        <button type="button" className="btn" onClick={onReset}>Back to sample data</button>
        {msg && <span className="muted" role="status">{msg}</span>}
      </div>
    </section>
  );
}
