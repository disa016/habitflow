import { useState } from 'react';
import { ListChecks, Pencil, Plus } from 'lucide-react';
import { HabitIcon } from '../components/HabitRow';
import { Empty } from '../components/ui';
import { CATEGORIES, categoryName } from '../lib/catalog';
import { days } from '../lib/dates';
import { habitStreak } from '../lib/stats';
import { useStore } from '../lib/store';
import type { CategoryId } from '../lib/types';

export function Habits() {
  const { data, today, openForm, openDetails } = useStore();
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [q, setQ] = useState('');
  const list = data.habits.filter((h) => (cat === 'all' || h.category === cat) && h.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Привычки</h1>
        <button className="btn-primary" onClick={() => openForm()}><Plus size={18} />Новая привычка</button>
      </header>
      <input className="input" type="search" aria-label="Поиск привычек" placeholder="Поиск по названию" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        {[{ id: 'all' as const, name: 'Все' }, ...CATEGORIES].map((c) => (
          <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}
            className={`btn border ${cat === c.id ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-card hover:bg-elev'}`}>{c.name}</button>
        ))}
      </div>
      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((h) => {
            const s = habitStreak(data, h, today);
            return (
              <li key={h.id} className="card animate-rise transition hover:border-accent/50">
                <div className="flex items-center gap-3">
                  <HabitIcon habit={h} />
                  <button className="min-w-0 flex-1 text-left" onClick={() => openDetails(h.id)}>
                    <span className="block truncate font-semibold">{h.name}</span>
                    <span className="block text-xs text-muted">{categoryName(h.category)}</span>
                  </button>
                  <button className="btn-icon" onClick={() => openForm(h)} aria-label={`Редактировать: ${h.name}`}><Pencil size={16} /></button>
                </div>
                <p className="mt-3 text-sm text-muted">Серия: {days(s.current)} · лучшая: {days(s.best)}</p>
                <button className="btn-ghost mt-3 w-full" onClick={() => openDetails(h.id)}>История и заметки</button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card">
          <Empty icon={<ListChecks />} title={data.habits.length ? 'Ничего не найдено' : 'Привычек пока нет'} text={data.habits.length ? 'Измените поиск или категорию.' : 'Создайте первую привычку, чтобы начать серию.'}>
            {data.habits.length ? <button className="btn-ghost" onClick={() => { setQ(''); setCat('all'); }}>Сбросить фильтры</button> : null}
          </Empty>
        </div>
      )}
    </div>
  );
}
