import { useState, useRef, useMemo } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Search, Plus, Upload, Music, Settings, X, Trash2, Pencil, Image as ImageIcon } from "lucide-react";
import { useLibrary, formatTime, type Song, type Playlist } from "@/lib/audio-store";
import { usePlayer } from "@/lib/player-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Your Library — Vibe" },
      { name: "description", content: "Your offline music library, playlists, and songs." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { songs, playlists, addSongs, createPlaylist } = useLibrary();
  const setQueue = usePlayer((s) => s.setQueue);
  const router = useRouter();
  const currentId = usePlayer((s) => (s.index >= 0 ? s.queue[s.index] : null));
  const [query, setQuery] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [showNewPlaylist, setShowNewPlaylist] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const filteredPlaylists = useMemo(
    () => playlists.filter((p) => !q || p.name.toLowerCase().includes(q)),
    [playlists, q],
  );
  const filteredSongs = useMemo(
    () => songs.filter((s) => !q || s.name.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q)),
    [songs, q],
  );

  const handleImport = async (files: FileList | null) => {
    if (!files || !files.length) return;
    const audioFiles = Array.from(files).filter((f) => f.type.startsWith("audio/"));
    if (audioFiles.length) await addSongs(audioFiles);
  };

  const playSong = (ids: string[], startIndex: number) => {
    if (ids[startIndex] === currentId) {
      router.navigate({ to: "/player" });
      return;
    }
    setQueue(ids, startIndex);
    router.navigate({ to: "/player" });
  };

  const playAll = () => {
    if (!songs.length) return;
    setQueue(songs.map((s) => s.id), 0);
    router.navigate({ to: "/player" });
  };

  return (
    <div className="min-h-screen pb-40">
      <header className="flex items-center justify-between px-5 pt-6 pb-4">
        <h1 className="text-2xl font-bold tracking-tight">Your Library</h1>
        <button
          onClick={() => setShowSettings(true)}
          className="grid h-10 w-10 place-items-center rounded-full bg-surface text-foreground/80 active:scale-95 transition"
          aria-label="Manage library"
        >
          <Settings className="h-5 w-5" />
        </button>
      </header>

      <div className="px-5">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search playlists and songs"
            className="w-full rounded-full bg-surface pl-11 pr-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/50"
          />
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setShowNewPlaylist(true)}
            className="flex-1 flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground py-3 font-semibold active:scale-[0.98] transition"
          >
            <Plus className="h-5 w-5" /> New playlist
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 rounded-full bg-surface px-5 py-3 font-semibold active:scale-[0.98] transition"
          >
            <Upload className="h-4 w-4" /> Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => { handleImport(e.target.files); e.target.value = ""; }}
          />
        </div>

        <section className="mt-7">
          <div className="text-xs font-semibold tracking-widest text-muted-foreground">PLAYLISTS</div>
          {filteredPlaylists.length === 0 ? (
            <div className="mt-3 rounded-xl bg-surface px-5 py-7 text-center text-sm text-muted-foreground">
              {playlists.length === 0 ? "Create your first playlist to get started." : "No playlists match."}
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {filteredPlaylists.map((p) => (
                <li key={p.id}>
                  <Link
                    to="/playlist/$id"
                    params={{ id: p.id }}
                    className="flex items-center gap-3 rounded-xl bg-surface p-2.5 active:bg-surface-elevated transition"
                  >
                    <PlaylistCover playlist={p} className="h-14 w-14" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.songIds.length} songs</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-7">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold tracking-widest text-muted-foreground">ALL SONGS</div>
            {songs.length > 0 && (
              <button onClick={playAll} className="text-xs font-semibold text-primary">
                Play all
              </button>
            )}
          </div>
          {filteredSongs.length === 0 ? (
            <div className="mt-3 text-center text-sm text-muted-foreground py-6">
              {songs.length === 0 ? "Import audio files to get started." : "No songs match."}
            </div>
          ) : (
            <ul className="mt-2">
              {filteredSongs.map((s) => (
                <SongRow
                  key={s.id}
                  song={s}
                  onPlay={() => playSong(filteredSongs.map((x) => x.id), filteredSongs.indexOf(s))}
                />
              ))}
            </ul>
          )}
        </section>
      </div>

      {showNewPlaylist && (
        <NewPlaylistDialog
          onClose={() => setShowNewPlaylist(false)}
          onCreate={async (name) => { await createPlaylist(name); setShowNewPlaylist(false); }}
        />
      )}

      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
    </div>
  );
}

export function PlaylistCover({ playlist, className = "" }: { playlist: Playlist; className?: string }) {
  if (playlist.cover) {
    return <img src={playlist.cover} alt="" className={`rounded-md object-cover ${className}`} />;
  }
  return (
    <div className={`grid place-items-center rounded-md bg-gradient-to-br from-primary/30 to-primary/5 text-foreground/80 ${className}`}>
      <Music className="h-5 w-5" />
    </div>
  );
}

export function SongRow({ song, onPlay, trailing }: { song: Song; onPlay: () => void; trailing?: React.ReactNode }) {
  return (
    <li>
      <button onClick={onPlay} className="flex w-full items-center gap-3 py-2 active:bg-surface/60 rounded-md px-1 text-left">
        {song.cover ? (
          <img src={song.cover} alt="" className="h-11 w-11 rounded-md object-cover shrink-0" />
        ) : (
          <div className="grid h-11 w-11 place-items-center rounded-md bg-surface text-foreground/70 shrink-0">
            <Music className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{song.name}</div>
          <div className="truncate text-xs text-muted-foreground">{song.artist}</div>
        </div>
        {trailing ?? <span className="text-xs text-muted-foreground">{formatTime(song.duration)}</span>}
      </button>
    </li>
  );
}

function NewPlaylistDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center bg-black/60" onClick={onClose}>
      <div className="w-full max-w-[480px] rounded-t-2xl sm:rounded-2xl bg-surface-elevated p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">New playlist</h2>
          <button onClick={onClose} className="p-1"><X className="h-5 w-5" /></button>
        </div>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Playlist name"
          className="w-full rounded-lg bg-surface px-4 py-3 outline-none focus:ring-2 focus:ring-ring/50"
          onKeyDown={(e) => { if (e.key === "Enter" && name.trim()) onCreate(name.trim()); }}
        />
        <button
          disabled={!name.trim()}
          onClick={() => onCreate(name.trim())}
          className="mt-4 w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold disabled:opacity-40"
        >
          Create
        </button>
      </div>
    </div>
  );
}

function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { songs, playlists, deleteSong, renameSong, setSongCover, deletePlaylist, renamePlaylist, setPlaylistCover } = useLibrary();
  const [tab, setTab] = useState<"songs" | "playlists">("songs");
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-[480px] max-h-[85vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-surface-elevated"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="text-lg font-bold">Manage library</h2>
          <button onClick={onClose} className="p-1"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-5">
          <div className="flex rounded-full bg-surface p-1 text-sm">
            <button
              onClick={() => setTab("songs")}
              className={`flex-1 rounded-full py-2 font-medium transition ${tab === "songs" ? "bg-surface-elevated text-foreground" : "text-muted-foreground"}`}
            >
              Songs ({songs.length})
            </button>
            <button
              onClick={() => setTab("playlists")}
              className={`flex-1 rounded-full py-2 font-medium transition ${tab === "playlists" ? "bg-surface-elevated text-foreground" : "text-muted-foreground"}`}
            >
              Playlists ({playlists.length})
            </button>
          </div>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">
          {tab === "songs" ? (
            songs.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8">No songs imported yet.</p>
            ) : (
              <ul className="space-y-1">
                {songs.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 py-2">
                    {s.cover ? (
                      <img src={s.cover} alt="" className="h-10 w-10 rounded-md object-cover shrink-0" />
                    ) : (
                      <div className="grid h-10 w-10 place-items-center rounded-md bg-surface shrink-0">
                        <Music className="h-4 w-4 text-foreground/70" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{s.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{s.artist}</div>
                    </div>
                    <button onClick={() => setEditingSong(s)} className="p-2 text-muted-foreground hover:text-foreground" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    <button
                      onClick={() => { if (confirm(`Delete "${s.name}"?`)) deleteSong(s.id); }}
                      className="p-2 text-muted-foreground hover:text-destructive"
                      aria-label="Delete"
                    ><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )
          ) : (
            playlists.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8">No playlists yet.</p>
            ) : (
              <ul className="space-y-1">
                {playlists.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 py-2">
                    <PlaylistCover playlist={p} className="h-10 w-10" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{p.name}</div>
                      <div className="text-xs text-muted-foreground">{p.songIds.length} songs</div>
                    </div>
                    <button onClick={() => setEditingPlaylist(p)} className="p-2 text-muted-foreground hover:text-foreground" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    <button
                      onClick={() => { if (confirm(`Delete playlist "${p.name}"?`)) deletePlaylist(p.id); }}
                      className="p-2 text-muted-foreground hover:text-destructive"
                      aria-label="Delete"
                    ><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      </div>

      {editingSong && (
        <EditSongDialog
          song={editingSong}
          onClose={() => setEditingSong(null)}
          onSave={async (name, artist, cover) => {
            await renameSong(editingSong.id, name, artist);
            await setSongCover(editingSong.id, cover);
            setEditingSong(null);
          }}
        />
      )}
      {editingPlaylist && (
        <EditPlaylistDialog
          playlist={editingPlaylist}
          onClose={() => setEditingPlaylist(null)}
          onSaveName={async (name) => { await renamePlaylist(editingPlaylist.id, name); }}
          onSaveCover={async (cover) => { await setPlaylistCover(editingPlaylist.id, cover); }}
        />
      )}
    </div>
  );
}

function EditSongDialog({ song, onClose, onSave }: { song: Song; onClose: () => void; onSave: (name: string, artist: string, cover: string | undefined) => void }) {
  const [name, setName] = useState(song.name);
  const [artist, setArtist] = useState(song.artist);
  const [cover, setCover] = useState<string | undefined>(song.cover);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickImage = (f: File) => {
    const r = new FileReader();
    r.onload = () => setCover(typeof r.result === "string" ? r.result : undefined);
    r.readAsDataURL(f);
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-surface-elevated p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-4">Edit song</h3>
        <div className="flex gap-3 items-start mb-4">
          <button onClick={() => fileRef.current?.click()} className="relative h-20 w-20 rounded-md overflow-hidden bg-surface grid place-items-center shrink-0">
            {cover
              ? <img src={cover} alt="" className="h-full w-full object-cover" />
              : <ImageIcon className="h-6 w-6 text-muted-foreground" />}
          </button>
          <div className="flex-1 flex flex-col gap-2">
            <button onClick={() => fileRef.current?.click()} className="rounded-full bg-surface px-4 py-2 text-sm font-medium">
              {cover ? "Change cover" : "Add cover"}
            </button>
            {cover && (
              <button onClick={() => setCover(undefined)} className="rounded-full bg-surface px-4 py-2 text-sm font-medium text-muted-foreground">
                Remove
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickImage(f); e.target.value = ""; }} />
        </div>
        <label className="text-xs font-medium text-muted-foreground">Title</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 mb-3 w-full rounded-lg bg-surface px-3 py-2 outline-none focus:ring-2 focus:ring-ring/50" />
        <label className="text-xs font-medium text-muted-foreground">Artist</label>
        <input value={artist} onChange={(e) => setArtist(e.target.value)} className="mt-1 w-full rounded-lg bg-surface px-3 py-2 outline-none focus:ring-2 focus:ring-ring/50" />
        <div className="mt-5 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full bg-surface py-2.5 font-medium">Cancel</button>
          <button
            disabled={!name.trim()}
            onClick={() => onSave(name.trim(), artist.trim() || "Unknown Artist", cover)}
            className="flex-1 rounded-full bg-primary text-primary-foreground py-2.5 font-semibold disabled:opacity-40"
          >Save</button>
        </div>
      </div>
    </div>
  );
}

function EditPlaylistDialog({
  playlist, onClose, onSaveName, onSaveCover,
}: {
  playlist: Playlist;
  onClose: () => void;
  onSaveName: (name: string) => Promise<void>;
  onSaveCover: (cover: string | undefined) => Promise<void>;
}) {
  const [name, setName] = useState(playlist.name);
  const [cover, setCover] = useState<string | undefined>(playlist.cover);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickImage = (f: File) => {
    const r = new FileReader();
    r.onload = () => setCover(typeof r.result === "string" ? r.result : undefined);
    r.readAsDataURL(f);
  };

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-surface-elevated p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-4">Edit playlist</h3>
        <div className="flex gap-3 items-center mb-4">
          <button onClick={() => fileRef.current?.click()} className="relative h-20 w-20 rounded-md overflow-hidden bg-surface grid place-items-center">
            {cover
              ? <img src={cover} alt="" className="h-full w-full object-cover" />
              : <ImageIcon className="h-6 w-6 text-muted-foreground" />}
          </button>
          <div className="flex flex-col gap-2">
            <button onClick={() => fileRef.current?.click()} className="rounded-full bg-surface px-4 py-2 text-sm font-medium">Choose image</button>
            {cover && <button onClick={() => setCover(undefined)} className="rounded-full bg-surface px-4 py-2 text-sm font-medium text-muted-foreground">Remove</button>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickImage(f); e.target.value = ""; }} />
        </div>
        <label className="text-xs font-medium text-muted-foreground">Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg bg-surface px-3 py-2 outline-none focus:ring-2 focus:ring-ring/50" />
        <div className="mt-5 flex gap-2">
          <button onClick={onClose} className="flex-1 rounded-full bg-surface py-2.5 font-medium">Cancel</button>
          <button
            disabled={!name.trim()}
            onClick={async () => { await onSaveName(name.trim()); await onSaveCover(cover); onClose(); }}
            className="flex-1 rounded-full bg-primary text-primary-foreground py-2.5 font-semibold disabled:opacity-40"
          >Save</button>
        </div>
      </div>
    </div>
  );
}
