import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';

interface Point {
  x: number;
  y: number;
}
interface Camera extends Point {
  zoom: number;
}
const home: Camera = { x: 0.5, y: 0.5, zoom: 1 };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
function bounded(view: Camera): Camera {
  const edge = 0.5 / view.zoom;
  return { ...view, x: clamp(view.x, edge, 1 - edge), y: clamp(view.y, edge, 1 - edge) };
}
function anchored(view: Camera, before: Point, after: Point, factor: number) {
  const zoom = clamp(view.zoom * factor, 1, 7);
  return bounded({
    zoom,
    x: view.x + (before.x - 0.5) / view.zoom - (after.x - 0.5) / zoom,
    y: view.y + (before.y - 0.5) / view.zoom - (after.y - 0.5) / zoom,
  });
}
function midpoint(a: Point, b: Point) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
export function useSkyCamera(viewport: RefObject<HTMLDivElement | null>, initial: Camera = home) {
  const [camera, setCamera] = useState(() => bounded(initial));
  function reset() {
    focus(home, 1);
  }
  const [animate, setAnimate] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const start = useRef<Point | null>(null);
  const dragged = useRef(false);
  function focus(point: Point, zoom: number) {
    setAnimate(true);
    setCamera(bounded({ ...point, zoom }));
  }
  function changeZoom(factor: number) {
    setAnimate(true);
    setCamera((v) => anchored(v, home, home, factor));
  }
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    function wheel(event: WheelEvent) {
      if (!el) return;
      event.preventDefault();
      const bounds = el.getBoundingClientRect();
      const pos = {
        x: (event.clientX - bounds.left) / bounds.width,
        y: (event.clientY - bounds.top) / bounds.height,
      };
      const delta =
        event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? bounds.height : 1);
      setAnimate(false);
      setCamera((v) => anchored(v, pos, pos, Math.exp(-clamp(delta, -200, 200) * 0.003)));
    }
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [viewport]);
  function down(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const pos = { x: e.clientX, y: e.clientY };
    if (!pointers.current.size) {
      start.current = pos;
      dragged.current = false;
    } else dragged.current = true;
    pointers.current.set(e.pointerId, pos);
    // Keep taps targeted at their button even if the pointer leaves the map.
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setAnimate(false);
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    const prev = active.get(e.pointerId);
    if (!prev) return;
    const pos = { x: e.clientX, y: e.clientY };
    if (
      !dragged.current &&
      start.current &&
      Math.hypot(pos.x - start.current.x, pos.y - start.current.y) < 4
    )
      return;
    dragged.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const other = [...active].find(([id]) => id !== e.pointerId)?.[1];
    const rect = e.currentTarget.getBoundingClientRect();
    const relative = (p: Point) => ({
      x: (p.x - rect.left) / rect.width,
      y: (p.y - rect.top) / rect.height,
    });
    const before = relative(other ? midpoint(prev, other) : prev);
    const after = relative(other ? midpoint(pos, other) : pos);
    const factor = other
      ? Math.hypot(pos.x - other.x, pos.y - other.y) /
        Math.max(1, Math.hypot(prev.x - other.x, prev.y - other.y))
      : 1;
    active.set(e.pointerId, pos);
    setCamera((v) => anchored(v, before, after, factor));
  }
  function end(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    const delta: Record<string, Point> = {
      ArrowLeft: { x: -0.15, y: 0 },
      ArrowRight: { x: 0.15, y: 0 },
      ArrowUp: { x: 0, y: -0.15 },
      ArrowDown: { x: 0, y: 0.15 },
    };
    if (delta[e.key]) {
      const d = delta[e.key];
      setAnimate(true);
      setCamera((v) => bounded({ ...v, x: v.x + d.x / v.zoom, y: v.y + d.y / v.zoom }));
    } else if (['+', '=', '-'].includes(e.key)) changeZoom(e.key === '-' ? 1 / 1.5 : 1.5);
    else if (e.key === 'Home') reset();
    else return;
    e.preventDefault();
  }
  return {
    camera,
    animate,
    focus,
    changeZoom,
    events: {
      onPointerDown: down,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: (e: ReactPointerEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) end(e);
      },
      onKeyDown: key,
      onClickCapture: (e: React.MouseEvent) => {
        if (dragged.current && e.detail !== 0) {
          e.stopPropagation();
          dragged.current = false;
        }
      },
    },
  };
}
