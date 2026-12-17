import { Check, ChevronRight, Flame, Sprout } from 'lucide-react';
import { ICONS, categoryName } from '../lib/catalog';
import { habitStreak, key } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Habit } from '../lib/types';

export function HabitIcon({ habit, size = 44 }: { habit: Habit; size?: number }) {
  const Icon = ICONS[habit.icon] ?? Sprout;
  return (
    <span className="grid shrink-0 place-items-center rounded-xl" style={{ width: size, height: size, color: habit.color, background: `${habit.color}22` }}>
      <Icon size={size / 2} />
    </span>
  );
}

export function HabitRow({ habit, date }: { habit: Habit; date: string }) {
  const { data, today, toggle, openDetails } = useStore();
  const done = data.done.has(key(habit.id, date));
  const streak = habitStreak(data, habit, today).current;
  return (
    <li className="flex animate-rise items-center gap-3 rounded-xl border border-line p-3 transition hover:bg-elev/60">
      <HabitIcon habit={habit} />
      <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => openDetails(habit.id)} aria-label={`Подробнее: ${habit.name}`}>
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-medium ${done ? 'text-muted line-through' : ''}`}>{habit.name}</span>
          <span className="flex items-center gap-2 text-xs text-muted">
            <span className="truncate">{categoryName(habit.category)}</span>
            <span className="flex shrink-0 items-center gap-0.5"><Flame size={12} />{streak}</span>
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-muted" />
      </button>
      <button onClick={() => toggle(habit.id, date)} aria-pressed={done}
        aria-label={done ? `Отменить отметку: ${habit.name}` : `Отметить выполненной: ${habit.name}`}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 transition active:scale-90 ${done ? 'animate-pop border-accent bg-accent text-onaccent' : 'border-line text-transparent hover:border-accent hover:text-accent'}`}>
        <Check size={20} strokeWidth={3} />
      </button>
    </li>
  );
}
