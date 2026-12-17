import { Lock } from 'lucide-react';
import { BADGE_ICONS } from '../lib/catalog';
import { achievements } from '../lib/stats';
import { useStore } from '../lib/store';

export function Achievements() {
  const { data, today } = useStore();
  const list = achievements(data, today);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Достижения</h1>
      <p className="text-muted">Получено {list.filter((a) => a.earned).length} из {list.length}</p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => {
          const Icon = BADGE_ICONS[a.icon];
          return (
            <li key={a.id} className={`card animate-rise ${a.earned ? '!border-accent/60' : ''}`}>
              <div className="flex gap-3">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${a.earned ? 'bg-accent text-onaccent' : 'bg-elev text-muted'}`}>{a.earned ? <Icon /> : <Lock size={20} />}</span>
                <div><p className="font-semibold">{a.title}</p><p className="text-sm text-muted">{a.text}</p></div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-elev"><div className="h-full bg-accent transition-all" style={{ width: `${(a.value / a.goal) * 100}%` }} /></div>
              <p className="mt-1 text-right text-xs text-muted">{a.value} / {a.goal}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
