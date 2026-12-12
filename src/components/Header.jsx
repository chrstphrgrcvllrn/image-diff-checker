import Segmented from './Segmented.jsx';

export default function Header({
  views, view, onView, filters, filter, onFilter, groups, group, onGroup, counts, sections, onUpload,
}) {
  return (
    <header className="top">
      <div className="top-row">
        <h1>Image Diff Checker</h1>
        <button type="button" className="btn primary load" onClick={onUpload}>
          <span aria-hidden="true">⇪</span> Load images
        </button>
        <Segmented label="View" options={views} value={view} onChange={onView} />
        <Segmented label="Filter" options={filters} value={filter} onChange={onFilter} />
        <Segmented label="Group" options={groups} value={group} onChange={onGroup} />
        <span className="count" aria-live="polite">
          <b className="bad-text">{counts.bad} mismatch</b> ·{' '}
          <b className="warn-text">{counts.review} review</b> · <b className="ok-text">{counts.good} match</b>
        </span>
      </div>
      {sections.length > 0 && (
        <nav className="chips" aria-label="Jump to group">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="chip-link">
              {s.bad > 0 && <span className="dot" title="Contains a mismatch" />}
              {s.bad === 0 && s.review > 0 && <span className="dot warn" title="Needs review" />}
              {s.title}
              {s.bad > 0 && <span className="sr">(contains mismatch)</span>}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
