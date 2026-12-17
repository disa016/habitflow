import { BarChart3, CheckCheck, Percent, ThumbsDown, Trophy } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Empty } from '../components/ui';
import { addDays, fmt } from '../lib/dates';
import { dayStat, summary } from '../lib/stats';
import { useStore } from '../lib/store';

function Chart({ title, count }: { title: string; count: number }) {
  const { data, today } = useStore();
  const rows = Array.from({ length: count }, (_, i) => addDays(today, i - count + 1)).map((d) => {
    const s = dayStat(data, d);
    return { d, label: fmt(d, count > 7 ? { day: 'numeric' } : { weekday: 'short' }), rate: Math.round(s.rate * 100), text: `${s.done} из ${s.total}` };
  });
  return (
    <section className="card">
      <h2 className="h2 mb-3">{title}</h2>
      <div className="h-56" role="img" aria-label={`${title}: процент выполнения по дням`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ left: -18, right: 4 }}>
            <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 12 }} />
            <YAxis domain={[0, 100]} unit="%" tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 12 }} />
            <Tooltip cursor={{ fill: 'rgb(var(--elev))' }} contentStyle={{ background: 'rgb(var(--card))', border: '1px solid rgb(var(--line))', borderRadius: 12 }}
              labelFormatter={(_, p) => (p[0] ? fmt(p[0].payload.d, { day: 'numeric', month: 'long' }) : '')}
              formatter={(v, _, p) => [`${v}% (${p.payload.text})`, 'Выполнение']} />
            <Bar dataKey="rate" fill="rgb(var(--accent))" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export function Stats() {
  const { data, today } = useStore();
  const s = summary(data, today);
  const cards = [
    { label: 'Успешное выполнение', value: `${Math.round(s.rate * 100)}%`, note: `${s.done} из ${s.total} запланированных`, icon: Percent },
    { label: 'Всего выполнено', value: String(s.done), note: 'отметок за всё время', icon: CheckCheck },
    { label: 'Самая успешная', value: s.best?.habit.name ?? '—', note: s.best ? `${Math.round(s.best.rate * 100)}% выполнения` : 'пока нет данных', icon: Trophy },
    { label: 'Чаще пропускается', value: s.worst?.habit.name ?? '—', note: s.worst ? `пропусков: ${s.worst.missed}` : 'пропусков нет', icon: ThumbsDown },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Аналитика</h1>
      {!data.habits.length ? <div className="card"><Empty icon={<BarChart3 />} title="Пока нечего анализировать" text="Добавьте привычку и отмечайте выполнение — здесь появятся графики." /></div> : (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {cards.map((c) => (
              <div key={c.label} className="card animate-rise">
                <c.icon size={20} className="mb-2 text-accent" />
                <p className="text-sm text-muted">{c.label}</p>
                <p className="break-words text-xl font-bold">{c.value}</p>
                <p className="text-xs text-muted">{c.note}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <Chart title="За неделю" count={7} />
            <Chart title="За 30 дней" count={30} />
          </div>
        </>
      )}
    </div>
  );
}
