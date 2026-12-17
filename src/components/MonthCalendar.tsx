import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DAY_NAMES, WEEK, addDays, fmt, iso, parse, weekday } from '../lib/dates';
import { dayStat } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Habit } from '../lib/types';

export function MonthCalendar({ habits, selected, onSelect }: { habits: Habit[]; selected: string; onSelect(d: string): void }) {
  const { data, today } = useStore();
  const [month, setMonth] = useState(selected.slice(0, 7));
  const first = `${month}-01`;
  const shift = (n: number) => { const d = parse(first); d.setMonth(d.getMonth() + n); setMonth(iso(d).slice(0, 7)); };
  const cells: string[] = [];
  for (let d = first; d.startsWith(month); d = addDays(d, 1)) cells.push(d);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="btn-icon" onClick={() => shift(-1)} aria-label="Предыдущий месяц"><ChevronLeft size={18} /></button>
        <p className="font-semibold first-letter:uppercase">{fmt(first, { month: 'long', year: 'numeric' })}</p>
        <button type="button" className="btn-icon" disabled={month >= today.slice(0, 7)} onClick={() => shift(1)} aria-label="Следующий месяц"><ChevronRight size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center sm:gap-1.5">
        {WEEK.map((d) => <span key={d} className="text-xs text-muted">{DAY_NAMES[d]}</span>)}
        {Array.from({ length: (weekday(first) + 6) % 7 }, (_, i) => <span key={i} />)}
        {cells.map((d) => {
          const s = dayStat(data, d, habits), future = d > today;
          // Зелёный — выполнено (насыщенность = доля), серый — не выполнено или нет данных
          const bg = s.done ? `rgb(var(--accent) / ${s.done === s.total ? 1 : 0.2 + s.rate * 0.35})` : 'rgb(var(--elev))';
          return (
            <button type="button" key={d} disabled={future} onClick={() => onSelect(d)} data-date={d}
              aria-label={`${fmt(d, { day: 'numeric', month: 'long' })}: выполнено ${s.done} из ${s.total}`} aria-pressed={d === selected}
              style={{ background: bg }}
              className={`mx-auto grid aspect-square w-full max-w-14 place-items-center rounded-lg text-sm transition hover:scale-105 disabled:opacity-30 disabled:hover:scale-100 ${s.total && s.done === s.total ? 'font-bold text-onaccent' : ''} ${d === selected ? 'ring-2 ring-fg' : d === today ? 'ring-1 ring-accent' : ''}`}>
              {parse(d).getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
