const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekday = (s: string) => parse(s).getDay();
export const today = () => iso(new Date());
export const fmt = (s: string, o: Intl.DateTimeFormatOptions) => parse(s).toLocaleDateString('ru-RU', o);
export const WEEK = [1, 2, 3, 4, 5, 6, 0]; // с понедельника
export const DAY_NAMES = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100, b = a % 10;
  return a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
}
export const days = (n: number) => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
