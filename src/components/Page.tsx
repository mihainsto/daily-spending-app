import { useEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  title: string;
  subtitle?: ReactNode;
  accessory?: ReactNode;
  children: ReactNode;
}

/** iOS-style screen: large title that collapses into a translucent compact nav bar on scroll. */
export function Page({ title, subtitle, accessory, children }: Props) {
  const barRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const bar = barRef.current?.getBoundingClientRect();
      const t = titleRef.current?.getBoundingClientRect();
      if (bar && t) setCompact(t.bottom <= bar.bottom + 2);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    document.title = title === 'Today' ? 'Spending' : `${title} · Spending`;
  }, [title]);

  return (
    <div className="page">
      <header ref={barRef} className={`navbar${compact ? ' is-compact' : ''}`}>
        <div className="navbar-inner">
          <div className="navbar-side" />
          <div className="navbar-title" aria-hidden={!compact}>
            {title}
          </div>
          <div className="navbar-side navbar-right">{accessory}</div>
        </div>
      </header>
      <div className="large-title-wrap">
        <h1 ref={titleRef} className="large-title">
          {title}
        </h1>
        {subtitle ? <div className="large-subtitle">{subtitle}</div> : null}
      </div>
      <main className="page-content">{children}</main>
    </div>
  );
}
