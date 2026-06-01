import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import { create } from "zustand";

export type Song = {
  id: string;
  name: string;
  artist: string;
  cover?: string; // data URL
  duration: number;
  addedAt: number;
};

export type Playlist = {
  id: string;
  name: string;
  cover?: string; // data URL
  songIds: string[];
  createdAt: number;
};

type LibraryState = {
  songs: Song[];
  playlists: Playlist[];
  loaded: boolean;
  load: () => Promise<void>;
  addSongs: (files: File[]) => Promise<Song[]>;
  deleteSong: (id: string) => Promise<void>;
  renameSong: (id: string, name: string, artist: string) => Promise<void>;
  setSongCover: (id: string, cover: string | undefined) => Promise<void>;
  createPlaylist: (name: string) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  renamePlaylist: (id: string, name: string) => Promise<void>;
  setPlaylistCover: (id: string, cover: string | undefined) => Promise<void>;
  addSongsToPlaylist: (playlistId: string, songIds: string[]) => Promise<void>;
  removeSongFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  getSongBlob: (id: string) => Promise<Blob | undefined>;
};

const LIB_KEY = "vibe.library.v1";

async function persist(songs: Song[], playlists: Playlist[]) {
  await idbSet(LIB_KEY, { songs, playlists });
}

function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = document.createElement("audio");
    a.preload = "metadata";
    a.src = url;
    a.onloadedmetadata = () => {
      const d = isFinite(a.duration) ? a.duration : 0;
      URL.revokeObjectURL(url);
      resolve(d);
    };
    a.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
  });
}

export const useLibrary = create<LibraryState>((set, get) => ({
  songs: [],
  playlists: [],
  loaded: false,

  load: async () => {
    const data = (await idbGet(LIB_KEY)) as
      | { songs: Song[]; playlists: Playlist[] }
      | undefined;
    set({
      songs: data?.songs ?? [],
      playlists: data?.playlists ?? [],
      loaded: true,
    });
  },

  addSongs: async (files) => {
    const created: Song[] = [];
    for (const file of files) {
      const id = crypto.randomUUID();
      const duration = await getAudioDuration(file);
      await idbSet(`song:${id}`, file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      created.push({
        id,
        name: cleanName,
        artist: "Unknown Artist",
        duration,
        addedAt: Date.now(),
      });
    }
    const songs = [...get().songs, ...created];
    set({ songs });
    await persist(songs, get().playlists);
    return created;
  },

  deleteSong: async (id) => {
    await idbDel(`song:${id}`);
    const songs = get().songs.filter((s) => s.id !== id);
    const playlists = get().playlists.map((p) => ({
      ...p,
      songIds: p.songIds.filter((s) => s !== id),
    }));
    set({ songs, playlists });
    await persist(songs, playlists);
  },

  renameSong: async (id, name, artist) => {
    const songs = get().songs.map((s) =>
      s.id === id ? { ...s, name, artist } : s,
    );
    set({ songs });
    await persist(songs, get().playlists);
  },

  setSongCover: async (id, cover) => {
    const songs = get().songs.map((s) => (s.id === id ? { ...s, cover } : s));
    set({ songs });
    await persist(songs, get().playlists);
  },

  createPlaylist: async (name) => {
    const p: Playlist = {
      id: crypto.randomUUID(),
      name,
      songIds: [],
      createdAt: Date.now(),
    };
    const playlists = [...get().playlists, p];
    set({ playlists });
    await persist(get().songs, playlists);
    return p;
  },

  deletePlaylist: async (id) => {
    const playlists = get().playlists.filter((p) => p.id !== id);
    set({ playlists });
    await persist(get().songs, playlists);
  },

  renamePlaylist: async (id, name) => {
    const playlists = get().playlists.map((p) =>
      p.id === id ? { ...p, name } : p,
    );
    set({ playlists });
    await persist(get().songs, playlists);
  },

  setPlaylistCover: async (id, cover) => {
    const playlists = get().playlists.map((p) =>
      p.id === id ? { ...p, cover } : p,
    );
    set({ playlists });
    await persist(get().songs, playlists);
  },

  addSongsToPlaylist: async (playlistId, songIds) => {
    const playlists = get().playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const merged = Array.from(new Set([...p.songIds, ...songIds]));
      return { ...p, songIds: merged };
    });
    set({ playlists });
    await persist(get().songs, playlists);
  },

  removeSongFromPlaylist: async (playlistId, songId) => {
    const playlists = get().playlists.map((p) =>
      p.id === playlistId
        ? { ...p, songIds: p.songIds.filter((s) => s !== songId) }
        : p,
    );
    set({ playlists });
    await persist(get().songs, playlists);
  },

  getSongBlob: async (id) => {
    return (await idbGet(`song:${id}`)) as Blob | undefined;
  },
}));

export function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
