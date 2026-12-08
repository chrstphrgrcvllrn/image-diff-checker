import { useState } from 'react';
import SideBySide from './SideBySide.jsx';
import Slider from './Slider.jsx';
import DiffView from './DiffView.jsx';
import { statusOf, LABEL } from '../status.js';

export default function Card({ item, view, byFrame }) {
  const [other, setOther] = useState(1);
  const multi = item.panels && item.panels.length > 2;
  const pair = multi
    ? { ...item, lib: item.panels[0][1], psd: item.panels[other][1], libLabel: item.panels[0][0], psdLabel: item.panels[other][0] }
    : item;
  const st = statusOf(item);
  const score = item.score ?? `diff ${item.diff} · ${item.px}% px`;
  const title = byFrame ? item.size : `Frame ${item.f}`;
  return (
    <article className={`card ${st}`}>
      <div className="card-head">
        <h3>{title}</h3>
        <span className="score">{score}</span>
        <span className={`tag ${st}`}>{LABEL[st]}</span>
        {item.px > 0 && <p className="note">See if just a color difference or really different.</p>}
      </div>
      {multi && view !== 'Side by side' && (
        <label className="pick muted">
          {item.panels[0][0]} vs{' '}
          <select value={other} onChange={(e) => setOther(+e.target.value)}>
            {item.panels.slice(1).map(([name], i) => (
              <option key={name + i} value={i + 1}>{name}</option>
            ))}
          </select>
        </label>
      )}
      <div className="card-body">
        {view === 'Side by side' && <SideBySide item={item} />}
        {view === 'Slider' && <Slider item={pair} />}
        {view === 'Difference' && <DiffView item={pair} />}
      </div>
    </article>
  );
}
