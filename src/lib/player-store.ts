import { create } from "zustand";

type PlayerState = {
  queue: string[]; // song ids
  index: number;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  setQueue: (ids: string[], startIndex?: number) => void;
  setIndex: (i: number) => void;
  setIsPlaying: (b: boolean) => void;
  setCurrentTime: (t: number) => void;
  setDuration: (d: number) => void;
  next: () => void;
  prev: () => void;
};

export const usePlayer = create<PlayerState>((set, get) => ({
  queue: [],
  index: -1,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  setQueue: (ids, startIndex = 0) =>
    set({ queue: ids, index: ids.length ? startIndex : -1, isPlaying: ids.length > 0 }),
  setIndex: (i) => set({ index: i, isPlaying: true }),
  setIsPlaying: (b) => set({ isPlaying: b }),
  setCurrentTime: (t) => set({ currentTime: t }),
  setDuration: (d) => set({ duration: d }),
  next: () => {
    const { queue, index } = get();
    if (index < queue.length - 1) set({ index: index + 1, isPlaying: true });
  },
  prev: () => {
    const { index } = get();
    if (index > 0) set({ index: index - 1, isPlaying: true });
  },
}));

export function currentSongId(): string | null {
  const { queue, index } = usePlayer.getState();
  return index >= 0 && index < queue.length ? queue[index] : null;
}
