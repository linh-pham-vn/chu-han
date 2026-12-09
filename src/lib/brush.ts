/**
 * Brush ink for the writing pad.
 *
 * Hanzi Writer draws the learner's stroke as a thin line of fixed width. We
 * hide that line and paint our own on a canvas above it: the stroke swells
 * where the hand moves slowly, thins where it moves fast, and tapers off when
 * the finger lifts, like a brush pen. Hanzi Writer still does all the stroke
 * matching; this layer only draws.
 */

const INK = 'rgba(31, 29, 26, 0.92)';
const FADE_MS = 320;

type Pt = { x: number; y: number; t: number; w: number };

export function attachBrush(pad: HTMLElement, size: number): () => void {
  const maxW = size * 0.068;
  const minW = maxW * 0.38;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);

  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let last: Pt | null = null;
  let dir = { x: 0, y: 0 };

  const newCanvas = () => {
    const c = document.createElement('canvas');
    c.className = 'ink';
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    pad.appendChild(c);
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    g.fillStyle = INK;
    return [c, g] as const;
  };

  const dot = (x: number, y: number, r: number) => {
    ctx!.beginPath();
    ctx!.arc(x, y, Math.max(r, 0.4), 0, Math.PI * 2);
    ctx!.fill();
  };

  // Stamp circles along the segment so the width changes smoothly.
  const segment = (a: Pt, b: Pt) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(len / 0.8));
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      dot(a.x + dx * k, a.y + dy * k, (a.w + (b.w - a.w) * k) / 2);
    }
  };

  const point = (clientX: number, clientY: number) => {
    const r = pad.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top, t: performance.now() };
  };

  const start = (clientX: number, clientY: number) => {
    end();
    [canvas, ctx] = newCanvas();
    const p = point(clientX, clientY);
    // A brush touches down a little narrower than its full body.
    last = { ...p, w: maxW * 0.7 };
    dir = { x: 0, y: 0 };
    dot(last.x, last.y, last.w / 2);
  };

  const move = (clientX: number, clientY: number) => {
    if (!last || !ctx) return;
    const p = point(clientX, clientY);
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    if (dist < 0.5) return;
    const speed = dist / Math.max(p.t - last.t, 1); // px per ms
    const target = Math.max(minW, maxW - (speed / 2.2) * (maxW - minW));
    const w = last.w + (target - last.w) * 0.3;
    const next = { ...p, w };
    dir = { x: (p.x - last.x) / dist, y: (p.y - last.y) / dist };
    segment(last, next);
    last = next;
  };

  const end = () => {
    if (last && ctx && canvas) {
      // Lift-off: a short tail that narrows to a point.
      const tail = last.w * 0.9;
      const tip = { x: last.x + dir.x * tail, y: last.y + dir.y * tail, t: last.t, w: 0 };
      if (dir.x || dir.y) segment(last, tip);
      const c = canvas;
      requestAnimationFrame(() => c.classList.add('fade'));
      setTimeout(() => c.remove(), FADE_MS + 80);
    }
    canvas = null;
    ctx = null;
    last = null;
  };

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    start(e.clientX, e.clientY);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };
  const onMouseMove = (e: MouseEvent) => move(e.clientX, e.clientY);
  const onMouseUp = () => {
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    end();
  };
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) start(t.clientX, t.clientY);
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) move(t.clientX, t.clientY);
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length === 0) end();
  };

  pad.addEventListener('mousedown', onMouseDown);
  pad.addEventListener('touchstart', onTouchStart, { passive: true });
  pad.addEventListener('touchmove', onTouchMove, { passive: true });
  pad.addEventListener('touchend', onTouchEnd);
  pad.addEventListener('touchcancel', onTouchEnd);

  return () => {
    pad.removeEventListener('mousedown', onMouseDown);
    pad.removeEventListener('touchstart', onTouchStart);
    pad.removeEventListener('touchmove', onTouchMove);
    pad.removeEventListener('touchend', onTouchEnd);
    pad.removeEventListener('touchcancel', onTouchEnd);
    onMouseUp();
    pad.querySelectorAll('canvas.ink').forEach((c) => c.remove());
  };
}
