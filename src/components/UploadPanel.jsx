import { useEffect, useMemo, useRef, useState } from 'react';
import { keyOf, buildItems } from '../compare.js';

const MAX_SLOTS = 6;
const LETTERS = 'ABCDEF';
const mk = (i) => ({ label: i === 0 ? 'Reference' : `Set ${LETTERS[i]}`, files: [] });
const isImg = (f) => f.type.startsWith('image/') || /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(f.name);
const fid = (f) => `${f.name}:${f.size}:${f.lastModified}`;

// Walk dropped folders recursively (falls back to plain files where entries are unsupported).
async function filesFromDrop(dt) {
  const entries = [...(dt.items || [])].map((it) => it.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.length) return [...dt.files];
  const out = [];
  const walk = async (e) => {
    if (e.isFile) out.push(await new Promise((res, rej) => e.file(res, rej)));
    else if (e.isDirectory) {
      const r = e.createReader();
      for (;;) {
        const batch = await new Promise((res, rej) => r.readEntries(res, rej));
        if (!batch.length) break;
        for (const c of batch) await walk(c);
      }
    }
  };
  for (const e of entries) await walk(e);
  return out;
}

function Thumbs({ files }) {
  const shown = files.slice(0, 4);
  const urls = useMemo(() => shown.map((f) => URL.createObjectURL(f)), [files]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => urls.forEach(URL.revokeObjectURL), [urls]);
  return (
    <div className="thumbs" aria-hidden="true">
      {urls.map((u, i) => <img key={u} src={u} alt="" title={shown[i].name} />)}
      {files.length > shown.length && <span className="more">+{files.length - shown.length}</span>}
    </div>
  );
}

