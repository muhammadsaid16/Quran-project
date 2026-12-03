import { create } from 'zustand';
import { getLocalStorageItem, setLocalStorageItem } from '@/lib/safe-storage';

export type ThemeMode = 'light' | 'dark' | 'sepia' | 'high-contrast';
export type ViewMode = 'dashboard' | 'mushaf' | 'heatmap' | 'achievements';
export type MushafFontSize = 'compact' | 'standard' | 'large';

interface SessionState {
  theme: ThemeMode;
  fontSize: MushafFontSize;
  activeView: ViewMode;
  currentPage: number;
  currentSurah: number;
  currentJuz: number;
  dailyGoal: number;
  todayRecitedCount: number;
  streakDays: number;
  audioSensitivity: number; // 0 - 100
  isOnline: boolean;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  initializeFromStorage: () => void;
  setFontSize: (fontSize: MushafFontSize) => void;
  setActiveView: (view: ViewMode) => void;
  setCurrentPage: (page: number) => void;
  setCurrentSurah: (surah: number) => void;
  setCurrentJuz: (juz: number) => void;
  setDailyGoal: (goal: number) => void;
  incrementRecitedCount: () => void;
  setAudioSensitivity: (sensitivity: number) => void;
  setIsOnline: (online: boolean) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  theme: 'light',
  fontSize: 'standard',
  activeView: 'dashboard',
  currentPage: 1,
  currentSurah: 1,
  currentJuz: 1,
  dailyGoal: 20,
  todayRecitedCount: 0,
  streakDays: 0,
  audioSensitivity: 75,
  isOnline: true,

  setTheme: (theme) => {
    set({ theme });
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      if (theme === 'dark' || theme === 'high-contrast') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    if (typeof window !== 'undefined') {
      setLocalStorageItem('bab-al-itqan:theme', theme);
    }
  },
  initializeFromStorage: () => {
    if (typeof window === 'undefined') return;
    const storedPage = Number(getLocalStorageItem('bab-al-itqan:last-page'));
    const storedSurah = Number(getLocalStorageItem('bab-al-itqan:last-surah'));
    const storedTheme = getLocalStorageItem('bab-al-itqan:theme');
    const theme: ThemeMode =
      storedTheme === 'dark' || storedTheme === 'sepia' || storedTheme === 'high-contrast'
        ? storedTheme
        : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark' || theme === 'high-contrast');
    set({
      theme,
      ...(Number.isInteger(storedPage) && storedPage >= 1 && storedPage <= 604
        ? { currentPage: storedPage }
        : {}),
      ...(Number.isInteger(storedSurah) && storedSurah >= 1 && storedSurah <= 114
        ? { currentSurah: storedSurah }
        : {}),
    });
  },
  setFontSize: (fontSize) => set({ fontSize }),
  setActiveView: (activeView) => set({ activeView }),
  setCurrentPage: (currentPage) => {
    const page = Math.max(1, Math.min(604, currentPage));
    set({ currentPage: page });
    if (typeof window !== 'undefined') {
      setLocalStorageItem('bab-al-itqan:last-page', String(page));
    }
  },
  setCurrentSurah: (currentSurah) => {
    const surah = Math.max(1, Math.min(114, currentSurah));
    set({ currentSurah: surah });
    if (typeof window !== 'undefined') {
      setLocalStorageItem('bab-al-itqan:last-surah', String(surah));
    }
  },
  setCurrentJuz: (currentJuz) => set({ currentJuz: Math.max(1, Math.min(30, currentJuz)) }),
  setDailyGoal: (dailyGoal) => set({ dailyGoal }),
  incrementRecitedCount: () => set((state) => ({ todayRecitedCount: state.todayRecitedCount + 1 })),
  setAudioSensitivity: (audioSensitivity) => set({ audioSensitivity }),
  setIsOnline: (isOnline) => set({ isOnline }),
}));
