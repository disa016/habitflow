import { CalendarCheck, Flame, ListChecks, Percent, Plus, Sparkles } from 'lucide-react';
import { HabitRow } from '../components/HabitRow';
import { Empty, Ring } from '../components/ui';
import { uuid } from '../lib/backend';
import { DAY_NAMES, addDays, days, fmt, weekday } from '../lib/dates';
import { dayStat, overallStreak, scheduledOn, summary } from '../lib/stats';
import { useStore } from '../lib/store';

export function Dashboard() {
  const { user, data, today, openForm, saveHabit } = useStore();
  const list = scheduledOn(data, today), t = dayStat(data, today), streak = overallStreak(data, today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ d, ...dayStat(data, d) }));
  const hour = new Date().getHours();
  const hello = hour < 5 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
  const cards = [
    { label: 'Всего привычек', value: data.habits.length, icon: ListChecks },
    { label: 'Выполнено сегодня', value: `${Math.round(t.rate * 100)}%`, icon: Percent },
    { label: 'Текущая серия', value: days(streak.current), icon: Flame },
    { label: 'Лучшая серия', value: days(streak.best), icon: CalendarCheck },
  ];
  const examples = async () => {
    for (const [name, category, icon, color] of [['Выпить 2 литра воды', 'health', 'Droplets', '#38bdf8'], ['Тренировка 20 минут', 'sport', 'Dumbbell', '#fb923c'], ['Читать 10 страниц', 'education', 'BookOpen', '#c084fc']] as const)
      if (!(await saveHabit({ id: uuid(), name, category, icon, color, description: '', days: [0, 1, 2, 3, 4, 5, 6], startDate: today, reminder: null }))) break;
  };
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted first-letter:uppercase">{fmt(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1 className="break-words text-2xl font-bold sm:text-3xl">{hello}, {user.name}!</h1>
        </div>
        <button className="btn-primary" onClick={() => openForm()}><Plus size={18} />Новая привычка</button>
      </header>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card animate-rise transition hover:-translate-y-0.5 hover:border-accent/50">
            <c.icon size={20} className="mb-2 text-accent" />
            <p className="text-2xl font-bold">{c.value}</p>
            <p className="text-sm text-muted">{c.label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2 lg:row-span-2">
          <h2 className="h2 mb-3">Привычки на сегодня {t.total > 0 && <span className="text-muted">· {t.done}/{t.total}</span>}</h2>
          {list.length ? <ul className="space-y-2">{list.map((h) => <HabitRow key={h.id} habit={h} date={today} />)}</ul>
            : data.habits.length ? <Empty icon={<CalendarCheck />} title="Сегодня выходной" text="На этот день привычек не запланировано." />
              : <Empty icon={<Sparkles />} title="Начните с первой привычки" text="Создайте свою или добавьте три готовых примера — их можно изменить и удалить.">
                <button className="btn-primary" onClick={() => openForm()}>Создать привычку</button>
                <button className="btn-ghost" onClick={examples}>Добавить примеры</button>
              </Empty>}
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Общий прогресс</h2>
          <Ring value={summary(data, today).rate} label="за всё время" />
        </section>
        <section className="card">
          <h2 className="h2 mb-3">Последние 7 дней</h2>
          <div className="flex h-36 items-end gap-2">
            {week.map((w) => (
              <div key={w.d} className="flex h-full flex-1 flex-col items-center gap-1" title={`${w.done} из ${w.total}`}>
                <div className="flex w-full flex-1 items-end overflow-hidden rounded-md bg-elev">
                  <div className="w-full bg-accent transition-all duration-500" style={{ height: `${w.rate * 100}%` }} />
                </div>
                <span className={`text-xs ${w.d === today ? 'font-bold text-accent' : 'text-muted'}`}>{DAY_NAMES[weekday(w.d)]}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
