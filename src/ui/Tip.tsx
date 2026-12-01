import type { ReactNode } from "react";

/** Tooltip für jeden Wert (Spec 4). Erscheint bei Hover und Tastaturfokus. */
export function Tip({ tip, children, className }: { tip: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={`tip ${className ?? ""}`} tabIndex={0}>
      {children}
      <span className="tip-box" role="tooltip">
        {tip}
      </span>
    </span>
  );
}
