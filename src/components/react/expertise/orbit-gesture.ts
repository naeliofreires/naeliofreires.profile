import { useEffect, useRef, useState } from 'react';
import type { DOMAttributes, PointerEvent, RefObject } from 'react';

type OrbitPointer = { id: number; x: number; y: number };
export type OrbitGesture = {
  pointer: OrbitPointer | null;
  parallaxX: number;
  parallaxY: number;
  yaw: number;
  pitch: number;
  dragged: boolean;
};
type PointerBindings = Pick<DOMAttributes<HTMLDivElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerLeave' | 'onPointerUp' | 'onPointerCancel'>;
type OrbitDrag = { gesture: RefObject<OrbitGesture>; bind: PointerBindings };

function updateOrbitParallax(gesture: OrbitGesture, event: PointerEvent<HTMLDivElement>): void {
  if (event.pointerType !== 'mouse') return;
  const bounds = event.currentTarget.getBoundingClientRect();
  gesture.parallaxX = 2 * ((event.clientX - bounds.left) / bounds.width) - 1;
  gesture.parallaxY = 2 * ((event.clientY - bounds.top) / bounds.height) - 1;
}

function advanceOrbitDrag(gesture: OrbitGesture, event: PointerEvent<HTMLDivElement>): void {
  const { pointer } = gesture;
  if (pointer?.id !== event.pointerId) return;
  const deltaX = event.clientX - pointer.x;
  const deltaY = event.clientY - pointer.y;
  if (!gesture.dragged && Math.hypot(deltaX, deltaY) < 4) return;
  // A vertical touch gesture belongs to the page's native scrolling surface.
  if (!gesture.dragged && event.pointerType === 'touch' && Math.abs(deltaY) > Math.abs(deltaX)) return;

  if (!gesture.dragged) event.currentTarget.setPointerCapture(event.pointerId);
  gesture.dragged = true;
  gesture.yaw += deltaX * 0.009;
  gesture.pitch = Math.max(-1.15, Math.min(1.15, gesture.pitch + deltaY * 0.009));
  gesture.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function startOrbitDrag(gesture: OrbitGesture, event: PointerEvent<HTMLDivElement>): void {
  if (!event.isPrimary || event.button !== 0) return;
  if (event.target instanceof Element && event.target.closest('button')) return;
  gesture.dragged = false;
  gesture.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function endOrbitDrag(gesture: OrbitGesture, event: PointerEvent<HTMLDivElement>): void {
  if (gesture.pointer?.id !== event.pointerId) return;
  gesture.pointer = null;
  if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
}

/** Track drag rotation without preventing vertical scrolling. Example: `const { gesture, bind } = useOrbitDrag()`. */
export function useOrbitDrag(): OrbitDrag {
  const gesture = useRef<OrbitGesture>({ pointer: null, parallaxX: 0, parallaxY: 0, yaw: 0, pitch: 0, dragged: false });
  const bind: PointerBindings = {
    onPointerDown: (event): void => startOrbitDrag(gesture.current, event),
    onPointerMove: (event): void => {
      updateOrbitParallax(gesture.current, event);
      advanceOrbitDrag(gesture.current, event);
    },
    onPointerLeave: (event): void => {
      gesture.current.parallaxX = 0;
      gesture.current.parallaxY = 0;
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) endOrbitDrag(gesture.current, event);
    },
    onPointerUp: (event): void => endOrbitDrag(gesture.current, event),
    onPointerCancel: (event): void => endOrbitDrag(gesture.current, event),
  };
  return { gesture, bind };
}

/** Track the current motion preference. Example: `const reducedMotion = useOrbitReducedMotion()`. */
export function useOrbitReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (): void => setReducedMotion(query.matches);
    query.addEventListener('change', update);
    return (): void => query.removeEventListener('change', update);
  }, []);
  return reducedMotion;
}
