import { useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import Section from './components/Section.jsx';
import UploadPanel from './components/UploadPanel.jsx';
import { statusOf } from './status.js';

const VIEWS = ['Side by side', 'Slider', 'Difference'];
const FILTERS = ['All', 'Mismatches', 'Review', 'Matches'];
const GROUPS = ['Group by size', 'Group by frame'];

export default function App() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [view, setView] = useState(VIEWS[0]);
  const [filter, setFilter] = useState(FILTERS[0]);
  const [group, setGroup] = useState(GROUPS[0]);

  const [showUpload, setShowUpload] = useState(false);
  const blobUrls = useRef([]);

  const loadSample = () => {
    blobUrls.current.forEach(URL.revokeObjectURL);
    blobUrls.current = [];
    setError(null);
    fetch(`${import.meta.env.BASE_URL}data.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`data.json: HTTP ${r.status}`);
        return r.json();
      })
      .then(setItems)
      .catch((e) => setError(e.message));
  };
  useEffect(loadSample, []);

  const onLoad = (list, urls) => {
    blobUrls.current.forEach(URL.revokeObjectURL);
    blobUrls.current = urls;
    setItems(list);
    setShowUpload(false);
  };

  const filtered = useMemo(() => {
    if (!items) return [];
    if (filter === 'Mismatches') return items.filter((i) => statusOf(i) === 'bad');
    if (filter === 'Review') return items.filter((i) => statusOf(i) === 'review');
    if (filter === 'Matches') return items.filter((i) => statusOf(i) === 'ok');
    return items;
  }, [items, filter]);

  const byFrame = group === 'Group by frame';

  const sections = useMemo(() => {
    const map = new Map();
    for (const it of filtered) {
      const key = byFrame ? String(it.f) : it.size;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(it);
    }
    const out = [...map.entries()].map(([key, list]) => ({
      id: `${byFrame ? 'frame' : 'size'}-${key}`,
      title: byFrame ? `Frame ${key}` : key,
      items: [...list].sort((a, b) => (byFrame ? a.w * a.h - b.w * b.h : a.f - b.f)),
      bad: list.filter((i) => statusOf(i) === 'bad').length,
      review: list.filter((i) => statusOf(i) === 'review').length,
    }));
    if (byFrame) out.sort((a, b) => a.items[0].f - b.items[0].f);
    return out;
  }, [filtered, byFrame]);

  const counts = useMemo(() => {
    const n = (s) => filtered.filter((i) => statusOf(i) === s).length;
    return { bad: n('bad'), review: n('review'), good: n('ok') };
  }, [filtered]);

  return (
    <>
      <Header
        views={VIEWS} view={view} onView={setView}
        filters={FILTERS} filter={filter} onFilter={setFilter}
        groups={GROUPS} group={group} onGroup={setGroup}
        counts={counts} sections={sections}
        onUpload={() => setShowUpload((v) => !v)}
      />
      {showUpload && <UploadPanel onLoad={onLoad} onReset={() => { loadSample(); setShowUpload(false); }} onClose={() => setShowUpload(false)} />}
      <main>
        {error && <p className="state bad-text">Could not load data: {error}</p>}
        {!error && !items && <p className="state">Loading…</p>}
        {items && sections.length === 0 && <p className="state">Nothing to show for this filter.</p>}
        {sections.map((s) => (
          <Section key={s.id} section={s} view={view} byFrame={byFrame} />
        ))}
      </main>
    </>
  );
}
