import { useMemo, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Play, Plus, Music, X } from "lucide-react";
import { useLibrary } from "@/lib/audio-store";
import { usePlayer } from "@/lib/player-store";
import { PlaylistCover, SongRow } from "@/routes/index";

export const Route = createFileRoute("/playlist/$id")({
  component: PlaylistPage,
});

function PlaylistPage() {
  const { id } = Route.useParams();
  const router = useRouter();
  const { playlists, songs, addSongsToPlaylist, removeSongFromPlaylist } = useLibrary();
  const setQueue = usePlayer((s) => s.setQueue);
  const currentId = usePlayer((s) => (s.index >= 0 ? s.queue[s.index] : null));
  const [addOpen, setAddOpen] = useState(false);

  const playlist = playlists.find((p) => p.id === id);
  const playlistSongs = useMemo(
    () => (playlist ? playlist.songIds.map((sid) => songs.find((s) => s.id === sid)).filter(Boolean) : []),
    [playlist, songs],
  ) as ReturnType<typeof songs.filter>;

  if (!playlist) {
    return (
      <div className="min-h-screen px-5 pt-6">
        <button onClick={() => router.history.back()} className="grid h-10 w-10 place-items-center rounded-full bg-surface"><ArrowLeft className="h-5 w-5" /></button>
        <p className="mt-10 text-center text-muted-foreground">Playlist not found.</p>
      </div>
    );
  }

  const play = (startIndex = 0) => {
    if (!playlistSongs.length) return;
    const ids = playlistSongs.map((s) => s.id);
    if (ids[startIndex] === currentId) {
      router.navigate({ to: "/player" });
      return;
    }
    setQueue(ids, startIndex);
    router.navigate({ to: "/player" });
  };

  return (
    <div className="min-h-screen pb-40">
      <div className="px-5 pt-6">
        <button onClick={() => router.history.back()} className="grid h-10 w-10 place-items-center rounded-full bg-surface active:scale-95">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="mt-6 flex gap-4 items-end">
          <PlaylistCover playlist={playlist} className="h-32 w-32 shadow-xl" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold tracking-widest text-muted-foreground">PLAYLIST</div>
            <h1 className="mt-1 text-2xl font-bold leading-tight truncate">{playlist.name}</h1>
            <div className="mt-1 text-sm text-muted-foreground">{playlistSongs.length} songs</div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button
            onClick={() => play(0)}
            disabled={!playlistSongs.length}
            className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground active:scale-95 disabled:opacity-40"
            aria-label="Play"
          >
            <Play className="h-6 w-6 fill-current" />
          </button>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-2 rounded-full bg-surface px-4 py-3 font-semibold active:scale-95"
          >
            <Plus className="h-4 w-4" /> Add songs
          </button>
        </div>

        <div className="mt-6">
          {playlistSongs.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground py-8">No songs in this playlist yet.</div>
          ) : (
            <ul>
              {playlistSongs.map((s, i) => (
                <SongRow
                  key={s.id}
                  song={s}
                  onPlay={() => play(i)}
                  trailing={
                    <button
                      onClick={(e) => { e.stopPropagation(); removeSongFromPlaylist(playlist.id, s.id); }}
                      className="p-2 text-muted-foreground"
                      aria-label="Remove from playlist"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  }
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      {addOpen && (
        <AddSongsDialog
          allSongs={songs}
          existingIds={playlist.songIds}
          onClose={() => setAddOpen(false)}
          onAdd={async (ids) => { await addSongsToPlaylist(playlist.id, ids); setAddOpen(false); }}
        />
      )}
    </div>
  );
}

function AddSongsDialog({
  allSongs, existingIds, onClose, onAdd,
}: {
  allSongs: ReturnType<typeof useLibrary.getState>["songs"];
  existingIds: string[];
  onClose: () => void;
  onAdd: (ids: string[]) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const available = allSongs.filter((s) => !existingIds.includes(s.id));

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60" onClick={onClose}>
      <div className="w-full max-w-[480px] max-h-[85vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-surface-elevated" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="text-lg font-bold">Add songs</h2>
          <button onClick={onClose} className="p-1"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-2 flex-1">
          {available.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">All your songs are already in this playlist.</p>
          ) : (
            <ul className="space-y-1">
              {available.map((s) => (
                <li key={s.id}>
                  <button onClick={() => toggle(s.id)} className="flex w-full items-center gap-3 py-2 text-left">
                    <div className="grid h-10 w-10 place-items-center rounded-md bg-surface shrink-0">
                      <Music className="h-4 w-4 text-foreground/70" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{s.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{s.artist}</div>
                    </div>
                    <div className={`h-5 w-5 rounded-full border-2 grid place-items-center ${selected.has(s.id) ? "bg-primary border-primary" : "border-muted-foreground"}`}>
                      {selected.has(s.id) && <div className="h-2 w-2 rounded-full bg-primary-foreground" />}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="p-5 pt-3">
          <button
            disabled={selected.size === 0}
            onClick={() => onAdd(Array.from(selected))}
            className="w-full rounded-full bg-primary text-primary-foreground py-3 font-semibold disabled:opacity-40"
          >
            Add {selected.size > 0 ? `(${selected.size})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
