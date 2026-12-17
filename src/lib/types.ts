export type CategoryId = 'health' | 'sport' | 'education' | 'work' | 'growth';

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  icon: string;
  color: string;
  days: number[]; // 0 = воскресенье, как Date.getDay()
  startDate: string; // YYYY-MM-DD, местное время
  reminder: string | null; // HH:MM
}
export interface Note { id: string; habitId: string; date: string; text: string }
export interface Data { habits: Habit[]; done: Set<string>; notes: Note[] }
export interface User { id: string; email: string; name: string }