export default function UploadPanel({ onLoad, onReset, onClose }) {
  const [slots, setSlots] = useState([mk(0), mk(1)]);
  const [over, setOver] = useState(null);
  const [busy, setBusy] = useState(null); // { done, total }
  const [msg, setMsg] = useState('');
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current?.focus();
    const key = (e) => e.key === 'Escape' && !busy && onClose();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [busy, onClose]);

  const update = (i, fn) => setSlots((s) => s.map((x, j) => (j === i ? fn(x) : x)));
  const add = (i, list) => {
    const imgs = [...list].filter(isImg);
    setMsg(imgs.length < list.length ? `${list.length - imgs.length} non-image file(s) ignored.` : '');
    update(i, (s) => {
      const seen = new Set(s.files.map(fid));
      return { ...s, files: [...s.files, ...imgs.filter((f) => !seen.has(fid(f)))] };
    });
  };
  const onDrop = async (e, i) => {
    e.preventDefault();
    setOver(null);
    add(i, await filesFromDrop(e.dataTransfer));
  };

  // Live match analysis so people see problems before pressing Compare.
  const info = useMemo(() => {
    const maps = slots.map((s) => {
      const m = new Map();
      let unnamed = 0;
      for (const f of s.files) {
        const k = keyOf(f.name);
        if (k) m.set(`${k.w}x${k.h}_f${k.f}`, f.name); else unnamed++;
      }
      return { m, unnamed };
    });
    const ref = maps[0].m;
    const pairs = [...ref.keys()].filter((k) => maps.slice(1).some((x) => x.m.has(k))).length;
    return { maps, pairs, refOnly: ref.size - pairs };
  }, [slots]);

  const ready = info.pairs > 0;
  const run = async () => {
    setMsg('');
    setBusy({ done: 0, total: info.pairs });
    try {
      const used = slots.filter((s, i) => i === 0 || s.files.length > 0);
      const res = await buildItems(used, (done, total) => setBusy({ done, total }));
      if (res.items.length === 0) setMsg('No matching names found.');
      else onLoad(res.items, res.urls);
    } catch (e) {
      setMsg(`Failed: ${e.message}`);
    }
    setBusy(null);
  };

  const hint = !slots[0].files.length
    ? 'Start by adding your reference images to set A.'
    : !slots.slice(1).some((s) => s.files.length)
      ? 'Now add the images to compare against the reference.'
      : ready
        ? `${info.pairs} pair${info.pairs > 1 ? 's' : ''} matched${info.refOnly ? ` · ${info.refOnly} reference image${info.refOnly > 1 ? 's' : ''} without a counterpart` : ''}.`
        : 'No names match yet. Files need the same size and frame, e.g. 300x250_f1.jpg.';

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <section className="dialog" role="dialog" aria-modal="true" aria-label="Load images" tabIndex={-1} ref={dialog}>
        <header className="dialog-head">
          <div>
            <h2>Load images</h2>
            <p className="muted">Drop files or folders into each set. Images are paired by <code>WxH</code> + frame (e.g. <code>300x250_f1</code>). Nothing leaves your browser.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} disabled={!!busy} aria-label="Close">✕</button>
        </header>

        <div className="slots">
          {slots.map((s, i) => {
            const n = s.files.length;
            const { unnamed } = info.maps[i];
            const unmatched = i === 0 ? 0 : [...info.maps[i].m.keys()].filter((k) => !info.maps[0].m.has(k)).length;
            return (
              <div
                key={i}
                className={`slot${over === i ? ' over' : ''}${n ? ' filled' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setOver(i); }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(null)}
                onDrop={(e) => onDrop(e, i)}
              >
                <div className="slot-top">
                  <span className="letter">{LETTERS[i]}</span>
                  <input
                    value={s.label}
                    onChange={(e) => update(i, (x) => ({ ...x, label: e.target.value }))}
                    aria-label={`Name of set ${LETTERS[i]}`}
                  />
                  {i >= 2 && (
                    <button type="button" className="icon-btn" aria-label={`Remove set ${LETTERS[i]}`}
                      onClick={() => setSlots((x) => x.filter((_, j) => j !== i))}>✕</button>
                  )}
                </div>
                {i === 0 && <span className="role">Baseline everything is compared to</span>}

                {n ? (
                  <>
                    <Thumbs files={s.files} />
                    <div className="slot-stat">
                      <strong>{n} image{n > 1 ? 's' : ''}</strong>
                      {unnamed > 0 && <span className="warn-text">{unnamed} without WxH in name</span>}
                      {unmatched > 0 && <span className="warn-text">{unmatched} unmatched</span>}
                    </div>
                  </>
                ) : (
                  <div className="drop-empty">
                    <span className="drop-icon" aria-hidden="true">⇪</span>
                    <span>Drop images or a folder here</span>
                  </div>
                )}

                <div className="slot-btns">
                  <label className="btn small">
                    {n ? 'Add files' : 'Browse files'}
                    <input type="file" accept="image/*" multiple hidden onChange={(e) => { add(i, e.target.files); e.target.value = ''; }} />
                  </label>
                  <label className="btn small">
                    Folder
                    <input type="file" webkitdirectory="" directory="" multiple hidden onChange={(e) => { add(i, e.target.files); e.target.value = ''; }} />
                  </label>
                  {n > 0 && <button type="button" className="btn small" onClick={() => update(i, (x) => ({ ...x, files: [] }))}>Clear</button>}
                </div>
              </div>
            );
          })}
          {slots.length < MAX_SLOTS && (
            <button type="button" className="slot add-slot" onClick={() => setSlots((s) => [...s, mk(s.length)])}>
              <span className="drop-icon" aria-hidden="true">+</span>
              Add another set
            </button>
          )}
        </div>

        <footer className="dialog-foot">
          <p className={`hint${ready ? ' ok' : ''}`} role="status">{msg || hint}</p>
          {busy && (
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={busy.total} aria-valuenow={busy.done}>
              <div style={{ width: `${busy.total ? (busy.done / busy.total) * 100 : 0}%` }} />
            </div>
          )}
          <div className="foot-actions">
            <button type="button" className="btn" onClick={onReset} disabled={!!busy}>Use sample data</button>
            <button type="button" className="btn primary" disabled={!ready || !!busy} onClick={run}>
              {busy ? `Comparing ${busy.done}/${busy.total}…` : ready ? `Compare ${info.pairs} pair${info.pairs > 1 ? 's' : ''}` : 'Compare'}
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
