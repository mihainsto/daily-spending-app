import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
}

let locks = 0;
function lockScroll() {
  if (locks++ === 0) document.documentElement.classList.add('scroll-locked');
}
function unlockScroll() {
  if (--locks === 0) document.documentElement.classList.remove('scroll-locked');
}

/** iOS page sheet: slides up, drag the header down (or tap outside) to dismiss. */
export function Sheet({ open, onClose, title, left, right, children }: Props) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [dragY, setDragY] = useState(0);
  const drag = useRef<{ y: number; id: number } | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      lockScroll();
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => {
        cancelAnimationFrame(r);
        unlockScroll();
      };
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), 420);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div className={`sheet-root${visible ? ' is-open' : ''}`}>
      <div className="sheet-backdrop" onClick={onClose} />
      <div
        className={`sheet${drag.current ? ' is-dragging' : ''}`}
        role="dialog"
        aria-modal="true"
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
      >
        <div
          className="sheet-header"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            drag.current = { y: e.clientY, id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (drag.current?.id === e.pointerId) setDragY(Math.max(0, e.clientY - drag.current.y));
          }}
          onPointerUp={() => {
            if (!drag.current) return;
            drag.current = null;
            if (dragY > 110) onClose();
            setDragY(0);
          }}
          onPointerCancel={() => {
            drag.current = null;
            setDragY(0);
          }}
        >
          <div className="sheet-grabber" />
          <div className="sheet-nav">
            <div className="sheet-nav-side">{left}</div>
            <div className="sheet-title">{title}</div>
            <div className="sheet-nav-side sheet-nav-right">{right}</div>
          </div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
