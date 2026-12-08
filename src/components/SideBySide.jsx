export default function SideBySide({ item }) {
  const panels = item.panels ?? [['Library', item.lib], ['PSD', item.psd]];
  return (
    <div className="sbs">
      {panels.map(([caption, src]) => (
        <figure key={caption}>
          <img src={src} width={item.w} height={item.h} loading="lazy" alt={`${caption} ${item.size} frame ${item.f}`} />
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
