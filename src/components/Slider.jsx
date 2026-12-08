import { useRef, useState } from 'react';

const clamp = (n) => Math.min(100, Math.max(0, n));

export default function Slider({ item }) {
  const [pos, setPos] = useState(50); // % of the library image that is visible
  const box = useRef(null);
  const dragging = useRef(false);

  const fromEvent = (e) => {
    const r = box.current.getBoundingClientRect();
    setPos(clamp(((e.clientX - r.left) / r.width) * 100));
  };

  const onPointerDown = (e) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    fromEvent(e);
  };
  const onPointerMove = (e) => dragging.current && fromEvent(e);
  const onPointerUp = (e) => {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') setPos((p) => clamp(p - step));
    else if (e.key === 'ArrowRight') setPos((p) => clamp(p + step));
    else if (e.key === 'Home') setPos(0);
    else if (e.key === 'End') setPos(100);
    else return;
    e.preventDefault();
  };

  return (
    <div>
      <div
        ref={box}
        className="slider"
        style={{ width: item.w, aspectRatio: `${item.w} / ${item.h}` }}
        role="slider"
        tabIndex={0}
        aria-label={`Library vs PSD split, ${item.size} frame ${item.f}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        aria-valuetext={`${Math.round(pos)}% library`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <img src={item.psd} loading="lazy" alt="" draggable={false} />
        <img
          className="top-img"
          src={item.lib}
          loading="lazy"
          alt=""
          draggable={false}
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        />
        <div className="split" style={{ left: `${pos}%` }}>
          <span className="handle" />
        </div>
      </div>
      <p className="caption">{item.libLabel ?? 'Library'} (left) · {item.psdLabel ?? 'PSD'} (right)</p>
    </div>
  );
}
