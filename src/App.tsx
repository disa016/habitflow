import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, CalendarDays, LayoutDashboard, ListChecks, Loader2, Moon, Settings as Cog, Sprout, Sun, Trophy } from 'lucide-react';
import { HabitDetails } from './components/HabitDetails';
import { HabitForm } from './components/HabitForm';
import { backend, uuid } from './lib/backend';
import { today as getToday } from './lib/dates';
import { isScheduled, key } from './lib/stats';
import { StoreContext, type Store } from './lib/store';
import type { Data, Habit, User } from './lib/types';
import { Achievements } from './pages/Achievements';
import { Auth } from './pages/Auth';
import { CalendarPage } from './pages/CalendarPage';
import { Dashboard } from './pages/Dashboard';
import { Habits } from './pages/Habits';
import { Settings } from './pages/Settings';

const Stats = lazy(() => import('./pages/Stats').then((m) => ({ default: m.Stats })));

const PAGES = [
  { id: 'dashboard', name: 'Главная', icon: LayoutDashboard, view: Dashboard },
  { id: 'habits', name: 'Привычки', icon: ListChecks, view: Habits },
  { id: 'calendar', name: 'Календарь', icon: CalendarDays, view: CalendarPage },
  { id: 'stats', name: 'Аналитика', icon: BarChart3, view: Stats },
  { id: 'achievements', name: 'Награды', icon: Trophy, view: Achievements },
  { id: 'settings', name: 'Настройки', icon: Cog, view: Settings },
];

