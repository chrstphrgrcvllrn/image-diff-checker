export default function DiffView({ item }) {
  return (
    <div>
      <div className="stack" style={{ width: item.w, aspectRatio: `${item.w} / ${item.h}` }}>
        <img src={item.psd} loading="lazy" alt="" />
        <img className="blend" src={item.lib} loading="lazy" alt={`Difference ${item.size} frame ${item.f}`} />
      </div>
      <p className="caption">Difference (black = identical)</p>
    </div>
  );
}
