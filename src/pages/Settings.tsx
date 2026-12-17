import { useState, type FormEvent } from 'react';
import { Bell, Download, LogOut, Moon, Sun } from 'lucide-react';
import { FieldError } from '../components/ui';
import { backend } from '../lib/backend';
import { useStore } from '../lib/store';

export function Settings() {
  const { user, data, today, theme, toggleTheme, rename, signOut, toast } = useStore();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  const supported = 'Notification' in window;
  const [perm, setPerm] = useState(supported ? Notification.permission : 'denied');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || name.trim().length > 40) return setError('Имя: от 2 до 40 символов');
    setError('');
    if (await rename(name.trim())) toast('Имя сохранено');
  }
  async function enable() {
    try {
      const p = await Notification.requestPermission();
      setPerm(p);
      if (p === 'granted') toast('Уведомления включены'); else toast('Браузер не разрешил уведомления', true);
    } catch { toast('Не удалось включить уведомления', true); }
  }
  function exportData() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ habits: data.habits, completions: [...data.done], notes: data.notes }, null, 2)], { type: 'application/json' }));
    a.download = `habitflow-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">Настройки</h1>
      <form className="card" onSubmit={submit} noValidate>
        <label className="label" htmlFor="uname">Ваше имя</label>
        <div className="flex gap-2"><input id="uname" className="input" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn-primary">Сохранить</button></div>
        <FieldError text={error} />
        <p className="mt-2 break-all text-sm text-muted">{user.email}</p>
      </form>
      <section className="card flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="h2">Тема</h2><p className="text-sm text-muted">Сейчас {theme === 'dark' ? 'тёмная' : 'светлая'}</p></div>
        <button className="btn-ghost" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}{theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}</button>
      </section>
      <section className="card">
        <h2 className="h2">Напоминания</h2>
        <p className="mb-3 mt-1 text-sm text-muted">Время задаётся в форме привычки. Напоминания приходят, только пока HabitFlow открыт во вкладке: без системных уведомлений — сообщением внутри приложения.</p>
        {perm === 'granted' ? <p className="flex items-center gap-2 text-sm text-accent"><Bell size={16} />Системные уведомления включены</p>
          : perm === 'denied' ? <p className="text-sm text-muted">{supported ? 'Уведомления заблокированы. Разрешите их в настройках сайта в браузере.' : 'Этот браузер не поддерживает уведомления.'}</p>
            : <button className="btn-ghost" onClick={enable}><Bell size={16} />Включить уведомления</button>}
      </section>
      <section className="card">
        <h2 className="h2">Данные</h2>
        <p className="mb-3 mt-1 text-sm text-muted">{backend.mode === 'supabase' ? 'Хранятся в вашей базе Supabase.' : 'Локальный режим: данные лежат только в этом браузере. Очистка данных сайта удалит их.'}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportData}><Download size={16} />Экспорт в JSON</button>
          <button className="btn-ghost text-danger" onClick={signOut}><LogOut size={16} />Выйти</button>
        </div>
      </section>
    </div>
  );
}
