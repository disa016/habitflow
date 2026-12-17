import { useState, type FormEvent } from 'react';
import { Sprout } from 'lucide-react';
import { FieldError } from '../components/ui';
import { backend } from '../lib/backend';
import type { User } from '../lib/types';

export function Auth({ onAuth }: { onAuth(u: User): void }) {
  const [register, setRegister] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (register && (f.name.trim().length < 2 || f.name.trim().length > 40)) err.name = 'Имя: от 2 до 40 символов';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) err.email = 'Введите корректный email';
    if (register && f.password.length < 8) err.password = 'Пароль: минимум 8 символов';
    else if (!f.password) err.password = 'Введите пароль';
    if (register && f.password !== f.confirm) err.confirm = 'Пароли не совпадают';
    setErrors(err); setInfo('');
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      const u = register ? await backend.signUp(f.name.trim(), f.email.trim(), f.password) : await backend.signIn(f.email.trim(), f.password);
      if (u) onAuth(u);
      else { setRegister(false); setInfo('Проверьте почту и подтвердите email, затем войдите.'); }
    } catch (x) {
      setErrors({ form: (x as Error).message });
    } finally { setBusy(false); }
  }

  const field = (id: keyof typeof f, label: string, type: string, auto: string) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className="input" type={type} autoComplete={auto} value={f[id]} aria-invalid={!!errors[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} />
      <FieldError text={errors[id]} />
    </div>
  );
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="card w-full max-w-sm animate-rise !p-6">
        <div className="mb-5 flex items-center gap-2 text-xl font-bold"><span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-onaccent"><Sprout /></span>HabitFlow</div>
        <h1 className="mb-4 text-2xl font-bold">{register ? 'Создайте аккаунт' : 'С возвращением'}</h1>
        <form onSubmit={submit} noValidate className="space-y-3">
          {register && field('name', 'Имя', 'text', 'name')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Пароль', 'password', register ? 'new-password' : 'current-password')}
          {register && field('confirm', 'Повторите пароль', 'password', 'new-password')}
          <FieldError text={errors.form} />
          {info && <p role="status" className="text-sm text-accent">{info}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Подождите…' : register ? 'Зарегистрироваться' : 'Войти'}</button>
        </form>
        <button className="btn mt-2 w-full text-muted hover:text-fg" onClick={() => { setRegister(!register); setErrors({}); setInfo(''); }}>
          {register ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Регистрация'}
        </button>
        {backend.mode === 'local' && <p className="mt-3 text-center text-xs text-muted">Локальный режим: аккаунт и данные хранятся только в этом браузере.</p>}
      </div>
    </main>
  );
}
