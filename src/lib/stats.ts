import { addDays, weekday } from './dates';
import type { Data, Habit } from './types';

export const key = (habitId: string, date: string) => `${habitId}|${date}`;
export const isScheduled = (h: Habit, date: string) => date >= h.startDate && h.days.includes(weekday(date));
export const scheduledOn = (data: Data, date: string) => data.habits.filter((h) => isScheduled(h, date));

export function dayStat(data: Data, date: string, habits = data.habits) {
  const list = habits.filter((h) => isScheduled(h, date));
  const done = list.filter((h) => data.done.has(key(h.id, date))).length;
  return { total: list.length, done, rate: list.length ? done / list.length : 0 };
}

/** Серия по дням из расписания. Дни вне расписания пропускаются, незакрытый сегодняшний день серию не обрывает. */
function streak(start: string, today: string, state: (d: string) => boolean | null) {
  let current = 0, best = 0;
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const s = state(d);
    if (s === null) continue;
    if (s) best = Math.max(best, ++current);
    else if (d !== today) current = 0;
  }
  return { current, best };
}

export const habitStreak = (data: Data, h: Habit, today: string) =>
  streak(h.startDate, today, (d) => (isScheduled(h, d) ? data.done.has(key(h.id, d)) : null));

const earliest = (data: Data, today: string) => data.habits.reduce((m, h) => (h.startDate < m ? h.startDate : m), today);

/** Общая серия: дни, в которые выполнены все запланированные привычки. */
export const overallStreak = (data: Data, today: string) =>
  streak(earliest(data, today), today, (d) => { const s = dayStat(data, d); return s.total ? s.done === s.total : null; });

/** Выполнение за период. Сегодняшние невыполненные привычки ещё не считаются пропуском. */
export function habitRate(data: Data, h: Habit, today: string, from = h.startDate) {
  let total = 0, done = 0;
  for (let d = from > h.startDate ? from : h.startDate; d <= today; d = addDays(d, 1)) {
    if (!isScheduled(h, d)) continue;
    const ok = data.done.has(key(h.id, d));
    if (d === today && !ok) continue;
    total++; if (ok) done++;
  }
  return { total, done, missed: total - done, rate: total ? done / total : 0 };
}

export function summary(data: Data, today: string) {
  const rows = data.habits.map((h) => ({ habit: h, ...habitRate(data, h, today) }));
  const total = rows.reduce((s, r) => s + r.total, 0);
  const done = rows.reduce((s, r) => s + r.done, 0);
  const active = rows.filter((r) => r.total > 0);
  const best = [...active].sort((a, b) => b.rate - a.rate || b.done - a.done)[0];
  const worst = [...active].filter((r) => r.missed > 0).sort((a, b) => b.missed - a.missed || a.rate - b.rate)[0];
  return { total, done, rate: total ? done / total : 0, best: best && best.done > 0 ? best : undefined, worst };
}

export function achievements(data: Data, today: string) {
  const best = Math.max(0, ...data.habits.map((h) => habitStreak(data, h, today).best));
  const total = summary(data, today).done;
  let perfect = 0;
  for (let d = earliest(data, today); d <= today; d = addDays(d, 1)) { const s = dayStat(data, d); if (s.total && s.done === s.total) perfect++; }
  const cats = new Set(data.habits.map((h) => h.category)).size;
  const a = (id: string, icon: string, title: string, text: string, value: number, goal: number) =>
    ({ id, icon, title, text, value: Math.min(value, goal), goal, earned: value >= goal });
  return [
    a('first', 'Sprout', 'Первый шаг', 'Выполните привычку впервые', total, 1),
    a('s3', 'Flame', 'Разгон', 'Серия 3 дня по одной привычке', best, 3),
    a('s7', 'Zap', 'Неделя силы', 'Серия 7 дней по одной привычке', best, 7),
    a('s30', 'Trophy', 'Месяц дисциплины', 'Серия 30 дней по одной привычке', best, 30),
    a('s100', 'Crown', 'Легенда', 'Серия 100 дней по одной привычке', best, 100),
    a('t50', 'Target', 'Полсотни', '50 выполнений', total, 50),
    a('t500', 'Gem', 'Мастер', '500 выполнений', total, 500),
    a('p1', 'Star', 'Идеальный день', 'Выполните всё запланированное за день', perfect, 1),
    a('p10', 'Medal', 'Десять из десяти', '10 идеальных дней', perfect, 10),
    a('c5', 'Compass', 'Баланс', 'Привычки во всех 5 категориях', cats, 5),
  ];
}
