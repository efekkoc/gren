"use client";
import { useEffect, useRef } from "react";
export default function Sheet({ onClose, closeLabel, label, children, wide, onKeyDown }: { onClose: () => void; closeLabel: string; label: string; children: React.ReactNode; wide?: boolean; onKeyDown?: React.KeyboardEventHandler }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.focus(); return () => d.close(); }, []);
  return (
    <dialog ref={ref} tabIndex={-1} onKeyDown={onKeyDown} className={wide ? "sheet wide" : "sheet"} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet-in"><button className="x" onClick={onClose} aria-label={closeLabel}>×</button>{children}</div>
    </dialog>
  );
}
