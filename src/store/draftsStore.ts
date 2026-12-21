import { create } from 'zustand';
import { fastStorage } from '../services/storage/mmkv';
import type { DraftSignal } from '../types/domain';

const DRAFTS_KEY = 'givnpass.signal.drafts';

interface DraftsState {
  drafts: DraftSignal[];
  saveDraft: (draft: DraftSignal) => void;
  deleteDraft: (id: string) => void;
}

export const useDraftsStore = create<DraftsState>((set, get) => ({
  drafts: fastStorage.getJson<DraftSignal[]>(DRAFTS_KEY, []),

  saveDraft: (draft) => {
    const next = [draft, ...get().drafts.filter((d) => d.id !== draft.id)];
    fastStorage.setJson(DRAFTS_KEY, next);
    set({ drafts: next });
  },

  deleteDraft: (id) => {
    const next = get().drafts.filter((d) => d.id !== id);
    fastStorage.setJson(DRAFTS_KEY, next);
    set({ drafts: next });
  },
}));
