import { create } from 'zustand';
import type { SignalCategoryId } from '../constants/categories';
import { ALL_LOCALITIES_OPTION } from '../constants/localities';
import { fastStorage } from '../services/storage/mmkv';
import type { AppLanguage, FeedMode, FeedSort } from '../types/domain';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ToastMessage {
  id: string;
  message: string;
  variant: 'default' | 'success' | 'error';
}

interface AppState {
  themeMode: ThemeMode;
  language: AppLanguage;
  selectedZone: string;
  feedMode: FeedMode;
  sortBy: FeedSort;
  category: SignalCategoryId;
  searchQuery: string;
  mutedVideos: boolean;
  isOffline: boolean;
  reducedMotionOverride: boolean;
  hasSeenTour: boolean;
  toasts: ToastMessage[];
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (lang: AppLanguage) => void;
  setSelectedZone: (zone: string) => void;
  setFeedMode: (mode: FeedMode) => void;
  setSortBy: (sort: FeedSort) => void;
  setCategory: (category: SignalCategoryId) => void;
  setSearchQuery: (q: string) => void;
  toggleMuteVideos: () => void;
  setOffline: (offline: boolean) => void;
  setReducedMotionOverride: (val: boolean) => void;
  markTourSeen: () => void;
  resetFeedFilters: () => void;
  showToast: (message: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
}

const PREFS_KEY = 'givnpass.app.prefs';

interface PersistedPrefs {
  themeMode: ThemeMode;
  language: AppLanguage;
  selectedZone: string;
  hasSeenTour: boolean;
  reducedMotionOverride: boolean;
}

const initialPrefs = fastStorage.getJson<PersistedPrefs>(PREFS_KEY, {
  themeMode: 'light',
  language: 'en',
  selectedZone: ALL_LOCALITIES_OPTION,
  hasSeenTour: false,
  reducedMotionOverride: false,
});

function persistPrefs(state: AppState) {
  fastStorage.setJson<PersistedPrefs>(PREFS_KEY, {
    themeMode: state.themeMode,
    language: state.language,
    selectedZone: state.selectedZone,
    hasSeenTour: state.hasSeenTour,
    reducedMotionOverride: state.reducedMotionOverride,
  });
}

export const useAppStore = create<AppState>((set, get) => ({
  themeMode: initialPrefs.themeMode,
  language: initialPrefs.language,
  selectedZone: initialPrefs.selectedZone,
  feedMode: 'for-you',
  sortBy: 'latest',
  category: 'All',
  searchQuery: '',
  mutedVideos: true,
  isOffline: false,
  reducedMotionOverride: initialPrefs.reducedMotionOverride,
  hasSeenTour: initialPrefs.hasSeenTour,
  toasts: [],

  setThemeMode: (themeMode) => {
    set({ themeMode });
    persistPrefs(get());
  },

  toggleTheme: () => {
    const next = get().themeMode === 'dark' ? 'light' : 'dark';
    set({ themeMode: next });
    persistPrefs(get());
  },

  setLanguage: (language) => {
    set({ language });
    persistPrefs(get());
  },

  setSelectedZone: (selectedZone) => {
    set({ selectedZone });
    persistPrefs(get());
  },

  setFeedMode: (feedMode) => set({ feedMode }),
  setSortBy: (sortBy) => set({ sortBy }),
  setCategory: (category) => set({ category }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  toggleMuteVideos: () => set((s) => ({ mutedVideos: !s.mutedVideos })),
  setOffline: (isOffline) => set({ isOffline }),

  setReducedMotionOverride: (reducedMotionOverride) => {
    set({ reducedMotionOverride });
    persistPrefs(get());
  },

  markTourSeen: () => {
    set({ hasSeenTour: true });
    persistPrefs(get());
  },

  resetFeedFilters: () =>
    set({
      selectedZone: ALL_LOCALITIES_OPTION,
      category: 'All',
      feedMode: 'for-you',
      sortBy: 'latest',
      searchQuery: '',
    }),

  showToast: (message, variant = 'default') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, variant }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, variant === 'error' ? 3200 : 2400);
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
