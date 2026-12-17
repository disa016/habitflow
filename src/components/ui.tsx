import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onMouseDown={(e) => e.target === ref.current && onClose()}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-line bg-card p-0 text-fg backdrop:bg-black/70">
      <div className="animate-rise p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="min-w-0 break-words text-lg font-semibold">{title}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Закрыть"><X size={18} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Ring({ value, size = 168, label }: { value: number; size?: number; label: string }) {
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(value * 100)}%`}>
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-elev" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round" className="stroke-accent transition-all duration-700"
          strokeDasharray={c} strokeDashoffset={c * (1 - value)} opacity={value ? 1 : 0} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-3xl font-bold">{Math.round(value * 100)}%</span>
        <span className="text-xs text-muted">{label}</span>
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <div className="mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-accent/10 text-accent">{icon}</div>
      <p className="font-semibold">{title}</p>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {children && <div className="mt-3 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export const FieldError = ({ text }: { text?: string }) => (text ? <p role="alert" className="mt-1 text-sm text-danger">{text}</p> : null);
