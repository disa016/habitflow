import { createContext, useContext } from 'react';
import type { Data, Habit, User } from './types';

export interface Store {
  user: User;
  data: Data;
  today: string;
  theme: 'dark' | 'light';
  toggleTheme(): void;
  toast(text: string, error?: boolean): void;
  toggle(habitId: string, date: string): void;
  saveHabit(h: Habit): Promise<boolean>;
  deleteHabit(id: string): Promise<boolean>;
  addNote(habitId: string, date: string, text: string): Promise<boolean>;
  deleteNote(id: string): Promise<boolean>;
  rename(name: string): Promise<boolean>;
  signOut(): void;
  openForm(habit?: Habit): void;
  openDetails(habitId: string): void;
}
export const StoreContext = createContext<Store>(null!);
export const useStore = () => useContext(StoreContext);