const initialTheme = (): 'dark' | 'light' => { try { return localStorage.getItem('hf.theme') === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<Data | null>(null);
  const [booting, setBooting] = useState(true);
  const [fatal, setFatal] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [today, setToday] = useState(getToday);
  const [theme, setTheme] = useState(initialTheme);
  const [route, setRoute] = useState(location.hash.slice(1));
  const [form, setForm] = useState<{ habit?: Habit } | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ id: string; text: string; error?: boolean }[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const toast = useCallback((text: string, error = false) => {
    const id = uuid();
    setToasts((t) => [...t.slice(-2), { id, text, error }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('hf.theme', theme); } catch { /* тема просто не запомнится */ }
  }, [theme]);
  useEffect(() => {
    const onHash = () => { setRoute(location.hash.slice(1)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onHash);
    const tick = setInterval(() => setToday(getToday()), 30_000);
    return () => { window.removeEventListener('hashchange', onHash); clearInterval(tick); };
  }, []);

  const reset = useCallback(() => { setUser(null); setData(null); setForm(null); setDetails(null); }, []);
  useEffect(() => backend.onSignedOut(reset), [reset]);
  useEffect(() => {
    backend.currentUser().then(setUser).catch((e) => setFatal(e.message)).finally(() => setBooting(false));
  }, []);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    setFatal('');
    backend.load().then((d) => alive && setData(d)).catch((e) => alive && setFatal(e.message));
    return () => { alive = false; };
  }, [user?.id, attempt]);

  // Напоминания: пока приложение открыто
  useEffect(() => {
    if (!data || !user) return;
    const check = () => {
      const now = new Date(), date = getToday();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      for (const h of data.habits) {
        if (!h.reminder || h.reminder > time || !isScheduled(h, date) || data.done.has(key(h.id, date))) continue;
        const mark = `hf.reminded.${h.id}`, value = `${date} ${h.reminder}`;
        if (localStorage.getItem(mark) === value) continue;
        localStorage.setItem(mark, value);
        toast(`Напоминание: ${h.name}`);
        if ('Notification' in window && Notification.permission === 'granted') {
          try { new Notification('HabitFlow', { body: h.name, tag: h.id }); } catch { /* на части телефонов доступно только сообщение в приложении */ }
        }
      }
    };
    check();
    const t = setInterval(check, 15_000);
    return () => clearInterval(t);
  }, [data, user, toast]);

  /** Записи идут по очереди; при ошибке перечитываем реальное состояние из хранилища. */
  const commit = useCallback((op: () => Promise<void>, apply: (d: Data) => Data) => {
    setData((d) => d && apply(d));
    const run = queue.current.then(op).then(() => true, async (e: Error) => {
      toast(`Не сохранено: ${e.message}`, true);
      try { setData(await backend.load()); } catch { /* оставляем экран как есть, ошибка уже показана */ }
      return false;
    });
    queue.current = run;
    return run;
  }, [toast]);

  const store = useMemo<Store | null>(() => user && data && ({
    user, data, today, theme, toast,
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    toggle: (id, date) => {
      const next = !data.done.has(key(id, date));
      void commit(() => backend.setDone(id, date, next), (d) => {
        const done = new Set(d.done);
        if (next) done.add(key(id, date)); else done.delete(key(id, date));
        return { ...d, done };
      });
    },
    saveHabit: (h) => commit(() => backend.saveHabit(h), (d) => ({
      ...d, habits: d.habits.some((x) => x.id === h.id) ? d.habits.map((x) => (x.id === h.id ? h : x)) : [...d.habits, h],
    })),
    deleteHabit: (id) => commit(() => backend.deleteHabit(id), (d) => ({
      habits: d.habits.filter((h) => h.id !== id),
      done: new Set([...d.done].filter((k) => !k.startsWith(`${id}|`))),
      notes: d.notes.filter((n) => n.habitId !== id),
    })),
    addNote: (habitId, date, text) => {
      const note = { id: uuid(), habitId, date, text };
      return commit(() => backend.saveNote(note), (d) => ({ ...d, notes: [...d.notes, note] }));
    },
    deleteNote: (id) => commit(() => backend.deleteNote(id), (d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })),
    rename: async (name) => {
      try { await backend.updateName(name); setUser({ ...user, name }); return true; }
      catch (e) { toast((e as Error).message, true); return false; }
    },
    signOut: () => { backend.signOut().then(() => { reset(); location.hash = ''; }).catch((e) => toast(e.message, true)); },
    openForm: (habit) => setForm({ habit }),
    openDetails: setDetails,
  }), [user, data, today, theme, toast, commit, reset]);

  const page = PAGES.find((p) => p.id === route) ?? PAGES[0];
  const Page = page.view;
  const spinner = <div className="grid min-h-[50dvh] place-items-center" role="status" aria-label="Загрузка"><Loader2 className="animate-spin text-accent" size={32} /></div>;
  const toastList = (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 top-3 z-50 flex flex-col items-end gap-2">
      {toasts.map((t) => <div key={t.id} className={`animate-rise rounded-xl border bg-card px-4 py-3 text-sm shadow-lg ${t.error ? 'border-danger text-danger' : 'border-accent'}`}>{t.text}</div>)}
    </div>
  );

  if (fatal) return (
    <main className="grid min-h-dvh place-items-center p-4"><div className="card max-w-sm text-center" role="alert">
      <p className="h2 mb-2">Не удалось загрузить данные</p><p className="mb-4 text-sm text-muted">{fatal}</p>
      <div className="flex justify-center gap-2">
        <button className="btn-primary" onClick={() => (user ? setAttempt((a) => a + 1) : location.reload())}>Повторить</button>
        {user && <button className="btn-ghost" onClick={() => { void backend.signOut().finally(() => { setFatal(''); reset(); }); }}>Выйти</button>}
      </div>
    </div></main>
  );
  if (booting) return spinner;
  if (!user) return <Auth onAuth={setUser} />;
  if (!store) return spinner;

  return (
    <StoreContext.Provider value={store}>
      <div className="min-h-dvh md:pl-20 lg:pl-60">
        <aside className="fixed inset-y-0 left-0 hidden w-20 flex-col border-r border-line bg-card p-3 md:flex lg:w-60">
          <div className="mb-6 flex items-center justify-center gap-2 text-lg font-bold lg:justify-start">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-onaccent"><Sprout /></span><span className="hidden lg:inline">HabitFlow</span>
          </div>
          <nav className="flex-1 space-y-1">
            {PAGES.map((p) => (
              <a key={p.id} href={`#${p.id}`} title={p.name} aria-label={p.name} aria-current={p === page ? 'page' : undefined}
                className={`flex h-11 items-center justify-center gap-3 rounded-xl px-3 text-sm font-medium transition lg:justify-start ${p === page ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-elev hover:text-fg'}`}>
                <p.icon size={20} /><span className="hidden lg:inline">{p.name}</span>
              </a>
            ))}
          </nav>
          <button className="btn-ghost !px-0" onClick={store.toggleTheme} aria-label="Переключить тему">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}<span className="hidden lg:inline">{theme === 'dark' ? 'Светлая' : 'Тёмная'}</span></button>
        </aside>
        <header className="flex items-center justify-between border-b border-line px-4 py-2 md:hidden">
          <span className="flex items-center gap-2 font-bold"><Sprout className="text-accent" />HabitFlow</span>
          <button className="btn-icon" onClick={store.toggleTheme} aria-label="Переключить тему">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
        </header>
        <main className="mx-auto max-w-6xl p-4 pb-28 sm:p-6 sm:pb-28 md:pb-8">
          <Suspense fallback={spinner}><Page key={page.id} /></Suspense>
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
          {PAGES.map((p) => (
            <a key={p.id} href={`#${p.id}`} aria-label={p.name} aria-current={p === page ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-center gap-1 py-2 text-[9px] ${p === page ? 'text-accent' : 'text-muted'}`}>
              <p.icon size={20} />{p.name}
            </a>
          ))}
        </nav>
      </div>
      {form && <HabitForm habit={form.habit} onClose={() => setForm(null)} />}
      {details && <HabitDetails id={details} onClose={() => setDetails(null)} />}
      {toastList}
    </StoreContext.Provider>
  );
}
