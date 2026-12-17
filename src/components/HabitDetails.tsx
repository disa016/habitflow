import { useState, type FormEvent } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { categoryName } from '../lib/catalog';
import { DAY_NAMES, WEEK, days, fmt } from '../lib/dates';
import { habitRate, habitStreak, isScheduled, key } from '../lib/stats';
import { useStore } from '../lib/store';
import { HabitIcon } from './HabitRow';
import { MonthCalendar } from './MonthCalendar';
import { FieldError, Modal } from './ui';

export function HabitDetails({ id, onClose }: { id: string; onClose(): void }) {
  const { data, today, toggle, addNote, deleteNote, deleteHabit, openForm } = useStore();
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const habit = data.habits.find((h) => h.id === id);
  if (!habit) return null;
  const s = habitStreak(data, habit, today), r = habitRate(data, habit, today);
  const notes = data.notes.filter((n) => n.habitId === id).sort((a, b) => b.date.localeCompare(a.date));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!note.trim()) return setError('Напишите текст заметки');
    setError('');
    if (await addNote(id, date, note.trim())) setNote('');
  }

  return (
    <Modal title={habit.name} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex gap-3">
          <HabitIcon habit={habit} />
          <div className="min-w-0 text-sm text-muted">
            <p className="break-words">{habit.description || 'Без описания'}</p>
            <p>{categoryName(habit.category)} · {habit.days.length === 7 ? 'ежедневно' : WEEK.filter((d) => habit.days.includes(d)).map((d) => DAY_NAMES[d]).join(', ')}{habit.reminder && ` · напоминание в ${habit.reminder}`}</p>
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[['Текущая серия', days(s.current)], ['Лучшая серия', days(s.best)], ['Успех', `${Math.round(r.rate * 100)}%`]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-elev p-2"><dt className="text-xs text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        <div>
          <h3 className="label">История — выберите день</h3>
          <MonthCalendar habits={[habit]} selected={date} onSelect={setDate} />
          {isScheduled(habit, date) ? (
            <button type="button" className={`mt-3 w-full ${data.done.has(key(id, date)) ? 'btn-ghost' : 'btn-primary'}`} onClick={() => toggle(id, date)}>
              {data.done.has(key(id, date)) ? 'Снять отметку' : 'Отметить выполненной'} · {fmt(date, { day: 'numeric', month: 'long' })}
            </button>
          ) : <p className="mt-3 text-center text-sm text-muted">В этот день привычка не запланирована.</p>}
        </div>
        <form onSubmit={submit} noValidate>
          <label className="label" htmlFor="note">Заметка за {fmt(date, { day: 'numeric', month: 'long' })}</label>
          <div className="flex gap-2">
            <input id="note" className="input" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Как прошло?" />
            <button className="btn-primary">Добавить</button>
          </div>
          <FieldError text={error} />
        </form>
        {notes.length ? (
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className="flex items-start gap-2 rounded-xl bg-elev p-3 text-sm">
                <div className="min-w-0 flex-1"><p className="text-xs text-muted">{fmt(n.date, { day: 'numeric', month: 'long', year: 'numeric' })}</p><p className="break-words">{n.text}</p></div>
                <button className="btn-icon" onClick={() => deleteNote(n.id)} aria-label="Удалить заметку"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Заметок пока нет.</p>}
        {confirm ? (
          <div role="alert" className="rounded-xl border border-danger/50 p-3">
            <p className="mb-3 text-sm">Удалить привычку вместе с историей и заметками? Это нельзя отменить.</p>
            <div className="flex gap-2">
              <button className="btn bg-danger text-bg" onClick={async () => { if (await deleteHabit(id)) onClose(); }}>Да, удалить</button>
              <button className="btn-ghost" onClick={() => setConfirm(false)}>Отмена</button>
            </div>
          </div>
        ) : (
          <div className="flex justify-between gap-2">
            <button className="btn-ghost text-danger" onClick={() => setConfirm(true)}><Trash2 size={16} />Удалить</button>
            <button className="btn-ghost" onClick={() => { onClose(); openForm(habit); }}><Pencil size={16} />Редактировать</button>
          </div>
        )}
      </div>
    </Modal>
  );
}
