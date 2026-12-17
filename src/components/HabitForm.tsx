import { useState, type FormEvent } from 'react';
import { uuid } from '../lib/backend';
import { CATEGORIES, COLORS, ICONS } from '../lib/catalog';
import { DAY_NAMES, WEEK } from '../lib/dates';
import { useStore } from '../lib/store';
import type { CategoryId, Habit } from '../lib/types';
import { FieldError, Modal } from './ui';

export function HabitForm({ habit, onClose }: { habit?: Habit; onClose(): void }) {
  const { today, saveHabit, data } = useStore();
  const [h, setH] = useState<Habit>(habit ?? { id: uuid(), name: '', description: '', category: 'health', icon: 'Droplets', color: COLORS[0], days: [...WEEK], startDate: today, reminder: null });
  const [daily, setDaily] = useState(h.days.length === 7);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Habit>) => setH((x) => ({ ...x, ...patch }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = h.name.trim(), err: Record<string, string> = {};
    if (name.length < 2) err.name = 'Введите название (минимум 2 символа)';
    else if (data.habits.some((x) => x.id !== h.id && x.name.toLowerCase() === name.toLowerCase())) err.name = 'Такая привычка уже есть';
    if (!daily && !h.days.length) err.days = 'Выберите хотя бы один день';
    if (!h.startDate) err.startDate = 'Укажите дату начала';
    else if (h.startDate > today) err.startDate = 'Дата начала не может быть в будущем';
    else if (h.startDate < '2000-01-01') err.startDate = 'Слишком ранняя дата';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    const ok = await saveHabit({ ...h, name, description: h.description.trim(), days: daily ? [...WEEK] : h.days });
    setBusy(false);
    if (ok) onClose();
  }

  const chip = (on: boolean) => `btn border ${on ? 'border-accent bg-accent/15 text-accent' : 'border-line hover:bg-elev'}`;
  return (
    <Modal title={habit ? 'Редактировать привычку' : 'Новая привычка'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Название</label>
          <input id="name" className="input" maxLength={60} value={h.name} onChange={(e) => set({ name: e.target.value })} placeholder="Например, пить воду" />
          <FieldError text={errors.name} />
        </div>
        <div>
          <label className="label" htmlFor="desc">Описание</label>
          <textarea id="desc" className="input" rows={2} maxLength={300} value={h.description} onChange={(e) => set({ description: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cat">Категория</label>
            <select id="cat" className="input" value={h.category} onChange={(e) => set({ category: e.target.value as CategoryId })}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="start">Дата начала</label>
            <input id="start" type="date" className="input" max={today} value={h.startDate} onChange={(e) => set({ startDate: e.target.value })} />
            <FieldError text={errors.startDate} />
          </div>
        </div>
        <fieldset>
          <legend className="label">Иконка</legend>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(ICONS).map(([id, Icon]) => (
              <button type="button" key={id} aria-label={`Иконка ${id}`} aria-pressed={h.icon === id} onClick={() => set({ icon: id })}
                className={`grid h-10 w-10 place-items-center rounded-xl border transition ${h.icon === id ? 'border-accent bg-accent/15 text-accent' : 'border-line text-muted hover:bg-elev'}`}><Icon size={18} /></button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Цвет</legend>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button type="button" key={c} aria-label={`Цвет ${c}`} aria-pressed={h.color === c} onClick={() => set({ color: c })}
                className={`h-9 w-9 rounded-full transition hover:scale-110 ${h.color === c ? 'ring-2 ring-fg ring-offset-2 ring-offset-card' : ''}`} style={{ background: c }} />
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="label">Частота</legend>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={chip(daily)} aria-pressed={daily} onClick={() => setDaily(true)}>Ежедневно</button>
            <button type="button" className={chip(!daily)} aria-pressed={!daily} onClick={() => { setDaily(false); if (h.days.length === 7) set({ days: [1, 3, 5] }); }}>По дням недели</button>
          </div>
          {!daily && (
            <div className="mt-2 grid grid-cols-7 gap-1">
              {WEEK.map((d) => (
                <button type="button" key={d} aria-pressed={h.days.includes(d)} className={`${chip(h.days.includes(d))} !px-0`}
                  onClick={() => set({ days: h.days.includes(d) ? h.days.filter((x) => x !== d) : [...h.days, d] })}>{DAY_NAMES[d]}</button>
              ))}
            </div>
          )}
          <FieldError text={errors.days} />
        </fieldset>
        <div>
          <label className="label" htmlFor="rem">Напоминание (необязательно)</label>
          <div className="flex gap-2">
            <input id="rem" type="time" className="input" value={h.reminder ?? ''} onChange={(e) => set({ reminder: e.target.value || null })} />
            {h.reminder && <button type="button" className="btn-ghost" onClick={() => set({ reminder: null })}>Убрать</button>}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose}>Отмена</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Сохраняю…' : habit ? 'Сохранить' : 'Создать'}</button>
        </div>
      </form>
    </Modal>
  );
}
