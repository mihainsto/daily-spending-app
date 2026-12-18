import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

export function Group({ header, footer, children }: { header?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="group">
      {header ? <div className="group-header">{header}</div> : null}
      <div className="group-body">{children}</div>
      {footer ? <div className="group-footer">{footer}</div> : null}
    </section>
  );
}

interface RowProps {
  icon?: ReactNode;
  label: ReactNode;
  detail?: ReactNode;
  value?: ReactNode;
  chevron?: boolean;
  destructive?: boolean;
  accent?: boolean;
  onClick?: () => void;
  children?: ReactNode;
}

export function Row({ icon, label, detail, value, chevron, destructive, accent, onClick, children }: RowProps) {
  const cls = `row${onClick ? ' is-button' : ''}${destructive ? ' is-destructive' : ''}${accent ? ' is-accent' : ''}`;
  const inner = (
    <>
      {icon ? <span className="row-icon">{icon}</span> : null}
      <span className="row-main">
        <span className="row-text">
          <span className="row-label">{label}</span>
          {detail ? <span className="row-detail">{detail}</span> : null}
        </span>
        {value !== undefined ? <span className="row-value">{value}</span> : null}
        {children}
        {chevron ? <ChevronRight className="row-chevron" size={18} strokeWidth={2.4} aria-hidden /> : null}
      </span>
    </>
  );
  return onClick ? (
    <button type="button" className={cls} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
