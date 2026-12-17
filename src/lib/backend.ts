/** Единый интерфейс хранения: Supabase, если заданы ключи, иначе localStorage этого браузера. */
import { createClient } from '@supabase/supabase-js';
import { key } from './stats';
import type { Data, Habit, Note, User } from './types';

export interface Backend {
  mode: 'supabase' | 'local';
  currentUser(): Promise<User | null>;
  signUp(name: string, email: string, password: string): Promise<User | null>; // null — нужно подтвердить email
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  updateName(name: string): Promise<void>;
  onSignedOut(cb: () => void): () => void;
  load(): Promise<Data>;
  saveHabit(h: Habit): Promise<void>;
  deleteHabit(id: string): Promise<void>;
  setDone(habitId: string, date: string, done: boolean): Promise<void>;
  saveNote(n: Note): Promise<void>;
  deleteNote(id: string): Promise<void>;
}

// ---------- Локальный режим ----------
interface Account { id: string; email: string; name: string; salt: string; hash: string }
interface Stored { habits: Habit[]; done: string[]; notes: Note[] }
const USERS = 'hf.users', SESSION = 'hf.session';

function read<T>(k: string, fallback: T): T {
  const raw = localStorage.getItem(k);
  if (raw === null) return fallback;
  try { return JSON.parse(raw) as T; } catch { throw new Error('Сохранённые данные повреждены и не читаются'); }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch { throw new Error('Не удалось сохранить: хранилище браузера переполнено или отключено'); }
}
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer), (x) => x.toString(16).padStart(2, '0')).join('');
async function hashPassword(password: string, salt: string) {
  if (!crypto.subtle) throw new Error('Вход работает только по HTTPS, на localhost или из файла');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150_000 }, k, 256));
}
export function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = hex(b);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function localBackend(): Backend {
  const accounts = () => read<Account[]>(USERS, []);
  const pub = (a: Account): User => ({ id: a.id, email: a.email, name: a.name });
  let uid = '';
  const dataKey = () => `hf.data.${uid}`;
  const get = () => read<Stored>(dataKey(), { habits: [], done: [], notes: [] });
  const update = async (fn: (s: Stored) => void) => { const s = get(); fn(s); write(dataKey(), s); };
  const enter = (a: Account) => { uid = a.id; write(SESSION, a.id); return pub(a); };
  return {
    mode: 'local',
    async currentUser() {
      const a = accounts().find((x) => x.id === read<string | null>(SESSION, null));
      if (a) uid = a.id;
      return a ? pub(a) : null;
    },
    async signUp(name, email, password) {
      const list = accounts(), mail = email.toLowerCase();
      if (list.some((a) => a.email === mail)) throw new Error('Пользователь с таким email уже есть');
      const salt = uuid();
      const a = { id: uuid(), email: mail, name, salt, hash: await hashPassword(password, salt) };
      write(USERS, [...list, a]);
      return enter(a);
    },
    async signIn(email, password) {
      const a = accounts().find((x) => x.email === email.toLowerCase());
      if (!a || a.hash !== (await hashPassword(password, a.salt))) throw new Error('Неверный email или пароль');
      return enter(a);
    },
    async signOut() { localStorage.removeItem(SESSION); uid = ''; },
    async updateName(name) { write(USERS, accounts().map((a) => (a.id === uid ? { ...a, name } : a))); },
    onSignedOut(cb) {
      const f = (e: StorageEvent) => { if (e.key === SESSION && e.newValue === null) cb(); };
      window.addEventListener('storage', f);
      return () => window.removeEventListener('storage', f);
    },
    async load() { const s = get(); return { habits: s.habits, done: new Set(s.done), notes: s.notes }; },
    saveHabit: (h) => update((s) => {
      const i = s.habits.findIndex((x) => x.id === h.id);
      if (i < 0) s.habits.push(h); else s.habits[i] = h;
    }),
    deleteHabit: (id) => update((s) => {
      s.habits = s.habits.filter((h) => h.id !== id);
      s.done = s.done.filter((k) => !k.startsWith(`${id}|`));
      s.notes = s.notes.filter((n) => n.habitId !== id);
    }),
    setDone: (id, date, done) => update((s) => {
      s.done = s.done.filter((k) => k !== key(id, date));
      if (done) s.done.push(key(id, date));
    }),
    saveNote: (n) => update((s) => { s.notes.push(n); }),
    deleteNote: (id) => update((s) => { s.notes = s.notes.filter((n) => n.id !== id); }),
  };
}

// ---------- Supabase ----------
function supabaseBackend(url: string, anon: string): Backend {
  const sb = createClient(url, anon);
  const check = <T extends { error: { message: string } | null }>(r: T) => { if (r.error) throw new Error(r.error.message); return r; };
  const toUser = (u: { id: string; email?: string; user_metadata: Record<string, unknown> }): User =>
    ({ id: u.id, email: u.email ?? '', name: String(u.user_metadata.name ?? 'друг') });
  // Supabase отдаёт не больше 1000 строк за запрос, поэтому читаем постранично
  async function all(table: string, order: string[]) {
    const rows: any[] = [];
    for (let from = 0; ; ) {
      let q = sb.from(table).select('*');
      for (const c of order) q = q.order(c);
      const { data } = check(await q.range(from, from + 999));
      if (!data?.length) return rows;
      rows.push(...data);
      from += data.length;
    }
  }
  return {
    mode: 'supabase',
    async currentUser() { const { data } = check(await sb.auth.getSession()); return data.session ? toUser(data.session.user) : null; },
    async signUp(name, email, password) {
      const { data } = check(await sb.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: location.origin } }));
      return data.session && data.user ? toUser(data.user) : null;
    },
    async signIn(email, password) { const { data } = check(await sb.auth.signInWithPassword({ email, password })); return toUser(data.user!); },
    async signOut() { check(await sb.auth.signOut()); },
    async updateName(name) { check(await sb.auth.updateUser({ data: { name } })); },
    onSignedOut(cb) {
      const { data } = sb.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') cb(); });
      return () => data.subscription.unsubscribe();
    },
    async load() {
      const [h, c, n] = await Promise.all([all('habits', ['created_at', 'id']), all('completions', ['habit_id', 'date']), all('notes', ['id'])]);
      return {
        habits: h.map((r) => ({ id: r.id, name: r.name, description: r.description, category: r.category, icon: r.icon, color: r.color, days: r.days, startDate: r.start_date, reminder: r.reminder })),
        done: new Set(c.map((r) => key(r.habit_id, r.date))),
        notes: n.map((r) => ({ id: r.id, habitId: r.habit_id, date: r.date, text: r.text })),
      };
    },
    async saveHabit({ startDate, ...h }) { check(await sb.from('habits').upsert({ ...h, start_date: startDate })); },
    async deleteHabit(id) { check(await sb.from('habits').delete().eq('id', id)); },
    async setDone(habit_id, date, done) {
      check(done
        ? await sb.from('completions').upsert({ habit_id, date }, { onConflict: 'habit_id,date', ignoreDuplicates: true })
        : await sb.from('completions').delete().match({ habit_id, date }));
    },
    async saveNote({ habitId, ...n }) { check(await sb.from('notes').insert({ ...n, habit_id: habitId })); },
    async deleteNote(id) { check(await sb.from('notes').delete().eq('id', id)); },
  };
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const backend: Backend = url && anon ? supabaseBackend(url, anon) : localBackend();
