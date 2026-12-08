import Card from './Card.jsx';

export default function Section({ section, view, byFrame }) {
  const { id, title, items, bad, review } = section;
  return (
    <section id={id} className="group" aria-labelledby={`${id}-h`}>
      <div className="group-head">
        <h2 id={`${id}-h`}>{title}</h2>
        <span className="muted">{items.length} images · {bad} mismatch{review > 0 && ` · ${review} review`}</span>
      </div>
      <div className="grid">
        {items.map((it) => (
          <Card key={`${it.size}-${it.f}`} item={it} view={view} byFrame={byFrame} />
        ))}
      </div>
    </section>
  );
}
