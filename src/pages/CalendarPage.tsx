import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { HabitRow } from '../components/HabitRow';
import { MonthCalendar } from '../components/MonthCalendar';
import { Empty } from '../components/ui';
import { fmt } from '../lib/dates';
import { isScheduled } from '../lib/stats';
import { useStore } from '../lib/store';

export function CalendarPage() {
  const { data, today } = useStore();
  const [selected, setSelected] = useState(today);
  const [habitId, setHabitId] = useState('all');
  const current = data.habits.some((h) => h.id === habitId) ? habitId : 'all';
  const habits = data.habits.filter((h) => current === 'all' || h.id === current);
  const list = habits.filter((h) => isScheduled(h, selected));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Календарь</h1>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="card space-y-4">
          <div>
            <label className="label" htmlFor="filter">История привычки</label>
            <select id="filter" className="input" value={current} onChange={(e) => setHabitId(e.target.value)}>
              <option value="all">Все привычки</option>
              {data.habits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </div>
          <MonthCalendar habits={habits} selected={selected} onSelect={setSelected} />
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-accent" />всё выполнено</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-accent/40" />частично</span>
            <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded border border-line bg-elev" />не выполнено / нет данных</span>
          </p>
        </section>
        <section className="card">
          <h2 className="h2 mb-3">{fmt(selected, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
          {list.length ? <ul className="space-y-2">{list.map((h) => <HabitRow key={h.id} habit={h} date={selected} />)}</ul>
            : <Empty icon={<CalendarDays />} title="Нет привычек на эту дату" text="Выберите другой день. Чтобы вести историю задним числом, измените дату начала привычки." />}
        </section>
      </div>
    </div>
  );
}
