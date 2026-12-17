import { Activity, Apple, Bed, Bike, BookOpen, Brain, Briefcase, Code2, Compass, Crown, Droplets, Dumbbell, Flame, Footprints, Gem, GraduationCap, HeartPulse, Languages, Medal, Moon, Music, PenLine, Sprout, Star, Sun, Target, Trophy, Zap, type LucideIcon } from 'lucide-react';
import type { CategoryId } from './types';

export const ICONS: Record<string, LucideIcon> = { Droplets, Dumbbell, BookOpen, Brain, Bed, Apple, Footprints, Bike, HeartPulse, Code2, Briefcase, GraduationCap, Languages, PenLine, Music, Sun, Moon, Sprout, Target, Activity };
export const BADGE_ICONS: Record<string, LucideIcon> = { Sprout, Flame, Zap, Trophy, Crown, Target, Gem, Star, Medal, Compass };
export const COLORS = ['#22c55e', '#14b8a6', '#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#fb7185', '#fb923c', '#facc15', '#a3e635'];
export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: 'health', name: 'Здоровье' }, { id: 'sport', name: 'Спорт' }, { id: 'education', name: 'Образование' },
  { id: 'work', name: 'Работа' }, { id: 'growth', name: 'Личное развитие' },
];
export const categoryName = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)?.name ?? id;
